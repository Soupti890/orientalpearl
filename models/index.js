const mongoose = require("mongoose");

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 40 },
    price: { type: String, required: true, trim: true, maxlength: 20 }
  },
  { _id: false }
);

const menuItemSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, index: true, maxlength: 80 },
    categoryOrder: { type: Number, required: true, index: true },
    categoryNote: { type: String, default: "", maxlength: 160 },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: String, required: true, trim: true, maxlength: 20 },
    desc: { type: String, required: true, trim: true, maxlength: 300 },
    diet: {
      type: String,
      enum: ["veg", "nonveg", "both"],
      required: true,
      index: true
    },
    spice: { type: Number, min: 0, max: 3, default: 0 },
    variants: { type: [variantSchema], default: [] },
    isAvailable: { type: Boolean, default: true }
  },
  { timestamps: true }
);

menuItemSchema.index({ name: "text", desc: "text", category: "text" });

const reservationSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    date: { type: String, required: true, maxlength: 15 },
    timeSlot: { type: String, required: true, maxlength: 20 },
    guests: { type: Number, required: true, min: 1, max: 50 },
    occasion: { type: String, default: "Casual dining", maxlength: 60 },
    specialRequests: { type: String, default: "", trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "seated", "cancelled"],
      default: "pending"
    }
  },
  { timestamps: true }
);

const partyEnquirySchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    occasion: { type: String, required: true, trim: true, maxlength: 80 },
    preferredDate: { type: String, default: "", maxlength: 15 },
    guests: { type: Number, required: true, min: 10, max: 500 },
    notes: { type: String, default: "", trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["new", "contacted", "booked", "closed"],
      default: "new"
    }
  },
  { timestamps: true }
);

const chatLogSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, index: true, maxlength: 64 },
    userMessage: { type: String, required: true, trim: true, maxlength: 300 },
    botReply: { type: String, required: true, maxlength: 1200 }
  },
  { timestamps: true }
);

// Auto-expire chat logs after 90 days to protect free-tier storage
chatLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

const MenuItem = mongoose.model("MenuItem", menuItemSchema);
const Reservation = mongoose.model("Reservation", reservationSchema);
const PartyEnquiry = mongoose.model("PartyEnquiry", partyEnquirySchema);
const ChatLog = mongoose.model("ChatLog", chatLogSchema);

module.exports = {
  MenuItem,
  Reservation,
  PartyEnquiry,
  ChatLog
};
