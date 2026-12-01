/**
 * queryAnalyzer.js — Intent & entity extraction from raw user messages.
 *
 * Extracts structured intent, target SmartCart categories, brands, budget
 * constraints, and meaningful search keywords from natural language queries.
 */

const CATEGORY_MAP = [
  {
    keywords: ["toy", "toys", "playset", "lego", "brick", "hot wheels", "nerf", "crayon", "play"],
    categories: ["Toys", "Outdoor Toys", "Action Figures", "Dolls", "Board Games", "Puzzles"],
  },
  {
    keywords: ["outdoor toy", "scooter", "water blaster", "bubble", "pogo"],
    categories: ["Outdoor Toys", "Toys"],
  },
  {
    keywords: ["board game", "monopoly", "catan", "scrabble", "clue", "pandemic", "codenames", "risk", "sequence"],
    categories: ["Board Games", "Toys"],
  },
  {
    keywords: ["puzzle", "puzzles", "rubik", "jigsaw", "tetris", "brain teaser"],
    categories: ["Puzzles", "Board Games"],
  },
  {
    keywords: ["doll", "dolls", "barbie", "rapunzel", "monster high", "polly pocket"],
    categories: ["Dolls", "Toys"],
  },
  {
    keywords: ["action figure", "action figures", "funko", "transformers", "marvel legends", "darth vader"],
    categories: ["Action Figures", "Toys"],
  },
  {
    keywords: ["video game", "video games", "ps5", "playstation", "xbox", "nintendo", "switch", "fifa", "gta", "spider-man", "god of war", "console", "controller"],
    categories: ["Video Games"],
  },
  {
    keywords: ["laptop", "laptops", "macbook", "notebook pc", "xps", "pavilion", "vivobook", "thinkpad", "gaming laptop"],
    categories: ["Laptops"],
  },
  {
    keywords: ["phone", "phones", "smartphone", "smartphones", "mobile", "iphone", "galaxy s", "oneplus", "pixel", "poco", "realme"],
    categories: ["Smartphones", "Mobile"],
  },
  {
    keywords: ["headphone", "headphones", "earbud", "earbuds", "earphone", "airpods", "speaker", "audio", "anc", "noise-cancelling", "noise cancelling", "tws"],
    categories: ["Audio"],
  },
  {
    keywords: ["watch", "smartwatch", "wearable", "wearables", "smart band", "band", "fitness"],
    categories: ["Wearables", "Accessories"],
  },
  {
    keywords: ["desktop", "monitor", "computer", "computers", "pc", "uhd", "4k monitor"],
    categories: ["Computers"],
  },
  {
    keywords: ["keyboard", "mouse", "sunglasses", "ray-ban", "aviator", "accessories"],
    categories: ["Accessories"],
  },
  {
    keywords: ["tv", "tvs", "television", "televisions", "bravia", "qled"],
    categories: ["Televisions"],
  },
  {
    keywords: ["appliance", "appliances", "vacuum", "instant pot"],
    categories: ["Appliances"],
  },
  {
    keywords: ["trimmer", "hair dryer", "beard", "personal care"],
    categories: ["Personal Care"],
  },
  {
    keywords: ["echo", "kindle", "fire tv", "smart home", "electronics", "gadget"],
    categories: ["Electronics"],
  },
  {
    keywords: ["shoe", "shoes", "sneaker", "sneakers", "footwear", "boots", "heels", "sandals", "crocs", "air max", "ultraboost"],
    categories: ["Footwear", "Women's Footwear"],
  },
  {
    keywords: ["women", "woman", "kurta", "dress", "anarkali", "ladies", "saree", "trousers"],
    categories: ["Women's Clothing", "Women's Footwear", "Women's Accessories"],
  },
  {
    keywords: ["skincare", "skin care", "serum", "sunscreen", "cleanser", "moisturizer", "aloe", "scrub", "niacinamide"],
    categories: ["Skincare"],
  },
  {
    keywords: ["makeup", "beauty", "lip", "lipstick", "mascara", "foundation", "eyeshadow", "cosmetic"],
    categories: ["Beauty & Makeup"],
  },
  {
    keywords: ["jewelry", "earrings", "necklace", "choker", "tote"],
    categories: ["Women's Accessories", "Bags"],
  },
  {
    keywords: ["shirt", "t-shirt", "tshirt", "jeans", "hoodie", "jacket", "clothing", "clothes", "fashion", "apparel", "polo"],
    categories: ["Clothing", "Fashion", "Women's Clothing", "Kids Clothing"],
  },
  {
    keywords: ["kid", "kids", "child", "children", "baby", "onesie", "romper"],
    categories: ["Kids Clothing", "Toys", "Outdoor Toys", "Dolls", "Puzzles"],
  },
  {
    keywords: ["sport", "sports", "cricket", "football", "basketball", "badminton", "volleyball", "yoga", "gym", "tennis", "swimming", "racket", "bat", "shuttle"],
    categories: ["Sports", "Sports Equipment"],
  },
  {
    keywords: ["school", "stationery", "pencil", "pen", "notebook", "geometry", "water bottle", "acrylic"],
    categories: ["School Supplies"],
  },
  {
    keywords: ["bag", "bags", "luggage", "backpack", "suitcase", "carry-on"],
    categories: ["Bags"],
  },
  {
    keywords: ["work-from-home", "work from home", "wfh", "desk setup", "home office", "office setup", "setup"],
    categories: ["Laptops", "Computers", "Accessories", "Audio"],
  },
];

const KNOWN_BRANDS = [
  "apple", "samsung", "sony", "bose", "jbl", "boat", "oneplus", "google", "poco", "realme",
  "dell", "hp", "lenovo", "asus", "nike", "adidas", "puma", "converse", "crocs", "levis", "levi's",
  "tommy hilfiger", "h&m", "zara", "biba", "lego", "barbie", "hot wheels", "nerf", "funskool",
  "dyson", "philips", "lg", "logitech", "casio", "ray-ban", "samsonite", "north face",
  "cetaphil", "ordinary", "neutrogena", "la roche-posay", "lakme", "maybelline", "nyx",
  "yonex", "nivia", "cosco", "sg", "wilson", "spalding", "decathlon", "classmate", "parker",
];

const STOP_WORDS = new Set([
  "where", "can", "i", "get", "find", "buy", "show", "me", "the", "a", "an", "to", "for",
  "in", "on", "of", "with", "under", "below", "above", "around", "about", "need", "want",
  "looking", "suggest", "recommend", "best", "top", "good", "please", "hi", "hello", "hey",
  "what", "which", "is", "are", "do", "you", "have", "any", "some", "my", "budget", "setup",
  "build", "compare", "high-rated", "rated", "cheapest", "cheap", "affordable", "products",
  "items", "rs", "inr", "rupees", "price", "prices", "tell", "give", "list", "all",
]);

function parsePriceValue(rawNum, hasK) {
  const cleaned = Number(String(rawNum).replace(/,/g, ""));
  if (Number.isNaN(cleaned) || cleaned <= 0) return null;
  return hasK ? cleaned * 1000 : cleaned;
}

function extractBudgets(text) {
  let budgetMin = null;
  let budgetMax = null;

  // Range pattern: "between 1000 and 5000" or "1000 to 5000" or "1k-5k"
  const rangeMatch = text.match(/(?:between\s+)?(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?\s*(?:to|and|-)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?/i);
  if (rangeMatch) {
    const low = parsePriceValue(rangeMatch[1], Boolean(rangeMatch[2]));
    const high = parsePriceValue(rangeMatch[3], Boolean(rangeMatch[4]));
    if (low && high && high >= low) {
      return { budgetMin: low, budgetMax: high };
    }
  }

  // Max pattern: "under ₹80,000", "below 20k", "for ₹60,000", "within 5000", "budget 10k"
  const maxMatch = text.match(/(?:under|below|within|upto|up to|max|budget(?:\s+of)?|for|around)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?\b/i);
  if (maxMatch) {
    budgetMax = parsePriceValue(maxMatch[1], Boolean(maxMatch[2]));
  } else {
    // Currency symbol followed directly by number: "₹1,500" or "rs 500"
    const currencyMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k)?\b/i);
    if (currencyMatch) {
      budgetMax = parsePriceValue(currencyMatch[1], Boolean(currencyMatch[2]));
    }
  }

  // Min pattern: "above 5000", "over ₹10,000"
  const minMatch = text.match(/(?:above|over|min|more than|starting)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?\b/i);
  if (minMatch) {
    budgetMin = parsePriceValue(minMatch[1], Boolean(minMatch[2]));
  }

  return { budgetMin, budgetMax };
}

function matchesKeyword(text, kw) {
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(text);
}

const analyzeQuery = async (userMessage, currentContext = null) => {
  const lower = userMessage.toLowerCase().trim();
  const { budgetMin, budgetMax } = extractBudgets(lower);

  // Match categories via whole-word/phrase keyword table
  const matchedCategories = new Set();
  for (const entry of CATEGORY_MAP) {
    if (entry.keywords.some((kw) => matchesKeyword(lower, kw))) {
      entry.categories.forEach((c) => matchedCategories.add(c));
    }
  }

  // Match brands
  const brands = KNOWN_BRANDS.filter((b) => matchesKeyword(lower, b));

  // Extract meaningful tokens for text matching
  const rawTokens = lower
    .replace(/[₹,?!."']/g, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok) && !/^\d+k?$/.test(tok));

  // Determine intent
  let primaryIntent = "search";
  const isGreeting = /^(hi|hello|hey|good morning|good evening|help|what can you do|categories|menu)[!.\s?]*$/i.test(lower);
  if (isGreeting) {
    primaryIntent = "question";
  } else if (/\b(compare|vs|versus|difference|better between)\b/i.test(lower)) {
    primaryIntent = "compare";
  } else if (/\b(setup|build|bundle|kit|plan|allocate|combo)\b/i.test(lower) || (matchedCategories.size >= 3 && budgetMax)) {
    primaryIntent = "budget";
  } else if (/\b(best|suggest|recommend|top|popular|trending)\b/i.test(lower)) {
    primaryIntent = "recommend";
  }

  // Context carry-over for follow-ups like "under 20000" or "show cheaper"
  const categoriesList = Array.from(matchedCategories);
  const prevIntent = currentContext?.extractedIntent;
  const isFollowUpConstraint =
    categoriesList.length === 0 &&
    brands.length === 0 &&
    rawTokens.length <= 2 &&
    (budgetMax !== null || budgetMin !== null || /\b(more|other|cheaper|another|show more)\b/i.test(lower));

  if (isFollowUpConstraint && prevIntent?.category) {
    prevIntent.category.split(",").forEach((c) => {
      if (c.trim()) categoriesList.push(c.trim());
    });
  }

  return {
    primaryIntent,
    category: categoriesList.length > 0 ? categoriesList.join(", ") : null,
    categories: categoriesList,
    subCategory: null,
    budgetMin,
    budgetMax,
    brands,
    features: rawTokens,
    keywords: rawTokens,
    useCase: lower.includes("gaming")
      ? "gaming"
      : lower.includes("work") || lower.includes("office") || lower.includes("wfh")
      ? "work"
      : null,
    recipientType: lower.includes("gift") ? "gift" : "self",
    urgency: null,
    missingInfo: [],
    wantsMore: /\b(more|other|another|different)\b/i.test(lower),
  };
};

module.exports = { analyzeQuery };
