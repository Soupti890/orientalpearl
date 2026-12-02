require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { MenuItem, Reservation, PartyEnquiry, ChatLog } = require("./models");
const { seedIfEmpty } = require("./seed");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oriental_pearl";
const IS_PROD = process.env.NODE_ENV === "production";

/* ================= MONGOOSE SECURITY SETTINGS ================= */
mongoose.set("sanitizeFilter", true);
mongoose.set("strictQuery", true);

/* ================= PROXY & CORE SECURITY HEADERS ================= */
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: [
          "'self'",
          "data:",
          "https://images.unsplash.com",
          "https://thenoodleguide.com"
        ],
        frameSrc: ["https://maps.google.com", "https://www.google.com"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

/* ================= STRICT CORS POLICY ================= */
const allowedOrigins = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length
      ? (origin, cb) => {
          if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
          return cb(new Error("CORS origin not allowed"));
        }
      : false,
    methods: ["GET", "POST", "PATCH"],
    allowedHeaders: ["Content-Type", "x-admin-key"]
  })
);

/* ================= BODY PARSING & SANITIZATION ================= */
app.use(express.json({ limit: "16kb" }));

function stripDangerousKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }
  if (value && typeof value === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (
        k.startsWith("$") ||
        k.includes(".") ||
        k === "__proto__" ||
        k === "constructor" ||
        k === "prototype"
      ) {
        continue;
      }
      clean[k] = stripDangerousKeys(v);
    }
    return clean;
  }
  return value;
}

app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = stripDangerousKeys(req.body);
  }
  next();
});

/* ================= RATE LIMITERS (CGNAT / WI-FI SAFE) ================= */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again in a few minutes." }
});

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many submissions. Please call +91 82820 90226 directly." }
});

const conciergeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Concierge is busy right now. Please try again shortly." }
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many admin requests." }
});

app.use("/api", apiLimiter);

/* ================= VALIDATION & AUTH HELPERS ================= */
const PHONE_REGEX = /^[0-9+\-\s]{8,15}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_TIME_SLOTS = new Set([
  "12:30 PM",
  "1:30 PM",
  "2:30 PM",
  "7:00 PM",
  "8:00 PM",
  "9:00 PM",
  "9:30 PM"
]);
const ALLOWED_RESERVATION_STATUS = new Set(["pending", "confirmed", "seated", "cancelled"]);
const ALLOWED_ENQUIRY_STATUS = new Set(["new", "contacted", "booked", "closed"]);

const cleanString = (val, maxLen) =>
  typeof val === "string" ? val.trim().slice(0, maxLen) : "";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const makeRefCode = (prefix) =>
  `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

function requireAdmin(req, res, next) {
  const secret = process.env.ADMIN_API_KEY;
  const provided = req.headers["x-admin-key"];

  if (!secret || secret.length < 16 || typeof provided !== "string") {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const a = Buffer.from(secret);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
}

/* ================= HEALTH CHECK ================= */
app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({
    status: "ok",
    database: states[mongoose.connection.readyState] || "unknown"
  });
});

/* ================= PUBLIC MENU API (5-MINUTE IN-RAM CACHE) ================= */
let menuCache = { categories: null, expiresAt: 0 };
const MENU_CACHE_TTL_MS = 5 * 60 * 1000;

async function getCachedMenuCategories() {
  if (menuCache.categories && Date.now() < menuCache.expiresAt) {
    return menuCache.categories;
  }

  const items = await MenuItem.find({ isAvailable: true })
    .sort({ categoryOrder: 1, _id: 1 })
    .select("-__v")
    .lean();

  const groupedMap = new Map();
  for (const item of items) {
    if (!groupedMap.has(item.category)) {
      groupedMap.set(item.category, {
        title: item.category,
        note: item.categoryNote,
        order: item.categoryOrder,
        items: []
      });
    }
    groupedMap.get(item.category).items.push(item);
  }

  const categories = Array.from(groupedMap.values()).sort((a, b) => a.order - b.order);
  menuCache = {
    categories,
    expiresAt: Date.now() + MENU_CACHE_TTL_MS
  };
  return categories;
}

app.get("/api/menu", async (req, res) => {
  const allCategories = await getCachedMenuCategories();
  const search = cleanString(req.query.search, 60).toLowerCase();
  const diet = cleanString(req.query.diet, 10) || "all";

  let result = allCategories;

  if (search || diet !== "all") {
    result = allCategories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          const matchesDiet =
            diet === "all" ||
            (diet === "veg" && (item.diet === "veg" || item.diet === "both")) ||
            (diet === "nonveg" && (item.diet === "nonveg" || item.diet === "both"));
          const matchesQuery =
            !search ||
            item.name.toLowerCase().includes(search) ||
            item.desc.toLowerCase().includes(search) ||
            cat.title.toLowerCase().includes(search);
          return matchesDiet && matchesQuery;
        })
      }))
      .filter((cat) => cat.items.length > 0);
  }

  const count = result.reduce((sum, c) => sum + c.items.length, 0);
  res.set("Cache-Control", "public, max-age=300");
  res.json({ count, categories: result });
});

/* ================= TABLE RESERVATIONS API ================= */
app.post("/api/reservations", formLimiter, async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const phone = cleanString(req.body.phone, 20);
  const date = cleanString(req.body.date, 15);
  const timeSlot = cleanString(req.body.timeSlot, 20);
  const occasion = cleanString(req.body.occasion, 60) || "Casual dining";
  const specialRequests = cleanString(req.body.specialRequests, 400);
  const guests = Math.floor(Number(req.body.guests));

  if (name.length < 2) {
    return res.status(400).json({ error: "Please enter your full name." });
  }
  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({ error: "Please enter a valid 10-digit phone number." });
  }
  if (!DATE_REGEX.test(date)) {
    return res.status(400).json({ error: "Please select a valid reservation date." });
  }
  if (!ALLOWED_TIME_SLOTS.has(timeSlot)) {
    return res.status(400).json({ error: "Please select a valid dining time slot." });
  }
  if (!Number.isFinite(guests) || guests < 1 || guests > 50) {
    return res.status(400).json({ error: "Guest count must be between 1 and 50." });
  }

  const reservation = await Reservation.create({
    referenceCode: makeRefCode("OP-TBL"),
    name,
    phone,
    date,
    timeSlot,
    guests,
    occasion,
    specialRequests
  });

  res.status(201).json({
    message: "Table request logged successfully.",
    reservation: {
      referenceCode: reservation.referenceCode,
      date: reservation.date,
      timeSlot: reservation.timeSlot,
      guests: reservation.guests,
      status: reservation.status
    }
  });
});

app.get("/api/reservations", adminLimiter, requireAdmin, async (req, res) => {
  const list = await Reservation.find().sort({ createdAt: -1 }).limit(100).select("-__v").lean();
  res.json(list);
});

app.patch("/api/reservations/:id", adminLimiter, requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid reservation ID." });
  }
  const status = cleanString(req.body.status, 20);
  if (!ALLOWED_RESERVATION_STATUS.has(status)) {
    return res.status(400).json({ error: "Invalid status value." });
  }

  const updated = await Reservation.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).select("-__v");

  if (!updated) return res.status(404).json({ error: "Reservation not found." });
  res.json(updated);
});

/* ================= PARTY & CATERING ENQUIRIES API ================= */
app.post("/api/enquiries", formLimiter, async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const phone = cleanString(req.body.phone, 20);
  const occasion = cleanString(req.body.occasion, 80);
  const preferredDate = cleanString(req.body.preferredDate, 15);
  const notes = cleanString(req.body.notes, 500);
  const guests = Math.floor(Number(req.body.guests));

  if (name.length < 2) {
    return res.status(400).json({ error: "Please enter your name." });
  }
  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({ error: "Please enter a valid 10-digit phone number." });
  }
  if (!occasion) {
    return res.status(400).json({ error: "Please choose an occasion." });
  }
  if (preferredDate && !DATE_REGEX.test(preferredDate)) {
    return res.status(400).json({ error: "Invalid preferred date format." });
  }
  if (!Number.isFinite(guests) || guests < 10 || guests > 500) {
    return res.status(400).json({ error: "Approximate guest count must be between 10 and 500." });
  }

  const enquiry = await PartyEnquiry.create({
    referenceCode: makeRefCode("OP-EVT"),
    name,
    phone,
    occasion,
    preferredDate,
    guests,
    notes
  });

  res.status(201).json({
    message: "Party enquiry saved successfully.",
    enquiry: {
      referenceCode: enquiry.referenceCode,
      occasion: enquiry.occasion,
      guests: enquiry.guests,
      status: enquiry.status
    }
  });
});

app.get("/api/enquiries", adminLimiter, requireAdmin, async (req, res) => {
  const list = await PartyEnquiry.find().sort({ createdAt: -1 }).limit(100).select("-__v").lean();
  res.json(list);
});

app.patch("/api/enquiries/:id", adminLimiter, requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid enquiry ID." });
  }
  const status = cleanString(req.body.status, 20);
  if (!ALLOWED_ENQUIRY_STATUS.has(status)) {
    return res.status(400).json({ error: "Invalid status value." });
  }

  const updated = await PartyEnquiry.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).select("-__v");

  if (!updated) return res.status(404).json({ error: "Enquiry not found." });
  res.json(updated);
});

/* ================= PEARL CONCIERGE AI API ================= */
const STOP_WORDS = new Set([
  "have", "what", "with", "does", "cost", "price", "much",
  "your", "menu", "dish", "food", "want", "tell", "about", "please"
]);

async function buildConciergeReply(message) {
  const m = message.toLowerCase();

  if (m.includes("bestseller") || m.includes("best") || m.includes("recommend") || m.includes("popular") || m.includes("signature")) {
    return "Our guests absolutely love the Classic Hakka Chilli Chicken — a true Tangra-style icon, bold, fiery and deeply satisfying. For seafood fans, the Tangra Style Hakka Chilli Fish (Bhetki, ₹400) is a close rival. Pair either with Classic Hakka Fried Rice (from ₹220) for the full experience.";
  }

  if (m.includes("veg") || m.includes("vegetarian") || m.includes("paneer") || m.includes("tofu")) {
    const categories = await getCachedMenuCategories();
    const vegHighlights = categories
      .flatMap((c) => c.items)
      .filter((i) => i.diet === "veg")
      .slice(0, 5);
    if (vegHighlights.length) {
      const list = vegHighlights.map((i) => `${i.name} (${i.price})`).join(", ");
      return `We have a generous vegetarian spread! Popular picks from our kitchen include ${list} — plus veg versions of our Chimney Soup, Dim Sums, Hakka Chow Mein, and Fried Rice.`;
    }
    return "We have a generous vegetarian spread — Hakka Chilli Paneer (₹250), Honey Glazed Crispy Babycorn (₹280), Chilli Tofu with Cashews (₹350), and veg Chimney Soup & Dim Sums.";
  }

  if (m.includes("time") || m.includes("timing") || m.includes("open") || m.includes("hour") || m.includes("location") || m.includes("address") || m.includes("where")) {
    return "We are open daily from 12:00 PM to 11:00 PM at 337, Ground Floor, Nilkantha Sarkar St, Bagbazar, Sukhsanatantala, Chinsurah, Chandannagar (near Court More). Need a table? Call +91 82820 90226 anytime!";
  }

  if (m.includes("party") || m.includes("catering") || m.includes("birthday") || m.includes("30") || m.includes("event") || m.includes("group")) {
    return "A gathering of 30 is right in our sweet spot! Our most-chosen Golden Dragon package (₹520/person) includes welcome platters, soups, starters, dim sums, a prawn course, chef's mains, noodles/rice and Toffee Walnut Ice Cream. Silver Lotus starts at ₹350/person and Imperial Pearl Banquet is ₹690/person. Head to Events & Catering or call +91 82820 90226 so our team can tailor your menu.";
  }

  if (m.includes("book") || m.includes("table") || m.includes("reserve")) {
    return "I'd be delighted to help you reserve a table! Tap 'Book a Table' in the menu to choose your date and time slot, or call us directly at +91 82820 90226 for instant confirmation.";
  }

  if (m.includes("wrong") || m.includes("bad") || m.includes("complaint") || m.includes("issue") || m.includes("cold") || m.includes("slow")) {
    return "I'm truly sorry to hear that your experience wasn't spotless. Please share your phone number or call our manager directly at +91 82820 90226 — we take every visit to heart and will make this right for you immediately.";
  }

  const keywords = m
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 5)
    .map(escapeRegex);

  if (keywords.length) {
    const regex = new RegExp(keywords.join("|"), "i");
    const categories = await getCachedMenuCategories();
    const matches = categories
      .flatMap((c) => c.items)
      .filter((d) => regex.test(d.name) || regex.test(d.desc) || regex.test(d.category))
      .slice(0, 4);

    if (matches.length) {
      const formatted = matches.map((d) => `${d.name} (${d.price})`).join(" · ");
      return `From our kitchen today, here's what matches your craving: ${formatted}. Want to know spice levels or pair it with noodles or fried rice?`;
    }
  }

  return "Namaskar! Our kitchen is fired up from 12 PM – 11 PM daily with authentic Tangra-style Chinese — from Brass Chimney Soup (₹350+) and Hand-Folded Dim Sums (₹200+) to Bhetki Chilli Fish (₹400). Ask me about any dish, spice level, veg options, or party packages!";
}

app.post("/api/concierge", conciergeLimiter, async (req, res) => {
  const message = cleanString(req.body.message, 300);
  const sessionId = cleanString(req.body.sessionId, 64) || "guest";

  if (!message) {
    return res.status(400).json({ error: "Message cannot be empty." });
  }

  const reply = await buildConciergeReply(message);

  await ChatLog.create({
    sessionId,
    userMessage: message,
    botReply: reply
  });

  res.json({ reply });
});

app.get("/api/chat-logs", adminLimiter, requireAdmin, async (req, res) => {
  const logs = await ChatLog.find().sort({ createdAt: -1 }).limit(100).select("-__v").lean();
  res.json(logs);
});

/* ================= API 404 GUARD & STATIC FRONTEND ================= */
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

const fs = require("fs");
const PUBLIC_DIR = path.join(__dirname, "public");
const IMAGE_DIRS = [
  path.join(PUBLIC_DIR, "images"),
  path.join(__dirname, "images"),
  PUBLIC_DIR,
  __dirname
];

// Serve /images directly from public/images/ or root images/
app.use("/images", express.static(path.join(PUBLIC_DIR, "images"), { maxAge: IS_PROD ? "1d" : 0 }));
app.use("/images", express.static(path.join(__dirname, "images"), { maxAge: IS_PROD ? "1d" : 0 }));

// Auto-match case/extension differences (.JPG, .jpeg, .png, .webp) in any folder
app.get("/images/:file", (req, res) => {
  const requested = path.basename(req.params.file).toLowerCase();
  const baseName = requested.replace(/\.[^.]+$/, "");
  const allowedExts = new Set([".jpg", ".jpeg", ".png", ".webp"]);

  for (const dir of IMAGE_DIRS) {
    if (!fs.existsSync(dir)) continue;
    const match = fs.readdirSync(dir).find((f) => {
      const lower = f.toLowerCase();
      const ext = path.extname(lower);
      return allowedExts.has(ext) && (lower === requested || lower.replace(/\.[^.]+$/, "") === baseName);
    });
    if (match) {
      if (IS_PROD) res.set("Cache-Control", "public, max-age=86400");
      return res.sendFile(path.join(dir, match));
    }
  }

  return res.status(404).json({ error: "Image not found." });
});

app.use(express.static(PUBLIC_DIR, { maxAge: IS_PROD ? "1d" : 0 }));

app.get("/{*splat}", (req, res) => {
  if (IS_PROD) res.set("Cache-Control", "public, max-age=300");
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

/* ================= GLOBAL ERROR HANDLER ================= */
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }
  if (err && err.message === "CORS origin not allowed") {
    return res.status(403).json({ error: "Origin not permitted." });
  }
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error." });
});

/* ================= START SERVER, AUTO-SEED & GRACEFUL SHUTDOWN ================= */
let server;

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log("Connected to MongoDB.");
    await seedIfEmpty();
    server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Oriental Pearl server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });

const shutdown = async () => {
  if (server) server.close();
  await mongoose.connection.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
