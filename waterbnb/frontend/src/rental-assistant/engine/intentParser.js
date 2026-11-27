import { normalizeText, fuzzyContains } from "./fuzzyMatcher";

const AMENITIES = {
  pool: ["pool", "swimming pool", "swimming", "swim"],
  parking: ["parking", "car parking", "vehicle parking"],
  wifi: ["wifi", "wi fi", "internet"],
  barbecue: ["bbq", "barbecue", "barbeque", "grill"],
  petFriendly: ["pet friendly", "pets allowed", "dog friendly", "pets welcome"],
  garden: ["garden", "lawn", "green space"],
  ac: ["ac", "air conditioning", "air conditioner", "air cooled"],
};

const PROPERTY_TYPES = {
  farmhouse: ["farmhouse", "farm house", "farm stay"],
  apartment: ["apartment", "flat"],
  homestay: ["homestay", "home stay"],
  cottage: ["cottage"],
  resort: ["resort"],
  villa: ["villa"],
  cabin: ["cabin"],
  house: ["independent house", "house", "home"],
};

const LOCATIONS = [
  "Hyderabad",
  "Shamshabad",
  "Moinabad",
  "Shankarpally",
  "Chevella",
  "Vikarabad",
  "Medchal",
  "Gandipet",
];

function extractGuests(text) {
  const patterns = [
    /\b(\d+)\s*(?:people|persons|guests|pax|members)\b/i,
    /\bfor\s+(\d+)\s*(?:people|persons|guests|pax)?\b/i,
    /\bwe\s+are\s+(\d+)\b/i,
    /\bwe're\s+(\d+)\b/i,
    /\bgroup\s+of\s+(\d+)\b/i,
    /\bfamily\s+of\s+(\d+)\b/i,
    /\b(\d+)\s+of\s+us\b/i,
    /\b(\d+)\s+people\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const value = Number(match[1]);
      if (value > 0 && value <= 1000) return value;
    }
  }

  return null;
}

function extractBudget(text) {
  const normalized = text.replace(/,/g, "");

  const patterns = [
    /(?:under|below|less than|maximum|max|budget|within|up to|upto)\s*₹?\s*(\d+(?:\.\d+)?)\s*(k)?\b/i,
    /₹\s*(\d+(?:\.\d+)?)\s*(k)?\b/i,
    /\b(\d+(?:\.\d+)?)\s*k\s*(?:rupees|rs)?\b/i,
    /\b(\d+)\s*(?:rupees|rs|inr)\b/i,
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);

    if (match) {
      let value = Number(match[1]);
      if (match[2]) value *= 1000;

      if (value > 0) return value;
    }
  }

  return null;
}

function extractLocation(text) {
  const normalized = normalizeText(text);

  return LOCATIONS.find(location =>
    normalized.includes(location.toLowerCase())
  ) || null;
}

function extractPropertyType(text) {
  const normalized = normalizeText(text);

  // Priority matters: farmhouse must be detected before house.
  for (const [type, keywords] of Object.entries(PROPERTY_TYPES)) {
    if (keywords.some(keyword =>
      normalized.includes(normalizeText(keyword))
    )) {
      return type;
    }
  }

  return null;
}

function extractAmenities(text) {
  const normalized = normalizeText(text);
  const found = [];

  for (const [amenity, keywords] of Object.entries(AMENITIES)) {
    if (fuzzyContains(normalized, keywords, 0.80)) {
      found.push(amenity);
    }
  }

  return found;
}

function extractRemovedAmenities(text) {
  const normalized = normalizeText(text);
  const removed = [];

  for (const [amenity, keywords] of Object.entries(AMENITIES)) {
    for (const keyword of keywords) {
      const phrase = normalizeText(keyword);

      const patterns = [
        `no ${phrase}`,
        `without ${phrase}`,
        `dont need ${phrase}`,
        `do not need ${phrase}`,
        `not necessary ${phrase}`,
        `remove ${phrase}`,
        `remove the ${phrase}`,
        `skip ${phrase}`,
        `skip the ${phrase}`,
      ];

      if (patterns.some(pattern => normalized.includes(pattern))) {
        removed.push(amenity);
        break;
      }
    }
  }

  return [...new Set(removed)];
}

function extractPreferences(text) {
  const normalized = normalizeText(text);
  const preferences = [];

  if (
    /\b(peaceful|quiet|calm|secluded|tranquil)\b/.test(normalized)
  ) preferences.push("quiet");

  if (
    /\b(private|privacy|exclusive)\b/.test(normalized)
  ) preferences.push("private");

  if (
    /\b(luxury|premium|upscale)\b/.test(normalized)
  ) preferences.push("luxury");

  if (
    /\b(cheap|budget|affordable|inexpensive)\b/.test(normalized)
  ) preferences.push("budget");

  return preferences;
}

function extractOccasion(text) {
  const normalized = normalizeText(text);

  if (normalized.includes("birthday")) return "birthday";
  if (normalized.includes("anniversary")) return "anniversary";
  if (normalized.includes("party")) return "party";
  if (normalized.includes("team outing")) return "team outing";
  if (normalized.includes("family")) return "family";

  return null;
}

function detectReset(text) {
  const normalized = normalizeText(text);

  return [
    "start over",
    "new search",
    "start a new search",
    "reset search",
    "clear everything",
    "forget previous search",
    "forget previous requirements",
    "start fresh",
    "new requirements",
  ].some(phrase => normalized.includes(phrase));
}

function detectClearCommands(text) {
  const normalized = normalizeText(text);

  return {
    budget: /\b(remove|clear|cancel|forget|without)\s+(the\s+)?(budget|price|pricing)\b/.test(normalized),
    guests: /\b(remove|clear|cancel|forget)\s+(the\s+)?(guest|guests|people|capacity|group size)\b/.test(normalized),
    location: /\b(remove|clear|cancel|forget)\s+(the\s+)?(location|area|place)\b/.test(normalized),
    propertyType: /\b(any property|any type|no property type|remove property type|clear property type|anything is fine)\b/.test(normalized),
    amenities: /\b(remove|clear|forget)\s+(all\s+)?(amenities|facilities)\b/.test(normalized),
    preferences: /\b(remove|clear|forget)\s+(all\s+)?(preferences|preference)\b/.test(normalized),
    occasion: /\b(remove|clear|forget)\s+(the\s+)?(occasion|event)\b/.test(normalized),
  };
}

function detectGenericGuestCorrection(text, currentState) {
  if (!currentState?.guests) return null;

  const normalized = normalizeText(text);

  // Context-aware forms such as "actually make it 8".
  const correctionPatterns = [
    /\b(?:actually|instead|make it|change it to|update it to|set it to|just make it)\s+(\d+)\b/i,
    /\b(?:actually|instead)\s+(\d+)\b/i,
  ];

  for (const pattern of correctionPatterns) {
    const match = normalized.match(pattern);
    if (match) {
      const value = Number(match[1]);
      if (value > 0 && value <= 1000) return value;
    }
  }

  return null;
}

export function parseRentalIntent(message, currentState = {}) {
  const text = String(message || "");
  const normalized = normalizeText(text);

  const explicitGuests = extractGuests(text);
  const contextualGuests =
    explicitGuests === null
      ? detectGenericGuestCorrection(text, currentState)
      : null;

  const guests = explicitGuests ?? contextualGuests;
  const budget = extractBudget(text);
  const location = extractLocation(text);
  const propertyType = extractPropertyType(text);
  const amenities = extractAmenities(text);
  const removeAmenities = extractRemovedAmenities(text);
  const preferences = extractPreferences(text);
  const occasion = extractOccasion(text);

  return {
    reset: detectReset(text),
    clear: detectClearCommands(text),

    guests,
    budget,
    location,
    propertyType,
    amenities,
    removeAmenities,
    preferences,
    occasion,

    mentioned: {
      guests: guests !== null,
      budget: budget !== null,
      location: location !== null,
      propertyType: propertyType !== null,
      amenities: amenities.length > 0,
      removeAmenities: removeAmenities.length > 0,
      preferences: preferences.length > 0,
      occasion: occasion !== null,
    },
  };
}
