// Small, transparent product knowledge base used by the offline engine.
// Suggested ingredients are only suggestions — the maker confirms them.

export interface ProductKnowledge {
  match: RegExp;
  english: string;
  hindi: string;
  category: string;
  fssaiCategory: string;
  suggestedIngredients: string[];
  keywords: string[];
  storage: string;
  descriptor: string;
}

export const PRODUCT_KB: ProductKnowledge[] = [
  {
    match: /\b(aam|mango|kairi|keri|kairi)\b|आम|कैरी|आंबा|आंब्या/i,
    english: "Mango Pickle",
    hindi: "Aam ka Achaar",
    category: "Grocery › Pickles & Chutneys",
    fssaiCategory: "Pickles (fruit & vegetable products)",
    suggestedIngredients: [
      "Raw mango",
      "Mustard oil",
      "Salt",
      "Red chilli powder",
      "Turmeric",
      "Fenugreek seeds",
      "Fennel seeds",
      "Mustard seeds",
      "Asafoetida",
    ],
    keywords: ["mango pickle", "aam ka achar", "homemade achaar", "raw mango pickle", "mustard oil pickle"],
    storage: "Store in a cool, dry place. Always use a dry spoon.",
    descriptor: "raw mangoes, mustard oil and carefully selected Indian spices",
  },
  {
    match: /\b(nimbu|lemon|lime|limbu)\b|नींबू|लिंबू|लिंबा/i,
    english: "Lemon Pickle",
    hindi: "Nimbu ka Achaar",
    category: "Grocery › Pickles & Chutneys",
    fssaiCategory: "Pickles (fruit & vegetable products)",
    suggestedIngredients: ["Lemon", "Salt", "Red chilli powder", "Turmeric", "Mustard oil", "Asafoetida"],
    keywords: ["lemon pickle", "nimbu ka achar", "homemade lime pickle", "khatta nimbu achar"],
    storage: "Store in a cool, dry place. Always use a dry spoon.",
    descriptor: "sun-cured lemons, salt and traditional spices",
  },
  {
    match: /\b(mirchi|chilli|chili|chillies)\b|मिर्च|मिरची/i,
    english: "Green Chilli Pickle",
    hindi: "Mirchi ka Achaar",
    category: "Grocery › Pickles & Chutneys",
    fssaiCategory: "Pickles (fruit & vegetable products)",
    suggestedIngredients: ["Green chilli", "Mustard oil", "Salt", "Mustard seeds", "Fennel seeds", "Lemon juice"],
    keywords: ["chilli pickle", "mirchi ka achar", "hari mirch achar", "spicy pickle"],
    storage: "Store in a cool, dry place. Always use a dry spoon.",
    descriptor: "fresh green chillies, mustard oil and hand-ground spices",
  },
  {
    match: /\b(papad|papads|appalam)\b|पापड़|पापड/i,
    english: "Papad",
    hindi: "Papad",
    category: "Grocery › Papads & Fryums",
    fssaiCategory: "Papad and similar products",
    suggestedIngredients: ["Urad dal flour", "Salt", "Black pepper", "Cumin", "Asafoetida", "Edible oil"],
    keywords: ["homemade papad", "urad papad", "masala papad", "sun dried papad"],
    storage: "Store in an airtight container away from moisture.",
    descriptor: "urad dal flour, black pepper and cumin, rolled and sun-dried by hand",
  },
  {
    match: /\b(masala|masalas|spices?|garam)\b|मसाला|मसाले/i,
    english: "Masala",
    hindi: "Masala",
    category: "Grocery › Spices & Masalas",
    fssaiCategory: "Spices and condiments",
    suggestedIngredients: ["Coriander", "Cumin", "Black pepper", "Cardamom", "Cloves", "Cinnamon", "Bay leaf"],
    keywords: ["homemade masala", "garam masala", "stone ground masala", "fresh spices"],
    storage: "Store in an airtight container away from sunlight.",
    descriptor: "whole spices roasted and ground in small batches",
  },
  {
    match: /\b(millets?|ragi|bajra|jowar|nachni)\b|नाचणी|बाजरा|ज्वार|रागी/i,
    english: "Millet Snack",
    hindi: "Millet Product",
    category: "Grocery › Health Foods & Millets",
    fssaiCategory: "Cereal and millet products",
    suggestedIngredients: ["Millet flour", "Jaggery", "Ghee", "Cardamom"],
    keywords: ["millet snack", "ragi", "healthy snack", "shree anna", "bajra"],
    storage: "Store in an airtight container in a cool, dry place.",
    descriptor: "wholesome millets prepared the traditional way",
  },
  {
    match: /\b(chakli|namkeen|chivda|snacks?|ladoo|laddu|chakali)\b|चकली|चिवडा|नमकीन|लड्डू/i,
    english: "Homemade Snack",
    hindi: "Namkeen",
    category: "Grocery › Snacks & Namkeen",
    fssaiCategory: "Savoury snacks",
    suggestedIngredients: ["Rice flour", "Gram flour", "Edible oil", "Salt", "Spices"],
    keywords: ["homemade namkeen", "chakli", "festive snacks", "traditional snacks"],
    storage: "Store in an airtight container.",
    descriptor: "traditional recipes, fried fresh in small batches",
  },
];

export function knowledgeFor(productName?: string): ProductKnowledge | undefined {
  if (!productName) return undefined;
  return PRODUCT_KB.find((k) => k.match.test(productName));
}

/** Turn "aam", "Aam ka achaar", "mango pickle" into a tidy display name. */
export function tidyProductName(raw: string): string {
  const k = knowledgeFor(raw);
  const r = raw.trim();
  if (k && /achaar|achar|pickle|अचार|लोणचे/i.test(r + " " + k.english)) {
    // Normalise pickle names to "<X> Achaar"
    const base = k.hindi.replace(/ ka Achaar$/, "");
    return `${base} Achaar`;
  }
  if (k) return k.hindi;
  return r.replace(/\b\w/g, (c) => c.toUpperCase());
}
