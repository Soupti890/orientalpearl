require("dotenv").config();
const mongoose = require("mongoose");
const { MenuItem } = require("./models");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oriental_pearl";

const RAW_MENU = [
  {
    title: "SOUPS",
    note: "Slow-simmered broths, made to share",
    items: [
      { name: "Classic Manchow Soup", price: "₹210+", desc: "Hearty and spicy with ginger, topped with crisp fried noodles.", diet: "both", spice: 2, variants: [["Veg","₹210"],["Chicken","₹230"]] },
      { name: "Hot & Sour Soup", price: "₹200+", desc: "Bold, tangy and pepper-warm — the classic pick-me-up.", diet: "both", spice: 2, variants: [["Veg","₹200"],["Chicken","₹220"]] },
      { name: "Sweet Corn Soup", price: "₹200+", desc: "Creamy golden corn and seasonal vegetables.", diet: "both", spice: 0, variants: [["Veg","₹200"],["Chicken","₹220"]] },
      { name: "Lemon Coriander Soup", price: "₹210+", desc: "Zesty, fragrant broth bright with fresh coriander.", diet: "both", spice: 1, variants: [["Veg","₹210"],["Chicken","₹230"]] },
      { name: "Mushroom & Pok Choy Clear Soup", price: "₹220+", desc: "Earthy bok choy and mushrooms in a crystal-clear stock.", diet: "both", spice: 0, variants: [["Veg","₹220"],["Chicken","₹240"]] },
      { name: "3 Treasure Clear Soup", price: "₹220+", desc: "A trio of seasonal vegetables in a light nourishing broth.", diet: "both", spice: 0, variants: [["Veg","₹220"],["Chicken","₹250"]] },
      { name: "Wanton Clear Soup", price: "₹230+", desc: "Handmade dumplings in clear sesame-scallion stock.", diet: "both", spice: 0, variants: [["Veg","₹230"],["Chicken","₹250"]] },
      { name: "Lung Fung Soup", price: "₹230", desc: "Thick specialty with mushrooms, egg drop and fine herbs.", diet: "nonveg", spice: 1 },
      { name: "Chimney Soup", price: "₹350+", desc: "Our most luxurious broth — a sprawling, aromatic chimney pot of meats and vegetables, perfect for sharing.", diet: "both", spice: 1, variants: [["Veg","₹350"],["Chicken","₹380"],["Shrimp","₹400"],["Mixed","₹450"]] },
      { name: "Chicken Asparagus Soup", price: "₹350", desc: "Silky broth pairing tender chicken strips with fresh asparagus.", diet: "nonveg", spice: 0 },
      { name: "Thai Soup", price: "₹260+", desc: "Fragrant golden broth of galangal and lemongrass.", diet: "nonveg", spice: 2, variants: [["Chicken","₹260"],["Shrimp","₹280"],["Mixed","₹300"]] },
      { name: "Tom Yum Soup", price: "₹300+", desc: "Kaffir lime, lemongrass and chilli in a vibrant hot-sour broth.", diet: "nonveg", spice: 3, variants: [["Chicken","₹300"],["Shrimp","₹320"]] }
    ]
  },
  {
    title: "DIM SUMS & DUMPLINGS",
    note: 'Hand-folded, steamed to order — "to touch the heart"',
    items: [
      { name: "Steamed Dumplings (10 pcs)", price: "₹200+", desc: "Simple, classic and comforting, with our signature dip.", diet: "both", spice: 1, variants: [["Veg","₹200"],["Chicken","₹230"]] },
      { name: "Pan Fried Dumplings (10 pcs)", price: "₹220+", desc: "Finished on a hot griddle for extra flavour and bite.", diet: "both", spice: 1, variants: [["Veg","₹220"],["Chicken","₹250"]] },
      { name: "Siu Mai (6 pcs)", price: "₹290+", desc: "Open-faced dumplings, succulent and meaty.", diet: "nonveg", spice: 1, variants: [["Chicken","₹290"],["Mixed","₹330"]] },
      { name: "Crystal Dumplings (8 pcs)", price: "₹290+", desc: "Beautifully translucent, delicate and refined.", diet: "both", spice: 0, variants: [["Veg","₹290"],["Chicken","₹320"]] },
      { name: "Hakka Steamed Wantons (10 pcs)", price: "₹290+", desc: "Silky wonton skins over a seasoned filling.", diet: "both", spice: 1, variants: [["Veg","₹290"],["Chicken","₹320"]] },
      { name: "Sichuan Wantons (10 pcs)", price: "₹300+", desc: "Drizzled with tongue-numbing peppercorn sauce and toasted chilli oil.", diet: "both", spice: 3, variants: [["Veg","₹300"],["Chicken","₹330"],["Mixed","₹350"]] },
      { name: "Shanghai Pan-Fried Dumplings (8 pcs)", price: "₹290+", desc: "Golden crunchy base, juicy heart — Sheng Jian Bao style.", diet: "both", spice: 1, variants: [["Veg","₹290"],["Chicken","₹320"]] },
      { name: "Ching Kao (10 pcs)", price: "₹290+", desc: "Traditional pan-seared dumplings with a rustic pleat.", diet: "both", spice: 1, variants: [["Veg","₹290"],["Chicken","₹310"]] },
      { name: "Deep Fried Wantons (10 pcs)", price: "₹290+", desc: "Shatteringly crisp parcels with a sweet-spicy dip.", diet: "both", spice: 1, variants: [["Veg","₹290"],["Chicken","₹320"]] },
      { name: "Hargow (6 pcs)", price: "₹340", desc: "Plump shrimp in a silky wheat-starch wrapper.", diet: "nonveg", spice: 0 },
      { name: "Yaki Gyoza (8 pcs)", price: "₹350", desc: "Japanese potstickers, seared crisp outside.", diet: "nonveg", spice: 1 },
      { name: "Cabbage Roll Dumplings (8 pcs)", price: "₹330", desc: "Tender cabbage leaves wrapped around seasoned chicken.", diet: "nonveg", spice: 1 },
      { name: "Vietnamese Summer Roll (6–12 pcs)", price: "₹280+", desc: "Cool rice-paper rolls with tangy peanut or chilli dip.", diet: "both", spice: 1, variants: [["Veg","₹280"],["Chicken","₹320"],["Shrimp","₹350"]] },
      { name: "Yam Kiao Mein (Singara Chow)", price: "₹350+", desc: "Crispy wanton singaras over seasoned noodles — a Tiretta breakfast classic.", diet: "nonveg", spice: 1, variants: [["Chicken","₹350"],["Mixed","₹370"]] }
    ]
  },
  {
    title: "STARTERS — VEG GARDEN",
    note: "Wok-tossed appetizers from the vegetable patch",
    items: [
      { name: "Hakka Chilli Paneer", price: "₹250", desc: "Paneer cubes, bell peppers and a punchy soy-chilli glaze.", diet: "veg", spice: 2 },
      { name: "Hakka Chilli Babycorn", price: "₹250", desc: "Golden baby corn in our Hakka-style spicy sauce.", diet: "veg", spice: 2 },
      { name: "Honey Glazed Crispy Babycorn", price: "₹280", desc: "Crisp-fried babycorn under a silky honey glaze.", diet: "veg", spice: 1 },
      { name: "Salt & Pepper Mushroom", price: "₹250", desc: "Batter-fried mushrooms with Sichuan pepper and burnt garlic.", diet: "veg", spice: 2 },
      { name: "Crispy Chilli Potato", price: "₹230", desc: "Golden wedges tossed in a tangy-spicy sauce.", diet: "veg", spice: 2 },
      { name: "Spring Roll (6–12 pcs)", price: "₹250", desc: "Hand-rolled pastry, julienned greens, sweet-spicy dip.", diet: "veg", spice: 1 },
      { name: "French Fries", price: "₹180", desc: "Golden and lightly salted — perfect for younger diners.", diet: "veg", spice: 0 },
      { name: "Green Salad", price: "₹120", desc: "Crisp seasonal garden vegetables.", diet: "veg", spice: 0 }
    ]
  },
  {
    title: "STARTERS — CHICKEN & WINGS",
    note: "From the roaring wok",
    items: [
      { name: "Red Pepper Chilli Chicken (10 pcs)", price: "₹300", desc: "Tender chicken, bell peppers and fresh green chillies.", diet: "nonveg", spice: 3 },
      { name: "Lat Mei Kai (10 pcs)", price: "₹310", desc: "Crisp chicken cubes with dry red chillies and Sichuan pepper.", diet: "nonveg", spice: 3 },
      { name: "Lollipop Chicken (8 pcs)", price: "₹310", desc: "Chicken lollipops in a garlic-chilli glaze.", diet: "nonveg", spice: 2 },
      { name: "Dragon Fire Satay Chicken (8 pcs)", price: "₹320", desc: "Grilled skewers glazed with a fiery aromatic rub.", diet: "nonveg", spice: 3 },
      { name: "Thread Chicken (8 pcs)", price: "₹320", desc: "Chicken wrapped in fine noodle threads, deep-fried golden.", diet: "nonveg", spice: 1 },
      { name: "Hakka Chilli Wings (8 pcs)", price: "₹320", desc: "Green chilli, soy and garlic — pure Tangra punch.", diet: "nonveg", spice: 3 },
      { name: "Pattaya Chicken (10 pcs)", price: "₹320", desc: "Thai coastal spices — lemongrass and lime.", diet: "nonveg", spice: 2 },
      { name: "Kung Pao Chicken (10 pcs)", price: "₹320", desc: "Smoky-sweet-spicy with crunchy peanuts and dried chillies.", diet: "nonveg", spice: 2 },
      { name: "5-Spice Chicken (10 pcs)", price: "₹310", desc: "Star anise, cloves, cinnamon, Sichuan pepper and fennel.", diet: "nonveg", spice: 2 },
      { name: "Drums of Heaven (8 pcs)", price: "₹330", desc: "Lollipop wings in a spicy-sweet garlic-chilli glaze.", diet: "nonveg", spice: 2 },
      { name: "Korean Fried Chicken Wings (8 pcs)", price: "₹350", desc: "Double-fried, glazed in soy-garlic gochujang.", diet: "nonveg", spice: 2 },
      { name: "Honey Glazed Chicken Wings (8 pcs)", price: "₹350", desc: "Sticky honey glaze and toasted sesame.", diet: "nonveg", spice: 1 }
    ]
  },
  {
    title: "MAINS — VEG",
    note: "Temple-fresh, wok-seared",
    items: [
      { name: "Wok-Seared Chinese Greens", price: "₹330", desc: "Pok choy and seasonal greens with toasted garlic and light soy.", diet: "veg", spice: 0 },
      { name: "Chilli Tofu with Cashews", price: "₹350", desc: "Silken tofu, roasted cashews and an aromatic chilli glaze.", diet: "veg", spice: 2 },
      { name: "Braised Monk Vegetables", price: "₹350", desc: "Temple-style medley of vegetables, mushrooms and tofu.", diet: "veg", spice: 0 },
      { name: "Sichuan Style Vegetables", price: "₹350", desc: "Garden vegetables in numbing Sichuan peppercorn sauce.", diet: "veg", spice: 3 },
      { name: "Stir-Fry Mixed Vegetables", price: "₹350", desc: "Flash-fried with ginger and garlic to keep the bite.", diet: "veg", spice: 1 }
    ]
  },
  {
    title: "MAINS — CHICKEN & LAMB",
    note: "Cooked to order — the spice trail runs hot",
    items: [
      { name: "Sriracha Lime Chicken", price: "₹310", desc: "Zesty sriracha heat with bright lime.", diet: "nonveg", spice: 2 },
      { name: "Chicken in Manchurian Sauce", price: "₹350", desc: "Ginger, garlic and chilli in tangy dark soy.", diet: "nonveg", spice: 2 },
      { name: "Chicken in Hoisin Sauce", price: "₹350", desc: "Thick, fragrant, sweet-salty gravy.", diet: "nonveg", spice: 1 },
      { name: "Sesame Honey Chicken", price: "₹350", desc: "Golden honey glaze and toasted sesame.", diet: "nonveg", spice: 1 },
      { name: "Hunan Chicken", price: "₹350", desc: 'Dry-spicy "ganla" stir-fry with fresh chillies.', diet: "nonveg", spice: 3 },
      { name: "Classic Hakka Chilli Chicken", price: "₹350+", desc: "The Tangra icon — gravy or semi-gravy.", diet: "nonveg", spice: 3, variants: [["Half","₹350"],["Whole Chicken","₹490"]] },
      { name: "Chicken in Black Bean Sauce", price: "₹370", desc: "Fermented black beans, deep earthy umami.", diet: "nonveg", spice: 1 },
      { name: "Hu-Pak Chicken", price: "₹360", desc: "Regional favourite with an aromatic balanced sauce.", diet: "nonveg", spice: 2 },
      { name: "Mapo Tofu (with Chicken)", price: "₹360", desc: "Silken tofu and minced chicken in fiery bean sauce.", diet: "nonveg", spice: 3 },
      { name: "Chicken in Sichuan Sauce", price: "₹360", desc: "Signature numbing heat of Sichuan peppercorns.", diet: "nonveg", spice: 3 },
      { name: "Cantonese Style Chicken", price: "₹380", desc: "Light clear gravy with ginger and scallion.", diet: "nonveg", spice: 0 },
      { name: "Chicken in Oyster Sauce", price: "₹380", desc: "Silky glossy brown sauce — a Cantonese staple.", diet: "nonveg", spice: 1 },
      { name: "Korean Style Chicken", price: "₹380", desc: "Mildly spiced, savoury-sweet glaze.", diet: "nonveg", spice: 2 },
      { name: "Chicken with Cashew Nuts", price: "₹380", desc: "Crunchy roasted cashews in mild brown sauce.", diet: "nonveg", spice: 1 },
      { name: "Tsing Hoi Chicken", price: "₹380", desc: "Unique spice blend in a vibrant gravy.", diet: "nonveg", spice: 2 },
      { name: "Bali Chicken", price: "₹380", desc: "Indonesian herbs with a hint of tropical spice.", diet: "nonveg", spice: 2 },
      { name: "White Garlic Chicken", price: "₹380", desc: "Punchy toasted garlic in a velvety sauce.", diet: "nonveg", spice: 1 },
      { name: "Stir-Fry Chicken with Exotic Vegetables", price: "₹380", desc: "Seasonal greens in a light soy glaze.", diet: "nonveg", spice: 1 },
      { name: "Devil's Chicken", price: "₹380", desc: "Our spiciest chicken — a fiery blend of chillies and peppers.", diet: "nonveg", spice: 3 },
      { name: "Hot Garlic Chicken", price: "₹380", desc: "Pungent golden garlic meets sharp green chillies.", diet: "nonveg", spice: 3 },
      { name: "Thai Red Curry", price: "₹390", desc: "Coconut curry with lemongrass, galangal and red chilli.", diet: "nonveg", spice: 2 },
      { name: "General Tso's Chicken", price: "₹380+", desc: "Sweet, tangy, sesame-topped — the world-famous classic.", diet: "nonveg", spice: 2, variants: [["Half","₹380"],["Whole Chicken","₹490"]] },
      { name: "Shredded Lamb Congee Style", price: "₹490", desc: "Crisp-fried shredded lamb in a sweet-spicy glaze.", diet: "nonveg", spice: 2 },
      { name: "Sliced Lamb in Honey Black Pepper", price: "₹490", desc: "Honey sweetness against crushed black pepper.", diet: "nonveg", spice: 2 },
      { name: "Hot Garlic Pepper Lamb", price: "₹490", desc: "Lamb with toasted garlic, green chillies and black pepper.", diet: "nonveg", spice: 3 }
    ]
  },
  {
    title: "SEAFOOD — BHETKI FISH",
    note: "Every fish preparation is made exclusively with Bhetki · 8 pcs",
    items: [
      { name: "Salt & Pepper Fish", price: "₹400", desc: "Crisp fillets with sea salt, peppercorn and burnt garlic.", diet: "nonveg", spice: 2 },
      { name: "Sichuan Fish", price: "₹400", desc: "House-made Sichuan paste, numbing heat.", diet: "nonveg", spice: 3 },
      { name: "Tangra Style Hakka Chilli Fish", price: "₹400", desc: "The ultimate tribute — green chillies, onions, punchy dark soy.", diet: "nonveg", spice: 3 },
      { name: "5 Spice Fish", price: "₹410", desc: "Aromatic five-spice crust.", diet: "nonveg", spice: 2 },
      { name: "Pan Fried Chilli Fish", price: "₹410", desc: "Seared crust, ginger-garlic-chilli finish.", diet: "nonveg", spice: 3 },
      { name: "Kung Pao Fish", price: "₹410", desc: "Sweet-spicy-smoky with roasted peanuts.", diet: "nonveg", spice: 2 },
      { name: "Pattaya Fish", price: "₹410", desc: "Coastal tang of lemongrass and lime.", diet: "nonveg", spice: 2 },
      { name: "Butter Garlic Fish", price: "₹420", desc: "Silky butter sauce with toasted golden garlic.", diet: "nonveg", spice: 1 },
      { name: "Fish in Sichuan Sauce", price: "₹460", desc: "Peppercorn heat with a bold spicy finish.", diet: "nonveg", spice: 3 },
      { name: "Hunan Fish", price: "₹460", desc: "Dry-spicy, fresh chillies, deep aroma.", diet: "nonveg", spice: 3 },
      { name: "Fish in Manchurian Sauce", price: "₹460", desc: "The iconic tangy dark-soy fusion staple.", diet: "nonveg", spice: 2 },
      { name: "Fish in Black Bean Sauce", price: "₹460", desc: "Fermented beans, salty earthy depth.", diet: "nonveg", spice: 1 },
      { name: "Fish in Chilli Oyster Sauce", price: "₹460", desc: "Glossy oyster glaze with a warming chilli kick.", diet: "nonveg", spice: 2 },
      { name: "Crispy Sweet & Sour Fish", price: "₹460", desc: "Pineapple, peppers and onions in house sauce.", diet: "nonveg", spice: 1 },
      { name: "Hot Garlic Fish", price: "₹480", desc: "Golden-toasted garlic and green chilli gravy.", diet: "nonveg", spice: 3 },
      { name: "Fish with Button Mushrooms in Oyster Sauce", price: "₹480", desc: "Succulent fillets and mushrooms in silky brown gravy.", diet: "nonveg", spice: 1 },
      { name: "Lemon Fish", price: "₹480", desc: "Delicate translucent citrus sauce.", diet: "nonveg", spice: 0 },
      { name: "Mandarin Fish", price: "₹470", desc: "Savoury-sweet sauce of Northern China.", diet: "nonveg", spice: 1 },
      { name: "Cantonese Style Steamed Whole Fish", price: "₹900", desc: "Ginger, scallion and superior soy over the freshest catch — pre-order 24 hours ahead.", diet: "nonveg", spice: 0 }
    ]
  },
  {
    title: "SEAFOOD — PRAWNS",
    note: "All portions consist of 8 pieces",
    items: [
      { name: "Chinese Prawn Crackers", price: "₹250", desc: "Light, crunchy and addictive.", diet: "nonveg", spice: 0 },
      { name: "Hakka Chilli Prawns", price: "₹450", desc: "The quintessential Tangra toss — green chilli, garlic, soy.", diet: "nonveg", spice: 3 },
      { name: "Butter Garlic Chilli Prawns", price: "₹450", desc: "Rich butter sauce, toasted garlic, hint of red chilli.", diet: "nonveg", spice: 2 },
      { name: "Freddie Prawns", price: "₹450", desc: "A house mystery — ask your server for today's secret twist!", diet: "nonveg", spice: 2 },
      { name: "Gold Coins (Shrimp on Toast)", price: "₹450", desc: "Retro favourite — prawn mince on crisp sesame toast.", diet: "nonveg", spice: 1 },
      { name: "Kung Pao Prawns", price: "₹470", desc: "Sweet-spicy with roasted peanuts and scorched chillies.", diet: "nonveg", spice: 2 },
      { name: "Pattaya Prawns", price: "₹470", desc: "Lemongrass, lime leaf and bird's-eye chilli.", diet: "nonveg", spice: 2 },
      { name: "Steamed Prawns", price: "₹470", desc: "The purist's choice, with ginger-soy dip.", diet: "nonveg", spice: 0 },
      { name: "Prawns in Sweet & Sour Sauce", price: "₹470", desc: "Pineapple, onion and pepper in a translucent glaze.", diet: "nonveg", spice: 1 },
      { name: "Golden Fried Prawns", price: "₹480", desc: "Jumbo prawns in a light crackling batter.", diet: "nonveg", spice: 0 },
      { name: "Hot Garlic Prawns", price: "₹480", desc: "Pungent garlic gravy with fresh green chillies.", diet: "nonveg", spice: 3 },
      { name: "Prawns in Chilli Oyster Sauce", price: "₹480", desc: "Glossy, indulgent, gently warming.", diet: "nonveg", spice: 2 },
      { name: "Prawns with Leeks & Green Peppers in Black Bean Sauce", price: "₹480", desc: "Salty-earthy umami balanced by sweet leeks.", diet: "nonveg", spice: 1 },
      { name: "Prawn in Sichuan Sauce", price: "₹480", desc: "Legendary peppercorn heat.", diet: "nonveg", spice: 3 },
      { name: "Teppanyaki Prawns", price: "₹480", desc: "Griddle-seared with soy glaze and scallions.", diet: "nonveg", spice: 1 },
      { name: "Stir-Fry Prawns in Chef's Special Sauce", price: "₹480", desc: "Our signature — a secret blend of aromatic spices.", diet: "nonveg", spice: 2 },
      { name: "Hunan Prawns", price: "₹490", desc: "Bold fresh-chilli fire.", diet: "nonveg", spice: 3 },
      { name: "Thai Red Curry (Prawn)", price: "₹500", desc: "Creamy coconut curry with lemongrass and galangal.", diet: "nonveg", spice: 2 }
    ]
  },
  {
    title: "NOODLES & MEI FUN",
    note: "True wok-hei · add-ons: egg ₹40 · chicken ₹50 · prawns ₹70",
    items: [
      { name: "Classic Hakka Chow Mein", price: "₹220+", desc: "The quintessential street-style toss with crunchy vegetables and savoury soy.", diet: "both", spice: 1, variants: [["Veg","₹220"],["Egg","₹240"],["Chicken","₹270"],["Shrimp","₹290"],["Mixed","₹320"]] },
      { name: "Classic Mei Fun", price: "₹220+", desc: "Wok-tossed rice vermicelli — smoky wok hei in every bite.", diet: "both", spice: 1, variants: [["Veg","₹220"],["Egg","₹240"],["Chicken","₹270"],["Shrimp","₹290"],["Mixed","₹320"]] },
      { name: "Singapore Style Mei Fun", price: "₹300+", desc: "Fragrant curry-tossed vermicelli.", diet: "both", spice: 2, variants: [["Veg","₹300"],["Mixed","₹320"]] },
      { name: "Burnt Garlic Noodles", price: "₹300+", desc: "Smoky, pungent aroma of deeply toasted garlic.", diet: "both", spice: 1, variants: [["Veg","₹300"],["Mixed","₹330"]] },
      { name: "Sichuan Chow Mein", price: "₹300+", desc: "Bold, robust sauce with lingering numbing heat.", diet: "both", spice: 3, variants: [["Veg","₹300"],["Mixed","₹330"]] },
      { name: "Dan Dan Mein", price: "₹330", desc: "Rich, nutty, spicy Sichuan street noodles.", diet: "nonveg", spice: 3 },
      { name: "Fung Mei Mein", price: "₹320", desc: "Specialty texture and savoury seasoning.", diet: "nonveg", spice: 1 },
      { name: "American Chopsuey", price: "₹330", desc: "Crispy noodles with tangy sweet-sour tomato gravy.", diet: "nonveg", spice: 1 },
      { name: "Chinese Chopsuey", price: "₹300+", desc: "Crispy noodles under a delicate white gravy.", diet: "both", spice: 0, variants: [["Veg","₹300"],["Chicken","₹330"],["Mixed","₹350"]] },
      { name: "Cantonese Style Gravy Noodles", price: "₹300+", desc: "Silky egg-drop clear gravy over soft noodles.", diet: "both", spice: 0, variants: [["Veg","₹300"],["Mixed","₹350"]] }
    ]
  },
  {
    title: "RICE",
    note: "Wok-tossed grains · add-ons: egg ₹40 · chicken ₹50 · prawns ₹70",
    items: [
      { name: "Steamed Rice", price: "₹150", desc: "Fluffy long-grain — the canvas for our gravies.", diet: "veg", spice: 0 },
      { name: "Classic Hakka Fried Rice", price: "₹220+", desc: "The essential favourite with garden vegetables and light soy.", diet: "both", spice: 0, variants: [["Veg","₹220"],["Egg","₹240"],["Chicken","₹270"],["Shrimp","₹290"],["Mixed","₹320"]] },
      { name: "Star Anise Fried Rice", price: "₹300+", desc: "Sweet licorice notes of whole star anise.", diet: "both", spice: 1, variants: [["Veg","₹300"],["Mixed","₹320"]] },
      { name: "5-Spice Fried Rice", price: "₹300+", desc: "Warm, complex five-spice aroma.", diet: "both", spice: 1, variants: [["Veg","₹300"],["Mixed","₹320"]] },
      { name: "Butter Garlic Fried Rice", price: "₹300+", desc: "Abundant toasted garlic and a silky butter glaze.", diet: "both", spice: 0, variants: [["Veg","₹300"],["Mixed","₹320"]] },
      { name: "Sichuan Fried Rice", price: "₹300+", desc: "House peppercorn paste and scorched red chillies.", diet: "both", spice: 3, variants: [["Veg","₹300"],["Mixed","₹330"]] },
      { name: "Moon Faan", price: "₹320+", desc: "A sophisticated dark specialty rice with premium soy.", diet: "both", spice: 1, variants: [["Veg","₹320"],["Mixed","₹350"]] },
      { name: "Basil Fried Rice", price: "₹320+", desc: "Bright Thai basil with a peppery finish.", diet: "both", spice: 2, variants: [["Veg","₹320"],["Mixed","₹350"]] },
      { name: "Cantonese Dry Fried Rice", price: "₹320", desc: "Clean and light — pure rice aroma.", diet: "nonveg", spice: 0 },
      { name: "Cantonese Gravy Fried Rice", price: "₹350", desc: "Smothered in silky egg-drop gravy.", diet: "nonveg", spice: 0 }
    ]
  },
  {
    title: "DESSERTS",
    note: "Sweet endings, poured at the table",
    items: [
      { name: "Darsan with Ice Cream", price: "₹230+", desc: "Crispy honey-glazed noodle nest, sesame, vanilla ice cream.", diet: "veg", spice: 0, variants: [["Regular","₹230"],["Large","₹300"]] },
      { name: "Toffee Walnut with Ice Cream", price: "₹250", desc: "Candied walnuts in buttery toffee over smooth ice cream.", diet: "veg", spice: 0 },
      { name: "Brownie with Ice Cream", price: "₹250", desc: "Warm fudgy brownie, melting scoop on top.", diet: "veg", spice: 0 },
      { name: "Tutti Frutti", price: "₹250", desc: "Candied fruit medley over chilled scoops.", diet: "veg", spice: 0 },
      { name: "Dates Pancake", price: "₹250", desc: "Warm pancakes stuffed with sweet date filling.", diet: "veg", spice: 0 },
      { name: "Caramelised Banana Fritters", price: "₹200+", desc: "Golden banana, caramel drizzle, ice cream.", diet: "veg", spice: 0, variants: [["Regular","₹200"],["Large","₹270"]] },
      { name: "Artisanal Ice Cream Scoops", price: "₹100+", desc: "Vanilla, strawberry, tender coconut, choco chips, nolen gur, mango, black currant.", diet: "veg", spice: 0, variants: [["Single","₹100"],["Double","₹180"]] }
    ]
  },
  {
    title: "BEVERAGES",
    note: "Boba, mojitos & premium coolers",
    items: [
      { name: "Carbonated Soft Drinks", price: "₹70", desc: "Chilled cans and bottles.", diet: "veg", spice: 0 },
      { name: "Mineral Water", price: "₹30", desc: "Sealed bottle.", diet: "veg", spice: 0 },
      { name: "Fresh Lime Water", price: "₹100", desc: "Sweet or salted.", diet: "veg", spice: 0 },
      { name: "Fresh Lime Soda", price: "₹120", desc: "Sweet, salted or mixed.", diet: "veg", spice: 0 },
      { name: "Coffee Boba", price: "₹200", desc: "Chewy boba pearls over iced coffee.", diet: "veg", spice: 0 },
      { name: "Matcha Boba", price: "₹200", desc: "Earthy green tea with milk and boba.", diet: "veg", spice: 0 },
      { name: "Coconut Boba", price: "₹200", desc: "Tropical coconut with boba.", diet: "veg", spice: 0 },
      { name: "Taro Boba", price: "₹200", desc: "Purple yam sweetness with boba.", diet: "veg", spice: 0 },
      { name: "Virgin Mojito", price: "₹200", desc: "Classic mint-lime cooler.", diet: "veg", spice: 0 },
      { name: "Mint Mojito", price: "₹200", desc: "Extra mint, extra frost.", diet: "veg", spice: 0 },
      { name: "Green Apple Mojito", price: "₹200", desc: "Crisp apple fizz.", diet: "veg", spice: 0 },
      { name: "Strawberry Mojito", price: "₹200", desc: "Berry-bright refresher.", diet: "veg", spice: 0 },
      { name: "Vietnamese Iced Coffee", price: "₹250", desc: "Slow-drip coffee over condensed milk.", diet: "veg", spice: 0 },
      { name: "Thai Iced Tea", price: "₹250", desc: "Creamy spiced tea, poured cold.", diet: "veg", spice: 0 },
      { name: "Signature Coolers", price: "₹250", desc: "Blue Lagoon, Mango Tango, Kiwi Fizz, Shirley Temple, Virgin Pina Colada, Peach & Lemon Iced Tea, Spicy Guava, King of Summer, Spanish Sangria.", diet: "veg", spice: 0 }
    ]
  }
];

async function seedIfEmpty() {
  const existingCount = await MenuItem.countDocuments();
  if (existingCount > 0) return;

  const docs = [];
  RAW_MENU.forEach((cat, idx) => {
    cat.items.forEach((item) => {
      docs.push({
        category: cat.title,
        categoryOrder: idx,
        categoryNote: cat.note,
        name: item.name,
        price: item.price,
        desc: item.desc,
        diet: item.diet,
        spice: item.spice || 0,
        variants: (item.variants || []).map(([label, price]) => ({ label, price })),
        isAvailable: true
      });
    });
  });

  await MenuItem.insertMany(docs);
  console.log(`Auto-seeded ${docs.length} Oriental Pearl menu items across ${RAW_MENU.length} categories.`);
}

if (require.main === module) {
  mongoose
    .connect(MONGO_URI)
    .then(async () => {
      console.log("Connected to MongoDB for seeding...");
      await MenuItem.deleteMany({});
      await seedIfEmpty();
      await mongoose.connection.close();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err.message);
      process.exit(1);
    });
}

module.exports = { RAW_MENU, seedIfEmpty };
