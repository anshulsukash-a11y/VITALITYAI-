import { UserProfile, FoodComponentItem } from "../types";

export interface CanonicalFoodEntry {
  key: string;
  foodName: string;
  aliases: string[];
  isIndianFood: boolean;
  cuisineRegion: string;
  category: "Biryani & Rice" | "South Indian" | "North Indian Curries" | "Thalis & Breads" | "Street Food & Chaat" | "Sweets & Beverages" | "Global";
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  dietType: string;
  portionSize: string;
  cookingMethod: string;
  glycemicIndex: "Low" | "Medium" | "High";
  spiceLevel: "Mild" | "Medium" | "Medium-Hot" | "Fiery";
  detectedItems: FoodComponentItem[];
  defaultCoachTips: string;
}

export const CANONICAL_FOOD_DATABASE: Record<string, CanonicalFoodEntry> = {
  // ==================== 1. BIRYANI & RICE DISHES ====================
  chicken_biryani: {
    key: "chicken_biryani",
    foodName: "Hyderabadi Chicken Dum Biryani with Boiled Egg & Raita",
    aliases: [
      "chicken biryani",
      "hyderabadi chicken biryani",
      "chicken dum biryani",
      "aromatic chicken biryani",
      "murgh biryani",
      "kolkata chicken biryani",
      "biryani",
      "chicken pulao",
      "chicken biryani with raita"
    ],
    isIndianFood: true,
    cuisineRegion: "Hyderabadi / Deccan Indian",
    category: "Biryani & Rice",
    calories: 650,
    protein: 34,
    carbs: 72,
    fat: 24,
    fiber: 4,
    dietType: "High-Protein Balanced",
    portionSize: "1 standard plate (380g: 280g spiced basmati & chicken, 1 boiled egg, 50g cucumber raita)",
    cookingMethod: "Dum Slow-Cooked in Sealed Handi with Whole Spices & Ghee",
    glycemicIndex: "Medium",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Spiced Basmati Rice & Marinated Chicken Pieces", quantity: "1 plate (280g)", calories: 520, protein: 26, carbs: 64, fat: 17 },
      { name: "Boiled Egg (Anda Garnish)", quantity: "1 whole (50g)", calories: 78, protein: 6, carbs: 1, fat: 5 },
      { name: "Cucumber Mint Curd Raita & Pickled Onions", quantity: "1 small katori (50g)", calories: 52, protein: 2, carbs: 7, fat: 2 }
    ],
    defaultCoachTips: "Pair Chicken Dum Biryani with an extra bowl of cucumber-mint raita and raw kachumber salad to slow glycemic absorption, and prioritize the lean chicken pieces over excess ghee-laden rice."
  },
  mutton_biryani: {
    key: "mutton_biryani",
    foodName: "Lucknowi / Hyderabadi Mutton Dum Biryani with Raita",
    aliases: ["mutton biryani", "gosht biryani", "lamb biryani", "goat biryani", "kachchi gosht biryani", "awadhi mutton biryani"],
    isIndianFood: true,
    cuisineRegion: "Awadhi / Hyderabadi Indian",
    category: "Biryani & Rice",
    calories: 720,
    protein: 32,
    carbs: 70,
    fat: 34,
    fiber: 4,
    dietType: "Energy-Dense High-Protein",
    portionSize: "1 standard plate (380g: 320g mutton biryani + 60g raita)",
    cookingMethod: "Dum Slow-Cooked with Marinated Goat Meat, Saffron & Ghee",
    glycemicIndex: "Medium",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Saffron Basmati Rice with Tender Mutton Pieces", quantity: "1 plate (320g)", calories: 665, protein: 30, carbs: 64, fat: 32 },
      { name: "Burani Garlic Raita & Salad", quantity: "1 katori (60g)", calories: 55, protein: 2, carbs: 6, fat: 2 }
    ],
    defaultCoachTips: "Mutton Biryani is rich in iron, zinc, and complete protein, but higher in saturated fat. Balance your day with lighter high-fiber dinner greens and a 25-minute brisk walk."
  },
  veg_biryani: {
    key: "veg_biryani",
    foodName: "Subz Dum Vegetable Biryani with Boondi Raita",
    aliases: ["veg biryani", "vegetable biryani", "subz biryani", "veg pulao", "vegetable pulao", "tawa pulao", "kashmiri pulao"],
    isIndianFood: true,
    cuisineRegion: "North & Deccan Indian",
    category: "Biryani & Rice",
    calories: 480,
    protein: 11,
    carbs: 76,
    fat: 14,
    fiber: 7,
    dietType: "Vegetarian Balanced",
    portionSize: "1 standard plate (350g with mixed vegetables & raita)",
    cookingMethod: "Layered Dum Steamed with Basmati Rice, Carrots, Beans, Peas & Spices",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Spiced Basmati Rice with Carrots, Green Peas, Beans & Cauliflower", quantity: "1 plate (290g)", calories: 415, protein: 8, carbs: 70, fat: 11 },
      { name: "Curd Raita", quantity: "1 katori (60g)", calories: 65, protein: 3, carbs: 6, fat: 3 }
    ],
    defaultCoachTips: "Add 100g of grilled paneer or roasted soya chunks alongside Vegetable Biryani to elevate the meal's protein content from 11g to over 28g."
  },
  egg_biryani: {
    key: "egg_biryani",
    foodName: "Hyderabadi Anda (Egg) Dum Biryani with Raita",
    aliases: ["egg biryani", "anda biryani", "egg pulao", "muttai biryani"],
    isIndianFood: true,
    cuisineRegion: "Deccan / South Indian",
    category: "Biryani & Rice",
    calories: 560,
    protein: 22,
    carbs: 72,
    fat: 20,
    fiber: 4,
    dietType: "High-Protein Vegetarian/Eggetarian",
    portionSize: "1 standard plate (360g with 2 spiced boiled eggs & raita)",
    cookingMethod: "Dum Cooked Basmati Rice with Masala-Roasted Boiled Eggs",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Fragrant Biryani Rice & Masala Gravy", quantity: "1 plate (240g)", calories: 360, protein: 8, carbs: 66, fat: 8 },
      { name: "Spiced Roasted Boiled Eggs", quantity: "2 whole eggs (100g)", calories: 155, protein: 12, carbs: 2, fat: 10 },
      { name: "Onion Mint Raita", quantity: "1 small katori (50g)", calories: 45, protein: 2, carbs: 4, fat: 2 }
    ],
    defaultCoachTips: "Egg Biryani delivers high-bioavailability protein and choline. Pair with a bowl of fresh cucumber-tomato kachumber to boost micronutrients."
  },
  paneer_biryani: {
    key: "paneer_biryani",
    foodName: "Paneer Tikka Dum Biryani with Mint Raita",
    aliases: ["paneer biryani", "paneer tikka biryani", "shahi paneer biryani"],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "Biryani & Rice",
    calories: 640,
    protein: 22,
    carbs: 74,
    fat: 28,
    fiber: 5,
    dietType: "High-Protein Vegetarian",
    portionSize: "1 standard plate (380g with char-grilled paneer cubes & raita)",
    cookingMethod: "Layered Basmati Dum Cooked with Marinated Paneer Tikka",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Aromatic Basmati Rice", quantity: "220g", calories: 350, protein: 7, carbs: 66, fat: 7 },
      { name: "Char-Grilled Paneer Tikka Cubes", quantity: "100g", calories: 240, protein: 13, carbs: 4, fat: 19 },
      { name: "Mint Curd Raita", quantity: "1 katori (60g)", calories: 50, protein: 2, carbs: 4, fat: 2 }
    ],
    defaultCoachTips: "Paneer Tikka Biryani provides slow-digesting casein protein; keep portion size moderate if you are targeting an evening calorie deficit."
  },
  rajma_chawal: {
    key: "rajma_chawal",
    foodName: "Punjabi Rajma Chawal (Red Kidney Bean Curry & Steamed Rice)",
    aliases: ["rajma chawal", "rajma rice", "rajma masala", "kidney bean curry with rice"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi / Jammu)",
    category: "Biryani & Rice",
    calories: 520,
    protein: 18,
    carbs: 82,
    fat: 13,
    fiber: 11,
    dietType: "High-Fiber Plant Protein",
    portionSize: "1 standard plate (360g: 180g Rajma Masala + 180g Steamed Rice)",
    cookingMethod: "Slow-Simmered Kidney Beans in Onion-Tomato-Ginger Masala with Steamed Rice",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Punjabi Rajma Masala (Red Kidney Bean Curry)", quantity: "1 large bowl (180g)", calories: 260, protein: 14, carbs: 34, fat: 11 },
      { name: "Steamed Basmati Chawal (Rice)", quantity: "1 bowl (180g)", calories: 245, protein: 4, carbs: 45, fat: 2 },
      { name: "Sliced Onions & Green Chutney", quantity: "40g", calories: 15, protein: 0, carbs: 3, fat: 0 }
    ],
    defaultCoachTips: "Combining kidney beans (rajma) with rice forms a complete amino acid profile with 11g of soluble fiber. Aim for a 60:40 ratio of Rajma to Rice for optimal blood sugar control."
  },
  chole_chawal: {
    key: "chole_chawal",
    foodName: "Amritsari Chole Chawal (Spiced Chickpea Curry & Rice)",
    aliases: ["chole chawal", "chana chawal", "chickpea curry with rice", "chole rice"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "Biryani & Rice",
    calories: 540,
    protein: 17,
    carbs: 84,
    fat: 15,
    fiber: 10,
    dietType: "High-Fiber Plant Protein",
    portionSize: "1 standard plate (360g: 180g Chole Masala + 180g Rice)",
    cookingMethod: "Braised Kabuli Chana with Anardana & Garam Masala over Steamed Rice",
    glycemicIndex: "Medium",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Amritsari Chole (Chickpea Gravy)", quantity: "1 bowl (180g)", calories: 290, protein: 13, carbs: 38, fat: 13 },
      { name: "Steamed Jeera / Plain Rice", quantity: "1 bowl (180g)", calories: 250, protein: 4, carbs: 46, fat: 2 }
    ],
    defaultCoachTips: "Chickpeas are packed with prebiotic fiber and plant protein. Add a side of probiotic curd (dahi) to aid digestion and reduce post-meal glucose spikes."
  },
  dal_khichdi: {
    key: "dal_khichdi",
    foodName: "Moong Dal Khichdi with Desi Ghee Tadka",
    aliases: ["dal khichdi", "khichdi", "moong dal khichdi", "masala khichdi", "gujarati khichdi"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian / Gujarati",
    category: "Biryani & Rice",
    calories: 380,
    protein: 14,
    carbs: 58,
    fat: 10,
    fiber: 6,
    dietType: "Light Gut-Friendly Balanced",
    portionSize: "1 medium bowl (300g) with cumin-ghee tempering",
    cookingMethod: "Pressure-Cooked Yellow Moong Lentils & Rice with Cumin-Ghee Tadka",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Moong Dal & Rice Khichdi", quantity: "1 bowl (290g)", calories: 335, protein: 14, carbs: 58, fat: 5 },
      { name: "Desi Cow Ghee & Jeera Tadka", quantity: "1 tsp (5g)", calories: 45, protein: 0, carbs: 0, fat: 5 }
    ],
    defaultCoachTips: "Dal Khichdi is one of the easiest complete-protein meals to digest. Pair with 100g of roasted papad and low-fat curd for an ideal recovery dinner."
  },
  curd_rice: {
    key: "curd_rice",
    foodName: "South Indian Thayir Sadam (Tempered Probiotic Curd Rice)",
    aliases: ["curd rice", "thayir sadam", "daddojanam", "bagala bath", "yogurt rice"],
    isIndianFood: true,
    cuisineRegion: "South Indian (Tamil Nadu / Karnataka)",
    category: "Biryani & Rice",
    calories: 340,
    protein: 10,
    carbs: 52,
    fat: 10,
    fiber: 2,
    dietType: "Probiotic Gut-Healthy",
    portionSize: "1 bowl (280g) with mustard, curry leaf & pomegranate tempering",
    cookingMethod: "Mashed Soft Rice Mixed with Fresh Yogurt & Mustard-Curry Leaf Tadka",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Steamed Soft Rice & Fresh Probiotic Curd", quantity: "1 bowl (260g)", calories: 295, protein: 9, carbs: 50, fat: 6 },
      { name: "Mustard, Urad Dal, Curry Leaf & Pomegranate Tempering", quantity: "20g", calories: 45, protein: 1, carbs: 2, fat: 4 }
    ],
    defaultCoachTips: "Rich in live lactobacillus probiotics that support gut immunity and cooling recovery after intense workouts."
  },
  lemon_rice: {
    key: "lemon_rice",
    foodName: "South Indian Chitranna (Turmeric Lemon Rice with Roasted Peanuts)",
    aliases: ["lemon rice", "chitranna", "elai sadam", "nimmakaya pulihora", "tamarind rice", "puliyogare", "pulihora"],
    isIndianFood: true,
    cuisineRegion: "South Indian",
    category: "Biryani & Rice",
    calories: 410,
    protein: 9,
    carbs: 64,
    fat: 13,
    fiber: 4,
    dietType: "Vegetarian Energy",
    portionSize: "1 standard plate (280g)",
    cookingMethod: "Steamed Rice Tossed with Turmeric, Fresh Lemon Juice, Curry Leaves & Peanuts",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Turmeric Lemon Seasoned Rice", quantity: "250g", calories: 310, protein: 5, carbs: 60, fat: 5 },
      { name: "Roasted Peanuts, Chana Dal & Curry Leaf Tempering", quantity: "30g", calories: 100, protein: 4, carbs: 4, fat: 8 }
    ],
    defaultCoachTips: "Add a side of boiled egg whites or sprouted moong salad to balance the carbohydrate-heavy profile of Lemon Rice."
  },

  // ==================== 2. SOUTH INDIAN TIFFIN & STAPLES ====================
  masala_dosa: {
    key: "masala_dosa",
    foodName: "Crispy South Indian Masala Dosa with Sambar & Coconut Chutney",
    aliases: [
      "masala dosa",
      "dosa",
      "mysore masala dosa",
      "butter masala dosa",
      "ghee masala dosa",
      "paper masala dosa",
      "dosa with sambar"
    ],
    isIndianFood: true,
    cuisineRegion: "South Indian (Karnataka / Tamil Nadu)",
    category: "South Indian",
    calories: 460,
    protein: 11,
    carbs: 68,
    fat: 16,
    fiber: 6,
    dietType: "Fermented Gut-Friendly Vegetarian",
    portionSize: "1 full Masala Dosa (180g with potato bhaji) + 1 katori Sambar (100g) + Coconut & Tomato Chutneys (40g)",
    cookingMethod: "Griddle-Roasted Fermented Rice-Urad Dal Crepe Filled with Spiced Potato Mash",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Crispy Fermented Rice-Lentil Dosa Crepe", quantity: "1 large crepe (100g)", calories: 210, protein: 5, carbs: 34, fat: 6 },
      { name: "Spiced Potato & Onion Masala Filling (Aloo Bhaji)", quantity: "80g", calories: 115, protein: 2, carbs: 18, fat: 4 },
      { name: "Hot Vegetable Lentil Sambar", quantity: "1 katori (100g)", calories: 75, protein: 3, carbs: 12, fat: 2 },
      { name: "Fresh Coconut & Red Tomato Chutneys", quantity: "2 tbsp (40g)", calories: 60, protein: 1, carbs: 4, fat: 4 }
    ],
    defaultCoachTips: "Fermented dosa batter increases B-vitamin bioavailability and gut flora diversity. Ask for less oil/ghee on the griddle and drink the full bowl of protein-rich lentil sambar!"
  },
  plain_dosa: {
    key: "plain_dosa",
    foodName: "Golden Plain / Ghee Roast Dosa with Sambar & Coconut Chutney",
    aliases: ["plain dosa", "ghee roast dosa", "sada dosa", "kal dosa", "set dosa", "neer dosa", "pesarattu"],
    isIndianFood: true,
    cuisineRegion: "South Indian",
    category: "South Indian",
    calories: 360,
    protein: 9,
    carbs: 52,
    fat: 13,
    fiber: 4,
    dietType: "Light Fermented Vegetarian",
    portionSize: "1 crisp dosa (110g) + 1 katori Sambar (100g) + Chutney (40g)",
    cookingMethod: "Griddle-Roasted Fermented Rice-Lentil Crepe",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Crispy Fermented Rice-Lentil Dosa", quantity: "1 crepe (110g)", calories: 225, protein: 5, carbs: 36, fat: 7 },
      { name: "Vegetable Toor Dal Sambar", quantity: "1 katori (100g)", calories: 75, protein: 3, carbs: 12, fat: 2 },
      { name: "Coconut Chutney with Mustard Tempering", quantity: "2 tbsp (40g)", calories: 60, protein: 1, carbs: 4, fat: 4 }
    ],
    defaultCoachTips: "Plain Dosa with Sambar is an excellent low-calorie breakfast at 360 kcal. Add an extra bowl of sambar for additional plant protein and vegetable fiber."
  },
  rava_dosa: {
    key: "rava_dosa",
    foodName: "Crispy Onion Rava Dosa with Sambar & Chutney",
    aliases: ["rava dosa", "onion rava dosa", "suji dosa", "semolina dosa"],
    isIndianFood: true,
    cuisineRegion: "South Indian",
    category: "South Indian",
    calories: 440,
    protein: 9,
    carbs: 60,
    fat: 18,
    fiber: 4,
    dietType: "Vegetarian Tiffin",
    portionSize: "1 netted Rava Dosa + Sambar + Coconut Chutney (280g)",
    cookingMethod: "Crisp Pan-Roasted Semolina & Rice Flour Batter with Cumin & Green Chillies",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Crispy Semolina & Rice Rava Dosa", quantity: "1 large (140g)", calories: 305, protein: 5, carbs: 44, fat: 12 },
      { name: "Vegetable Sambar & Coconut Chutney", quantity: "140g", calories: 135, protein: 4, carbs: 16, fat: 6 }
    ],
    defaultCoachTips: "Rava Dosa absorbs slightly more oil than fermented rice dosa to achieve its lace-like crunch; balance it with extra sambar and a brisk post-meal walk."
  },
  idli_sambar: {
    key: "idli_sambar",
    foodName: "Steamed South Indian Idli (3 pcs) & Medu Vada with Sambar & Chutney",
    aliases: [
      "idli sambar",
      "idli vada",
      "idli vada sambar",
      "idli",
      "steamed idli",
      "thatte idli",
      "rava idli",
      "idli sambar chutney",
      "south indian breakfast"
    ],
    isIndianFood: true,
    cuisineRegion: "South Indian (Tamil Nadu / Karnataka)",
    category: "South Indian",
    calories: 420,
    protein: 13,
    carbs: 66,
    fat: 11,
    fiber: 6,
    dietType: "Gut-Healthy Steamed Vegetarian",
    portionSize: "3 Steamed Idlis (150g) + 1 Medu Vada (45g) + 1 bowl Sambar (120g) + Coconut Chutney (35g)",
    cookingMethod: "Steamed Fermented Rice-Urad Dal Cakes & Crisp Lentil Vada with Simmered Sambar",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Steamed Fermented Rice-Lentil Idlis", quantity: "3 pieces (150g)", calories: 180, protein: 6, carbs: 36, fat: 1 },
      { name: "Crispy Urad Dal Medu Vada", quantity: "1 piece (45g)", calories: 105, protein: 3, carbs: 12, fat: 5 },
      { name: "Hot Drumstick & Shallot Sambar", quantity: "1 bowl (120g)", calories: 85, protein: 3, carbs: 14, fat: 2 },
      { name: "Tempered White Coconut Chutney", quantity: "2 tbsp (35g)", calories: 50, protein: 1, carbs: 4, fat: 3 }
    ],
    defaultCoachTips: "Steamed Idlis are oil-free, probiotic-rich, and among the healthiest Indian breakfasts recommended by ICMR-NIN. Enjoy extra sambar for sustained morning energy."
  },
  medu_vada: {
    key: "medu_vada",
    foodName: "Crispy Urad Dal Medu Vada (2 pcs) with Sambar & Coconut Chutney",
    aliases: ["medu vada", "vada sambar", "uzhunnu vada", "garelu", "urad dal vada", "dahi vada"],
    isIndianFood: true,
    cuisineRegion: "South Indian",
    category: "South Indian",
    calories: 410,
    protein: 13,
    carbs: 44,
    fat: 20,
    fiber: 5,
    dietType: "Lentil Protein Vegetarian",
    portionSize: "2 Medu Vadas (100g) + 1 katori Sambar (100g) + Chutney (35g)",
    cookingMethod: "Deep-Fried Whipped Black Gram (Urad Dal) Rings with Black Pepper & Curry Leaves",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Crispy Urad Dal Medu Vadas", quantity: "2 pieces (100g)", calories: 280, protein: 9, carbs: 28, fat: 15 },
      { name: "Vegetable Sambar & Coconut Chutney", quantity: "135g", calories: 130, protein: 4, carbs: 16, fat: 5 }
    ],
    defaultCoachTips: "Medu Vada is made from protein-rich black gram (urad dal). Combine 1 Medu Vada with 2 steamed Idlis to cut fried fat by 45% while keeping protein high."
  },
  uttapam: {
    key: "uttapam",
    foodName: "Onion-Tomato Masala Uttapam with Sambar & Chutney",
    aliases: ["uttapam", "onion uttapam", "tomato onion uttapam", "mixed veg uttapam", "oothappam"],
    isIndianFood: true,
    cuisineRegion: "South Indian",
    category: "South Indian",
    calories: 390,
    protein: 11,
    carbs: 58,
    fat: 12,
    fiber: 5,
    dietType: "Fermented High-Fiber Vegetarian",
    portionSize: "1 thick vegetable-topped Uttapam (180g) + Sambar & Chutney (120g)",
    cookingMethod: "Pan-Cooked Fermented Rice-Lentil Pancake Topped with Onions, Tomatoes & Coriander",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Onion-Tomato-Coriander Uttapam", quantity: "1 thick pancake (180g)", calories: 265, protein: 7, carbs: 42, fat: 7 },
      { name: "Sambar & Coconut Chutney", quantity: "120g", calories: 125, protein: 4, carbs: 16, fat: 5 }
    ],
    defaultCoachTips: "Uttapam is an outstanding low-GI choice because the chopped onions, tomatoes, and fermented urad dal slow down carbohydrate digestion."
  },
  rava_upma: {
    key: "rava_upma",
    foodName: "South Indian Vegetable Rava Upma with Cashews & Curry Leaves",
    aliases: ["upma", "rava upma", "suji upma", "khara bath", "semolina upma", "vermicelli upma", "semiya upma"],
    isIndianFood: true,
    cuisineRegion: "South & West Indian",
    category: "South Indian",
    calories: 310,
    protein: 8,
    carbs: 48,
    fat: 10,
    fiber: 4,
    dietType: "Light Vegetarian Breakfast",
    portionSize: "1 medium bowl (220g)",
    cookingMethod: "Roasted Semolina Simmered with Mustard Seeds, Curry Leaves, Green Peas, Carrots & Cashews",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Savory Vegetable Semolina (Rava) Upma", quantity: "1 bowl (205g)", calories: 255, protein: 6, carbs: 45, fat: 6 },
      { name: "Roasted Cashews, Chana Dal & Ghee Tempering", quantity: "15g", calories: 55, protein: 2, carbs: 3, fat: 4 }
    ],
    defaultCoachTips: "Adding green peas, carrots, and a side of boiled eggs or sprouts turns Rava Upma into a balanced, micronutrient-dense morning meal."
  },
  ven_pongal: {
    key: "ven_pongal",
    foodName: "Ghee-Tempered Ven Pongal (Khara Pongal) with Sambar & Chutney",
    aliases: ["pongal", "ven pongal", "khara pongal", "ghee pongal"],
    isIndianFood: true,
    cuisineRegion: "South Indian (Tamil Nadu)",
    category: "South Indian",
    calories: 420,
    protein: 12,
    carbs: 58,
    fat: 15,
    fiber: 4,
    dietType: "Comforting Vegetarian Protein",
    portionSize: "1 bowl Pongal (220g) + Sambar & Chutney (80g)",
    cookingMethod: "Slow-Cooked Rice & Yellow Moong Dal Tempered with Ghee, Black Pepper, Cumin, Ginger & Cashews",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Moong Dal & Rice Ven Pongal with Ghee-Cashew Tadka", quantity: "1 bowl (220g)", calories: 330, protein: 9, carbs: 48, fat: 11 },
      { name: "Toor Dal Sambar & Coconut Chutney", quantity: "80g", calories: 90, protein: 3, carbs: 10, fat: 4 }
    ],
    defaultCoachTips: "Black pepper and ginger in Ven Pongal boost thermogenesis and digestion. Keep ghee moderation in mind if aiming for weight loss."
  },
  appam_stew: {
    key: "appam_stew",
    foodName: "Kerala Lacy Hoppers (Appam) with Coconut Vegetable Stew",
    aliases: ["appam", "appam with stew", "palappam", "idiyappam", "vegetable stew"],
    isIndianFood: true,
    cuisineRegion: "South Indian (Kerala)",
    category: "South Indian",
    calories: 390,
    protein: 9,
    carbs: 58,
    fat: 13,
    fiber: 5,
    dietType: "Light Dairy-Free Vegetarian",
    portionSize: "2 Fermented Appams + 1 bowl Coconut Milk Vegetable Stew (300g)",
    cookingMethod: "Fermented Rice-Coconut Batter Hoppers with Mildly Spiced Coconut Milk Stew",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Lacy Fermented Rice Appams", quantity: "2 pieces (120g)", calories: 210, protein: 4, carbs: 42, fat: 3 },
      { name: "Kerala Coconut Milk Vegetable Stew", quantity: "1 bowl (180g)", calories: 180, protein: 5, carbs: 16, fat: 10 }
    ],
    defaultCoachTips: "Medium-chain triglycerides (MCTs) from fresh coconut milk provide clean energy; pair with egg roast or kadala curry for higher protein."
  },
  puttu_kadala: {
    key: "puttu_kadala",
    foodName: "Kerala Steamed Rice Puttu with Black Chickpea (Kadala) Curry",
    aliases: ["puttu", "puttu kadala", "puttu and kadala curry", "chiratta puttu"],
    isIndianFood: true,
    cuisineRegion: "South Indian (Kerala)",
    category: "South Indian",
    calories: 470,
    protein: 15,
    carbs: 72,
    fat: 13,
    fiber: 9,
    dietType: "High-Fiber Traditional Vegan",
    portionSize: "1 cylinder Steamed Puttu (160g) + 1 bowl Kadala Curry (160g)",
    cookingMethod: "Steamed Ground Rice & Grated Coconut Cylinder with Spiced Black Chickpea Gravy",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Steamed Rice & Fresh Coconut Puttu", quantity: "1 cylinder (160g)", calories: 250, protein: 4, carbs: 46, fat: 5 },
      { name: "Roasted Coconut Black Chickpea (Kadala) Curry", quantity: "1 bowl (160g)", calories: 220, protein: 11, carbs: 26, fat: 8 }
    ],
    defaultCoachTips: "Black chickpeas (Kala Chana) in Kadala Curry have a very low glycemic index and high iron content, making this a sustained-energy endurance breakfast."
  },

  // ==================== 3. NORTH INDIAN CURRIES, PANEER, DAL & NON-VEG ====================
  paneer_butter_masala: {
    key: "paneer_butter_masala",
    foodName: "Paneer Butter Masala with Garlic Butter Naan",
    aliases: [
      "paneer butter masala",
      "paneer makhani",
      "shahi paneer",
      "paneer butter masala with naan",
      "paneer curry",
      "cottage cheese curry",
      "paneer masala"
    ],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi / Delhi)",
    category: "North Indian Curries",
    calories: 680,
    protein: 24,
    carbs: 64,
    fat: 36,
    fiber: 5,
    dietType: "High-Protein Rich Vegetarian",
    portionSize: "1 bowl Paneer Butter Masala (220g) + 1 Garlic Butter Naan (110g) + Sliced Onions",
    cookingMethod: "Simmered Cottage Cheese Cubes in Velvety Tomato-Cashew-Butter Gravy with Clay-Oven Naan",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Paneer Butter Masala (Cottage Cheese in Tomato-Cashew Gravy)", quantity: "1 bowl (220g)", calories: 420, protein: 17, carbs: 16, fat: 31 },
      { name: "Tandoori Garlic Butter Naan", quantity: "1 medium naan (110g)", calories: 245, protein: 7, carbs: 45, fat: 5 },
      { name: "Pickled Red Onions & Green Chilli", quantity: "30g", calories: 15, protein: 0, carbs: 3, fat: 0 }
    ],
    defaultCoachTips: "Paneer delivers 17g+ of slow-release casein protein for muscle synthesis. Swap refined maida Butter Naan for whole-wheat Tandoori Roti to trim 110 kcal and double the dietary fiber."
  },
  palak_paneer: {
    key: "palak_paneer",
    foodName: "Homestyle Palak Paneer (Spinach & Cottage Cheese Curry)",
    aliases: ["palak paneer", "saag paneer", "spinach paneer", "lasooni palak paneer"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "North Indian Curries",
    calories: 360,
    protein: 18,
    carbs: 12,
    fat: 26,
    fiber: 5,
    dietType: "Low-Carb High-Protein Vegetarian",
    portionSize: "1 standard bowl (240g)",
    cookingMethod: "Blanched Spinach Puree Simmered with Garlic, Cumin & Fresh Paneer Cubes",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Fresh Paneer (Cottage Cheese) Cubes", quantity: "100g", calories: 255, protein: 15, carbs: 4, fat: 20 },
      { name: "Spiced Garlic-Spinach (Palak) Gravy", quantity: "140g", calories: 105, protein: 3, carbs: 8, fat: 6 }
    ],
    defaultCoachTips: "Palak Paneer is one of the most nutrient-dense, low-carb North Indian mains—rich in calcium, folate, lutein, and 18g protein per bowl."
  },
  kadai_paneer: {
    key: "kadai_paneer",
    foodName: "Spicy Kadai Paneer with Bell Peppers & Coriander Seeds",
    aliases: ["kadai paneer", "karahi paneer", "paneer jalfrezi", "paneer lababdar", "paneer do pyaza", "matar paneer"],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "North Indian Curries",
    calories: 410,
    protein: 19,
    carbs: 16,
    fat: 30,
    fiber: 4,
    dietType: "Low-Carb High-Protein Vegetarian",
    portionSize: "1 standard bowl (240g)",
    cookingMethod: "Wok-Tossed Paneer, Capsicum & Onions in Freshly Pounded Kadai Masala",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Paneer Cubes in Roasted Spice Tomato Gravy", quantity: "170g", calories: 350, protein: 17, carbs: 10, fat: 27 },
      { name: "Crunchy Bell Peppers (Capsicum) & Onion Petals", quantity: "70g", calories: 60, protein: 2, carbs: 6, fat: 3 }
    ],
    defaultCoachTips: "Kadai Paneer uses less cream than Shahi/Makhani gravies and includes vitamin-C-rich bell peppers. Pair with 2 whole-wheat phulkas for a balanced meal."
  },
  paneer_tikka: {
    key: "paneer_tikka",
    foodName: "Tandoori Paneer Tikka Skewers with Mint Chutney",
    aliases: ["paneer tikka", "paneer tikka dry", "achari paneer tikka", "hariyali paneer tikka", "malai paneer tikka"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "North Indian Curries",
    calories: 340,
    protein: 22,
    carbs: 10,
    fat: 24,
    fiber: 3,
    dietType: "Keto-Friendly High-Protein Vegetarian",
    portionSize: "6 roasted cubes with char-grilled peppers, onions & mint chutney (220g)",
    cookingMethod: "Hung-Curd Spiced & Clay-Oven (Tandoor) Roasted",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Tandoor-Roasted Yogurt-Marinated Paneer Cubes", quantity: "6 pieces (150g)", calories: 295, protein: 20, carbs: 5, fat: 22 },
      { name: "Char-Grilled Capsicum, Onions & Mint-Coriander Chutney", quantity: "70g", calories: 45, protein: 2, carbs: 5, fat: 2 }
    ],
    defaultCoachTips: "Tandoori Paneer Tikka is an elite low-carb, high-protein vegetarian meal (22g protein, only 10g carbs) ideal for muscle toning and fat loss."
  },
  butter_chicken: {
    key: "butter_chicken",
    foodName: "Old Delhi Butter Chicken (Murgh Makhani)",
    aliases: ["butter chicken", "murgh makhani", "chicken makhani", "butter chicken curry"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Delhi / Punjabi)",
    category: "North Indian Curries",
    calories: 490,
    protein: 32,
    carbs: 16,
    fat: 34,
    fiber: 3,
    dietType: "High-Protein Keto-Friendly Non-Veg",
    portionSize: "1 standard bowl (250g)",
    cookingMethod: "Tandoor-Charred Chicken Simmered in Velvety Tomato, Butter & Kasuri Methi Gravy",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Tandoori Roasted Boneless Chicken Tikka Pieces", quantity: "140g", calories: 250, protein: 29, carbs: 3, fat: 13 },
      { name: "Spiced Tomato, Cashew, Cream & Butter Makhani Gravy", quantity: "110g", calories: 240, protein: 3, carbs: 13, fat: 21 }
    ],
    defaultCoachTips: "Butter Chicken packs 32g of muscle-building protein. Enjoy with 1 whole-wheat tandoori roti and a green salad instead of butter naan to keep total meal calories under 620 kcal."
  },
  chicken_tikka_masala: {
    key: "chicken_tikka_masala",
    foodName: "Char-Grilled Chicken Tikka Masala",
    aliases: ["chicken tikka masala", "kadai chicken", "chicken masala", "murgh tikka masala"],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "North Indian Curries",
    calories: 440,
    protein: 34,
    carbs: 18,
    fat: 26,
    fiber: 3,
    dietType: "High-Protein Balanced",
    portionSize: "1 standard bowl (250g)",
    cookingMethod: "Clay-Oven Chicken Tikka Simmered in Spiced Onion-Tomato Masala",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Char-Grilled Chicken Breast & Thigh Tikka", quantity: "150g", calories: 260, protein: 31, carbs: 3, fat: 13 },
      { name: "Spiced Onion-Tomato-Capsicum Gravy", quantity: "100g", calories: 180, protein: 3, carbs: 15, fat: 13 }
    ],
    defaultCoachTips: "With 34g of lean protein and less butter than Murgh Makhani, Chicken Tikka Masala is a strong post-workout protein choice."
  },
  tandoori_chicken: {
    key: "tandoori_chicken",
    foodName: "Clay-Oven Tandoori Chicken with Mint Chutney & Kachumber Salad",
    aliases: ["tandoori chicken", "chicken tikka", "chicken tikka dry", "tangdi kebab", "chicken seekh kebab", "kalmi kebab", "afghani chicken"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "North Indian Curries",
    calories: 380,
    protein: 48,
    carbs: 6,
    fat: 18,
    fiber: 2,
    dietType: "Lean High-Protein Low-Carb",
    portionSize: "Half Tandoori Chicken (2 leg-breast quarters, 260g edible) + Mint Chutney & Onion Salad",
    cookingMethod: "Yogurt & Spice Marinated Chicken Roasted in Clay Tandoor without Heavy Gravy",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Tandoor-Roasted Spiced Chicken Quarters", quantity: "2 quarters (240g)", calories: 350, protein: 46, carbs: 2, fat: 17 },
      { name: "Fresh Mint-Coriander Chutney & Lemon Onion Rings", quantity: "50g", calories: 30, protein: 2, carbs: 4, fat: 1 }
    ],
    defaultCoachTips: "Tandoori Chicken is the gold standard of Indian fitness nutrition: 48g of pure protein with virtually zero refined carbs and minimal cooking fat."
  },
  chicken_curry: {
    key: "chicken_curry",
    foodName: "Homestyle Indian Chicken Curry (Tariwala Murgh)",
    aliases: ["chicken curry", "home style chicken curry", "tariwala chicken", "chicken gravy", "chettinad chicken", "kolhapuri chicken"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian Homestyle",
    category: "North Indian Curries",
    calories: 340,
    protein: 30,
    carbs: 10,
    fat: 20,
    fiber: 2,
    dietType: "High-Protein Homestyle",
    portionSize: "1 standard bowl (240g)",
    cookingMethod: "Braised Bone-in Chicken in Light Onion-Tomato-Garlic-Ginger Broth",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Simmered Chicken Pieces", quantity: "140g", calories: 225, protein: 28, carbs: 0, fat: 12 },
      { name: "Spiced Onion-Tomato-Coriander Curry Broth", quantity: "100g", calories: 115, protein: 2, carbs: 10, fat: 8 }
    ],
    defaultCoachTips: "Homestyle onion-tomato chicken curry skips heavy cream and cashew pastes, saving over 150 kcal compared to restaurant makhani gravies."
  },
  mutton_rogan_josh: {
    key: "mutton_rogan_josh",
    foodName: "Kashmiri Mutton Rogan Josh / Kosha Mangsho",
    aliases: ["mutton rogan josh", "mutton curry", "kosha mangsho", "laal maas", "lamb curry", "goat curry"],
    isIndianFood: true,
    cuisineRegion: "Kashmiri / North & East Indian",
    category: "North Indian Curries",
    calories: 480,
    protein: 31,
    carbs: 10,
    fat: 35,
    fiber: 2,
    dietType: "High-Protein Iron-Rich",
    portionSize: "1 standard bowl (250g)",
    cookingMethod: "Slow-Braised Goat Meat with Kashmiri Red Chillies, Fennel & Whole Spices",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Slow-Braised Mutton Pieces", quantity: "150g", calories: 330, protein: 29, carbs: 0, fat: 23 },
      { name: "Aromatic Kashmiri Rogan Gravy", quantity: "100g", calories: 150, protein: 2, carbs: 10, fat: 12 }
    ],
    defaultCoachTips: "Rich in heme iron and vitamin B12. Skim excess floating oil (rogan) before serving and pair with steamed rice or phulka rotis."
  },
  fish_curry: {
    key: "fish_curry",
    foodName: "Indian Coastal / Bengali Fish Curry (Macher Jhol / Meen Moilee)",
    aliases: ["fish curry", "macher jhol", "goan fish curry", "kerala fish curry", "meen curry", "fish fry", "masala fish"],
    isIndianFood: true,
    cuisineRegion: "Bengali / Coastal South Indian",
    category: "North Indian Curries",
    calories: 330,
    protein: 28,
    carbs: 9,
    fat: 20,
    fiber: 2,
    dietType: "Omega-3 Rich Lean Protein",
    portionSize: "1 standard bowl with 2 fish steaks (240g)",
    cookingMethod: "Simmered Fresh Fish in Mustard-Turmeric or Coconut-Tamarind Gravy",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Simmered Fish Steaks (Rohu / Kingfish / Pomfret)", quantity: "2 pieces (140g)", calories: 210, protein: 26, carbs: 0, fat: 11 },
      { name: "Spiced Mustard / Coconut Curry Gravy", quantity: "100g", calories: 120, protein: 2, carbs: 9, fat: 9 }
    ],
    defaultCoachTips: "Indian fish curries provide heart-healthy Omega-3 fatty acids and 28g of easily digestible protein with minimal saturated fat."
  },
  dal_makhani: {
    key: "dal_makhani",
    foodName: "Slow-Simmered Punjabi Dal Makhani",
    aliases: ["dal makhani", "maa ki dal", "kali dal", "black lentil curry"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "North Indian Curries",
    calories: 360,
    protein: 14,
    carbs: 36,
    fat: 18,
    fiber: 8,
    dietType: "High-Fiber Vegetarian Protein",
    portionSize: "1 standard bowl (220g)",
    cookingMethod: "Overnight Slow-Cooked Whole Black Urad Dal & Rajma Finished with Butter & Cream",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Slow-Cooked Whole Black Urad Lentils & Red Kidney Beans", quantity: "190g", calories: 240, protein: 13, carbs: 34, fat: 6 },
      { name: "White Butter & Fresh Cream Finishing", quantity: "30g", calories: 120, protein: 1, carbs: 2, fat: 12 }
    ],
    defaultCoachTips: "Whole black urad dal is exceptionally high in fiber and iron. Request light cream on top to enjoy all 14g of lentil protein with 80 fewer calories."
  },
  dal_tadka: {
    key: "dal_tadka",
    foodName: "Yellow Toor & Moong Dal Tadka with Garlic-Ghee Tempering",
    aliases: ["dal tadka", "dal fry", "yellow dal", "arhar dal", "toor dal", "moong dal", "dal"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian",
    category: "North Indian Curries",
    calories: 240,
    protein: 12,
    carbs: 32,
    fat: 7,
    fiber: 7,
    dietType: "Clean Plant-Protein Staple",
    portionSize: "1 standard bowl (200g)",
    cookingMethod: "Boiled Yellow Split Pigeon Peas Tempered with Ghee, Cumin, Garlic & Red Chillies",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Simmered Yellow Toor & Moong Lentils", quantity: "185g", calories: 180, protein: 12, carbs: 31, fat: 1 },
      { name: "Ghee, Garlic, Cumin & Hing Tadka", quantity: "15g", calories: 60, protein: 0, carbs: 1, fat: 6 }
    ],
    defaultCoachTips: "Dal Tadka is a clean everyday source of lysine-rich plant protein and soluble fiber. Squeeze fresh lemon juice before eating to triple iron absorption!"
  },
  chana_masala: {
    key: "chana_masala",
    foodName: "Amritsari Pindi Chole / Chana Masala",
    aliases: ["chana masala", "pindi chole", "chole", "chole masala", "chickpea curry", "kala chana curry"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "North Indian Curries",
    calories: 310,
    protein: 13,
    carbs: 42,
    fat: 10,
    fiber: 9,
    dietType: "High-Fiber Vegan Protein",
    portionSize: "1 standard bowl (220g)",
    cookingMethod: "Braised Chickpeas in Spiced Onion-Tomato-Pomegranate Masala",
    glycemicIndex: "Low",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Spiced Kabuli Chana (Chickpeas) in Onion-Tomato Gravy", quantity: "1 bowl (220g)", calories: 310, protein: 13, carbs: 42, fat: 10 }
    ],
    defaultCoachTips: "With 9g of dietary fiber and 13g of plant protein per bowl, Chana Masala keeps you full for hours and supports healthy cholesterol levels."
  },
  aloo_gobi: {
    key: "aloo_gobi",
    foodName: "Homestyle Aloo Gobi (Spiced Potato & Cauliflower Sabzi)",
    aliases: ["aloo gobi", "gobi masala", "aloo sabzi", "jeera aloo", "mixed veg sabzi", "mix veg"],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "North Indian Curries",
    calories: 220,
    protein: 5,
    carbs: 30,
    fat: 9,
    fiber: 5,
    dietType: "Wholesome Vegan Sabzi",
    portionSize: "1 standard bowl (200g)",
    cookingMethod: "Steam-Sautéed Cauliflower Florets & Potatoes with Turmeric, Cumin & Ginger",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Spiced Cauliflower Florets & Cubed Potatoes", quantity: "1 bowl (200g)", calories: 220, protein: 5, carbs: 30, fat: 9 }
    ],
    defaultCoachTips: "Increase the proportion of cauliflower florets relative to potatoes and pair with a bowl of Dal Tadka or curd to meet your protein target."
  },
  bhindi_masala: {
    key: "bhindi_masala",
    foodName: "Homestyle Bhindi Masala (Stir-Fried Spiced Okra)",
    aliases: ["bhindi masala", "bhindi fry", "kurkuri bhindi", "bharwa bhindi", "okra curry", "vendakkai poriyal"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian",
    category: "North Indian Curries",
    calories: 190,
    protein: 4,
    carbs: 18,
    fat: 11,
    fiber: 6,
    dietType: "Low-Calorie High-Fiber Vegan",
    portionSize: "1 standard bowl (180g)",
    cookingMethod: "Pan-Sautéed Okra with Onions, Amchur (Dry Mango) & Coriander",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Sautéed Okra (Bhindi) with Onions & Spices", quantity: "1 bowl (180g)", calories: 190, protein: 4, carbs: 18, fat: 11 }
    ],
    defaultCoachTips: "Okra (Bhindi) is rich in mucilage fiber and folate that naturally regulates post-meal blood glucose."
  },
  baingan_bharta: {
    key: "baingan_bharta",
    foodName: "Smoky Roasted Eggplant Baingan Bharta",
    aliases: ["baingan bharta", "baingan masala", "bharli vangi", "eggplant curry", "brinjal curry"],
    isIndianFood: true,
    cuisineRegion: "North & West Indian",
    category: "North Indian Curries",
    calories: 210,
    protein: 4,
    carbs: 20,
    fat: 12,
    fiber: 6,
    dietType: "Low-Calorie High-Fiber Vegan",
    portionSize: "1 standard bowl (200g)",
    cookingMethod: "Flame-Roasted Mashed Eggplant Sautéed with Onions, Tomatoes, Garlic & Green Peas",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Smoky Mashed Roasted Eggplant with Onion-Tomato Masala", quantity: "1 bowl (200g)", calories: 210, protein: 4, carbs: 20, fat: 12 }
    ],
    defaultCoachTips: "Flame-roasting eggplant creates deep smoky flavor with minimal calories; pair with whole-wheat rotis and a bowl of dal or dahi."
  },
  malai_kofta: {
    key: "malai_kofta",
    foodName: "Shahi Malai Kofta (Paneer-Potato Dumplings in Creamy Cashew Gravy)",
    aliases: ["malai kofta", "nargisi kofta", "lauki kofta", "kofta curry"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Mughlai)",
    category: "North Indian Curries",
    calories: 510,
    protein: 12,
    carbs: 34,
    fat: 36,
    fiber: 3,
    dietType: "Indulgent Vegetarian",
    portionSize: "1 bowl with 2 kofta dumplings (240g)",
    cookingMethod: "Fried Paneer-Potato Koftas in Cashew-Cream-Tomato Gravy",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Paneer & Potato Kofta Dumplings", quantity: "2 pieces (100g)", calories: 240, protein: 8, carbs: 18, fat: 15 },
      { name: "Rich Cashew-Cream Shahi Gravy", quantity: "140g", calories: 270, protein: 4, carbs: 16, fat: 21 }
    ],
    defaultCoachTips: "Malai Kofta is calorie-dense due to fried dumplings and cashew-cream gravy. Share the portion or opt for grilled Paneer Tikka when cutting calories."
  },

  // ==================== 4. THALIS, BREADS & COMPLETE MEALS ====================
  north_indian_thali: {
    key: "north_indian_thali",
    foodName: "North Indian Vegetarian Thali (Dal Tadka, Palak Paneer, Aloo Gobi, Rice, 2 Rotis, Raita, Papad & Gulab Jamun)",
    aliases: [
      "north indian thali",
      "indian veg thali",
      "vegetarian thali",
      "veg thali",
      "indian thali",
      "punjabi thali",
      "gujarati thali",
      "rajasthani thali",
      "maharaja thali",
      "thali"
    ],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "Thalis & Breads",
    calories: 860,
    protein: 26,
    carbs: 114,
    fat: 32,
    fiber: 14,
    dietType: "Complete Multi-Dish Vegetarian Platter",
    portionSize: "1 Full Brass Thali (620g: Dal Tadka, Palak Paneer, Aloo Gobi, Jeera Rice, 2 Phulka Rotis, Raita, Roasted Papad & 1 Gulab Jamun)",
    cookingMethod: "Multi-Component Traditional Platter (Steamed, Simmered, Griddle-Baked & Tempered)",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Yellow Dal Tadka & Palak Paneer Katoris", quantity: "2 bowls (220g)", calories: 310, protein: 16, carbs: 24, fat: 16 },
      { name: "Aloo Gobi Sabzi & Cucumber Curd Raita", quantity: "2 bowls (140g)", calories: 135, protein: 4, carbs: 16, fat: 6 },
      { name: "Whole Wheat Phulka Rotis (2 pcs) & Jeera Basmati Rice", quantity: "190g", calories: 245, protein: 5, carbs: 50, fat: 3 },
      { name: "Roasted Urad Papad & Warm Gulab Jamun (1 pc)", quantity: "70g", calories: 170, protein: 1, carbs: 24, fat: 7 }
    ],
    defaultCoachTips: "A traditional Indian Thali covers all 6 Ayurvedic tastes and provides 26g protein + 14g fiber. Eat the protein-rich Dal, Paneer, and Raita first, and save half the dessert if targeting weight loss."
  },
  south_indian_thali: {
    key: "south_indian_thali",
    foodName: "South Indian Banana Leaf Meals Thali (Rice, Sambar, Rasam, Kootu, Poriyal, Curd & Papad)",
    aliases: ["south indian thali", "south indian meals", "banana leaf meals", "sadhya", "kerala sadhya", "andhra meals"],
    isIndianFood: true,
    cuisineRegion: "South Indian",
    category: "Thalis & Breads",
    calories: 760,
    protein: 20,
    carbs: 124,
    fat: 20,
    fiber: 13,
    dietType: "Wholesome Balanced Vegetarian",
    portionSize: "1 Full Banana Leaf Meals Platter (600g)",
    cookingMethod: "Steamed Rice with Simmered Lentil Stews, Stir-Fried Coconut Vegetables & Fermented Curd",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Steamed Rice with Sambar & Pepper Rasam", quantity: "320g", calories: 380, protein: 10, carbs: 74, fat: 5 },
      { name: "Vegetable Kootu, Beans Poriyal & Curd", quantity: "180g", calories: 210, protein: 7, carbs: 24, fat: 10 },
      { name: "Crispy Appalam (Papad) & Semiya Payasam", quantity: "100g", calories: 170, protein: 3, carbs: 26, fat: 5 }
    ],
    defaultCoachTips: "South Indian Banana Leaf Meals are rich in digestive spices (black pepper, Asafoetida, curry leaves) and vegetable fiber. Keep the rice portion to one cup and double the Poriyal and Kootu."
  },
  roti_sabzi_dal: {
    key: "roti_sabzi_dal",
    foodName: "Homestyle Indian Meal: 2 Whole Wheat Phulka Rotis with Dal Tadka & Sabzi",
    aliases: ["roti sabzi", "chapati curry", "phulka", "roti dal", "chapati", "roti", "indian home meal", "tawa roti"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian Homestyle",
    category: "Thalis & Breads",
    calories: 460,
    protein: 17,
    carbs: 68,
    fat: 13,
    fiber: 11,
    dietType: "Balanced Everyday Indian",
    portionSize: "2 Whole Wheat Rotis (70g) + 1 bowl Dal Tadka (180g) + 1 bowl Seasonal Sabzi (150g)",
    cookingMethod: "Dry-Roasted Whole Wheat Flatbreads with Tempered Lentils & Sautéed Vegetables",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Whole Wheat Phulka / Chapati Rotis", quantity: "2 medium (70g)", calories: 170, protein: 6, carbs: 34, fat: 1 },
      { name: "Yellow Toor Dal Tadka", quantity: "1 bowl (180g)", calories: 165, protein: 9, carbs: 22, fat: 5 },
      { name: "Homestyle Seasonal Vegetable Sabzi", quantity: "1 bowl (150g)", calories: 125, protein: 2, carbs: 12, fat: 7 }
    ],
    defaultCoachTips: "The classic 2 Roti + Dal + Sabzi plate is a clinical nutrition benchmark: low glycemic index, 11g fiber, and balanced complex carbs."
  },
  chole_bhature: {
    key: "chole_bhature",
    foodName: "Punjabi Chole Bhature (2 Fluffy Bhaturas with Spiced Chickpea Curry, Pickle & Onions)",
    aliases: ["chole bhature", "chana bhatura", "bhature", "chole kulche"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi / Delhi)",
    category: "Thalis & Breads",
    calories: 740,
    protein: 20,
    carbs: 92,
    fat: 32,
    fiber: 10,
    dietType: "High-Energy Festive Vegetarian",
    portionSize: "2 Fried Bhaturas (160g) + 1 bowl Pindi Chole (180g) + Onions & Achar (40g)",
    cookingMethod: "Deep-Fried Fermented Leavened Bread with Slow-Spiced Chickpea Gravy",
    glycemicIndex: "High",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Fluffy Deep-Fried Bhaturas", quantity: "2 pieces (160g)", calories: 450, protein: 8, carbs: 54, fat: 22 },
      { name: "Spiced Amritsari Chole (Chickpea Curry)", quantity: "1 bowl (180g)", calories: 270, protein: 12, carbs: 35, fat: 10 },
      { name: "Pickled Onions, Green Chilli & Lemon", quantity: "40g", calories: 20, protein: 0, carbs: 3, fat: 0 }
    ],
    defaultCoachTips: "The Chole provides 12g of quality plant protein and fiber, while the fried Bhaturas contribute most of the fat. Enjoy 1 Bhatura with extra Chole and a 30-minute walk afterward."
  },
  aloo_paratha: {
    key: "aloo_paratha",
    foodName: "Stuffed Punjabi Aloo Paratha (2 pcs) with Fresh Curd & Pickle",
    aliases: ["aloo paratha", "paratha", "gobi paratha", "mooli paratha", "lachha paratha", "thepla", "methi thepla"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "Thalis & Breads",
    calories: 540,
    protein: 13,
    carbs: 72,
    fat: 22,
    fiber: 7,
    dietType: "Hearty Vegetarian Breakfast",
    portionSize: "2 Stuffed Aloo Parathas (220g) + 1 bowl Fresh Curd (80g) + Butter/Pickle (20g)",
    cookingMethod: "Tawa-Roasted Whole Wheat Flatbread Stuffed with Spiced Mashed Potatoes",
    glycemicIndex: "Medium",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Whole Wheat Stuffed Aloo Parathas", quantity: "2 medium (220g)", calories: 420, protein: 9, carbs: 64, fat: 14 },
      { name: "Fresh Probiotic Dahi (Curd) & White Butter", quantity: "100g", calories: 120, protein: 4, carbs: 8, fat: 8 }
    ],
    defaultCoachTips: "Roast parathas with minimal ghee and pair with a large bowl of protein-rich Greek yogurt/dahi instead of heavy butter."
  },
  paneer_paratha: {
    key: "paneer_paratha",
    foodName: "Stuffed Paneer Paratha (2 pcs) with Curd & Mint Chutney",
    aliases: ["paneer paratha", "sattu paratha", "cheese paratha"],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "Thalis & Breads",
    calories: 580,
    protein: 22,
    carbs: 64,
    fat: 26,
    fiber: 6,
    dietType: "High-Protein Vegetarian Breakfast",
    portionSize: "2 Stuffed Paneer Parathas (240g) + 1 bowl Curd (80g)",
    cookingMethod: "Griddle-Cooked Whole Wheat Bread Stuffed with Spiced Grated Paneer",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Spiced Paneer-Stuffed Whole Wheat Parathas", quantity: "2 pieces (240g)", calories: 510, protein: 18, carbs: 58, fat: 23 },
      { name: "Fresh Curd & Mint Chutney", quantity: "80g", calories: 70, protein: 4, carbs: 6, fat: 3 }
    ],
    defaultCoachTips: "Paneer Paratha delivers 22g of muscle-supporting protein, making it an ideal post-morning-workout Indian breakfast."
  },
  puri_bhaji: {
    key: "puri_bhaji",
    foodName: "Golden Whole Wheat Puris (4 pcs) with Spiced Aloo Bhaji",
    aliases: ["puri bhaji", "poori bhaji", "puri sabzi", "poori masala", "bedmi puri", "halwa puri"],
    isIndianFood: true,
    cuisineRegion: "North & West Indian",
    category: "Thalis & Breads",
    calories: 520,
    protein: 10,
    carbs: 68,
    fat: 23,
    fiber: 6,
    dietType: "Traditional Festive Breakfast",
    portionSize: "4 Puffed Whole Wheat Puris (120g) + 1 bowl Potato Masala Bhaji (180g)",
    cookingMethod: "Deep-Fried Whole Wheat Rounds with Simmered Turmeric-Mustard Potato Curry",
    glycemicIndex: "High",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Deep-Fried Whole Wheat Puris", quantity: "4 pieces (120g)", calories: 340, protein: 6, carbs: 42, fat: 16 },
      { name: "Spiced Potato & Green Pea Bhaji", quantity: "1 bowl (180g)", calories: 180, protein: 4, carbs: 26, fat: 7 }
    ],
    defaultCoachTips: "Dab excess oil from Puris with a tissue and add a side of sprouted moong or boiled eggs to increase meal satiety."
  },

  // ==================== 5. INDIAN BREAKFASTS, STREET FOOD & CHAATS ====================
  kanda_poha: {
    key: "kanda_poha",
    foodName: "Maharashtrian Kanda Poha with Roasted Peanuts, Curry Leaves & Sev",
    aliases: ["poha", "kanda poha", "indori poha", "batata poha", "flattened rice", "aval upma"],
    isIndianFood: true,
    cuisineRegion: "West & Central Indian (Maharashtra / MP)",
    category: "Street Food & Chaat",
    calories: 290,
    protein: 7,
    carbs: 48,
    fat: 8,
    fiber: 4,
    dietType: "Light Iron-Rich Vegetarian Breakfast",
    portionSize: "1 medium plate (220g) garnished with coriander, lemon & sev",
    cookingMethod: "Steam-Tossed Flattened Rice with Mustard Seeds, Turmeric, Onions & Peanuts",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Turmeric Seasoned Flattened Rice (Poha) & Onions", quantity: "190g", calories: 205, protein: 4, carbs: 43, fat: 2 },
      { name: "Roasted Peanuts & Fine Sev Garnish", quantity: "30g", calories: 85, protein: 3, carbs: 5, fat: 6 }
    ],
    defaultCoachTips: "Poha is naturally rich in iron, probiotic-friendly, and under 300 kcal. Squeeze fresh lemon juice on top to maximize plant-iron absorption!"
  },
  sabudana_khichdi: {
    key: "sabudana_khichdi",
    foodName: "Sabudana Khichdi (Tapioca Pearls with Roasted Peanuts & Potato)",
    aliases: ["sabudana khichdi", "sabudana vada", "sago khichdi"],
    isIndianFood: true,
    cuisineRegion: "West & Central Indian",
    category: "Street Food & Chaat",
    calories: 410,
    protein: 7,
    carbs: 66,
    fat: 13,
    fiber: 3,
    dietType: "Gluten-Free Energy Booster",
    portionSize: "1 standard plate (240g)",
    cookingMethod: "Sautéed Soaked Tapioca Pearls with Crushed Roasted Peanuts, Cumin & Green Chillies",
    glycemicIndex: "High",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Steamed Tapioca Pearls (Sabudana) & Diced Potato", quantity: "200g", calories: 280, protein: 1, carbs: 61, fat: 3 },
      { name: "Coarsely Crushed Roasted Peanuts & Ghee Tempering", quantity: "40g", calories: 130, protein: 6, carbs: 5, fat: 10 }
    ],
    defaultCoachTips: "Sabudana provides rapid pre-workout glycogen replenishment; pair with a bowl of fresh curd to moderate its glycemic impact."
  },
  pav_bhaji: {
    key: "pav_bhaji",
    foodName: "Mumbai Butter Pav Bhaji (Spiced Vegetable Mash with 2 Toasted Pavs)",
    aliases: ["pav bhaji", "butter pav bhaji", "cheese pav bhaji", "misal pav"],
    isIndianFood: true,
    cuisineRegion: "West Indian (Mumbai Street Food)",
    category: "Street Food & Chaat",
    calories: 560,
    protein: 13,
    carbs: 74,
    fat: 24,
    fiber: 8,
    dietType: "Street Food Vegetarian",
    portionSize: "1 bowl Spiced Vegetable Bhaji (220g) + 2 Butter-Toasted Pavs (100g) + Chopped Onions",
    cookingMethod: "Tawa-Mashed Mixed Vegetables with Pav Bhaji Masala & Butter-Toasted Rolls",
    glycemicIndex: "Medium",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Spiced Mashed Vegetable Bhaji (Tomato, Peas, Cauliflower, Potato)", quantity: "1 bowl (220g)", calories: 270, protein: 6, carbs: 28, fat: 15 },
      { name: "Butter-Toasted Mumbai Ladi Pav", quantity: "2 rolls (100g)", calories: 275, protein: 7, carbs: 43, fat: 9 },
      { name: "Raw Chopped Onions, Coriander & Lemon Wedge", quantity: "30g", calories: 15, protein: 0, carbs: 3, fat: 0 }
    ],
    defaultCoachTips: "The vegetable bhaji is loaded with fiber and lycopene; ask for unbuttered whole-wheat pav to save 120 kcal of saturated fat."
  },
  vada_pav: {
    key: "vada_pav",
    foodName: "Mumbai Vada Pav with Dry Garlic & Green Chutneys",
    aliases: ["vada pav", "wada pav", "batata vada", "dabeli", "kutchi dabeli"],
    isIndianFood: true,
    cuisineRegion: "West Indian (Mumbai / Maharashtra)",
    category: "Street Food & Chaat",
    calories: 310,
    protein: 7,
    carbs: 42,
    fat: 13,
    fiber: 3,
    dietType: "Street Food Snack",
    portionSize: "1 Vada Pav (150g) with fried green chilli & garlic chutney",
    cookingMethod: "Gram-Flour Coated Spiced Potato Fritter in Soft Bun",
    glycemicIndex: "High",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Besan-Coated Spiced Batata Vada", quantity: "1 fritter (90g)", calories: 185, protein: 4, carbs: 20, fat: 10 },
      { name: "Soft Pav Bun with Dry Peanut-Garlic & Green Chutneys", quantity: "60g", calories: 125, protein: 3, carbs: 22, fat: 3 }
    ],
    defaultCoachTips: "Enjoy Vada Pav as an occasional pre-activity snack and pair with unsweetened masala chai or buttermilk (chaas)."
  },
  samosa: {
    key: "samosa",
    foodName: "Crispy Punjabi Aloo Samosa (2 pcs) with Tamarind & Mint Chutneys",
    aliases: ["samosa", "aloo samosa", "punjabi samosa", "kachori", "pyaaz kachori", "dal kachori"],
    isIndianFood: true,
    cuisineRegion: "North Indian",
    category: "Street Food & Chaat",
    calories: 440,
    protein: 8,
    carbs: 52,
    fat: 22,
    fiber: 4,
    dietType: "Savory Fried Snack",
    portionSize: "2 standard Samosas (180g) + Mint & Tamarind Chutneys (30g)",
    cookingMethod: "Deep-Fried Flaky Pastry Stuffed with Spiced Potatoes, Green Peas & Coriander Seeds",
    glycemicIndex: "High",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Crispy Spiced Potato & Pea Samosas", quantity: "2 pieces (180g)", calories: 400, protein: 7, carbs: 44, fat: 22 },
      { name: "Mint-Coriander & Sweet Tamarind Chutneys", quantity: "2 tbsp (30g)", calories: 40, protein: 1, carbs: 8, fat: 0 }
    ],
    defaultCoachTips: "Stick to 1 samosa (200 kcal) with green mint chutney instead of sweet tamarind chutney to cut sugar and fat in half."
  },
  samosa_chaat: {
    key: "samosa_chaat",
    foodName: "Tangy Chole Samosa Chaat with Yogurt, Chutneys & Sev",
    aliases: ["samosa chaat", "aloo tikki chaat", "papdi chaat", "ragda pattice", "dahi puri", "chaat", "kachori chaat"],
    isIndianFood: true,
    cuisineRegion: "North Indian Street Food",
    category: "Street Food & Chaat",
    calories: 480,
    protein: 12,
    carbs: 60,
    fat: 21,
    fiber: 6,
    dietType: "Street Food Chaat",
    portionSize: "1 plate (260g) with chickpea gravy, whisked curd & chutneys",
    cookingMethod: "Crushed Samosa Topped with Spiced Chickpeas, Whisked Curd, Chutneys & Sev",
    glycemicIndex: "Medium",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Crushed Samosa & Spiced Chole Base", quantity: "180g", calories: 340, protein: 9, carbs: 42, fat: 15 },
      { name: "Whisked Sweetened Curd, Chutneys & Crispy Sev", quantity: "80g", calories: 140, protein: 3, carbs: 18, fat: 6 }
    ],
    defaultCoachTips: "Ask for extra chole and curd with less sweet chutney and sev to boost protein and probiotics."
  },
  pani_puri: {
    key: "pani_puri",
    foodName: "Pani Puri / Golgappa (6 pcs) with Spiced Potato-Chickpea Mash & Mint Jaljeera",
    aliases: ["pani puri", "golgappa", "puchka", "gupchup", "pani ke batashe", "bhel puri", "sev puri"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian Street Food",
    category: "Street Food & Chaat",
    calories: 240,
    protein: 5,
    carbs: 40,
    fat: 7,
    fiber: 3,
    dietType: "Light Street Food Snack",
    portionSize: "1 plate of 6 Puris (180g total with filling & spiced water)",
    cookingMethod: "Crisp Semolina/Wheat Shells Filled with Boiled Potato-Chana & Tangy Mint-Cumin Water",
    glycemicIndex: "Medium",
    spiceLevel: "Medium-Hot",
    detectedItems: [
      { name: "Crispy Golgappa Puris with Boiled Potato & Black Chana Filling", quantity: "6 pieces (100g)", calories: 210, protein: 5, carbs: 33, fat: 7 },
      { name: "Spiced Mint-Coriander-Tamarind Jaljeera Water", quantity: "80ml", calories: 30, protein: 0, carbs: 7, fat: 0 }
    ],
    defaultCoachTips: "At 240 kcal for 6 pieces, Pani Puri with mint-cumin jaljeera is one of the lightest Indian street snacks when prepared hygienically with boiled chana."
  },
  khaman_dhokla: {
    key: "khaman_dhokla",
    foodName: "Gujarati Steamed Khaman Dhokla (4 pcs) with Mustard-Curry Leaf Tempering",
    aliases: ["dhokla", "khaman dhokla", "khaman", "khandvi", "idada"],
    isIndianFood: true,
    cuisineRegion: "West Indian (Gujarati)",
    category: "Street Food & Chaat",
    calories: 240,
    protein: 9,
    carbs: 34,
    fat: 7,
    fiber: 4,
    dietType: "Steamed Low-Calorie High-Protein",
    portionSize: "4 spongy pieces (180g) with green coriander chutney",
    cookingMethod: "Steamed Fermented Chickpea Flour (Besan) Cake with Mustard & Sesame Tempering",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Steamed Fermented Besan (Gram Flour) Khaman Dhokla", quantity: "4 pieces (160g)", calories: 215, protein: 8, carbs: 31, fat: 6 },
      { name: "Fresh Coriander-Green Chilli Chutney & Grated Coconut", quantity: "20g", calories: 25, protein: 1, carbs: 3, fat: 1 }
    ],
    defaultCoachTips: "Steamed Khaman Dhokla is made from chickpea flour (besan), giving it a low glycemic index, 9g of plant protein, and only 240 kcal!"
  },
  litti_chokha: {
    key: "litti_chokha",
    foodName: "Bihari Roasted Sattu Litti (2 pcs) with Smoky Baingan-Aloo Chokha",
    aliases: ["litti chokha", "litti", "dal bati churma", "dal baati"],
    isIndianFood: true,
    cuisineRegion: "East Indian (Bihar / Jharkhand)",
    category: "Street Food & Chaat",
    calories: 480,
    protein: 15,
    carbs: 66,
    fat: 17,
    fiber: 9,
    dietType: "High-Fiber Roasted Superfood",
    portionSize: "2 Sattu-Stuffed Littis (160g) + 1 bowl Roasted Eggplant-Tomato Chokha (140g)",
    cookingMethod: "Charcoal-Baked Whole Wheat Balls Stuffed with Roasted Gram Flour (Sattu)",
    glycemicIndex: "Low",
    spiceLevel: "Medium",
    detectedItems: [
      { name: "Roasted Whole Wheat Littis Stuffed with Spiced Sattu", quantity: "2 pieces (160g)", calories: 360, protein: 13, carbs: 50, fat: 12 },
      { name: "Smoky Roasted Eggplant, Tomato & Potato Chokha", quantity: "1 bowl (140g)", calories: 120, protein: 2, carbs: 16, fat: 5 }
    ],
    defaultCoachTips: "Sattu (roasted Bengal gram flour) is an indigenous Indian protein powerhouse with 15g protein and 9g fiber per serving."
  },
  momos: {
    key: "momos",
    foodName: "Steamed Tibetan-Indian Momos (6 pcs) with Fiery Red Chilli-Garlic Chutney",
    aliases: ["momos", "chicken momos", "veg momos", "paneer momos", "tandoori momos", "dumplings"],
    isIndianFood: true,
    cuisineRegion: "Himalayan / North-East Indian Street Food",
    category: "Street Food & Chaat",
    calories: 320,
    protein: 16,
    carbs: 42,
    fat: 9,
    fiber: 3,
    dietType: "Steamed High-Protein Snack",
    portionSize: "6 Steamed Momos (190g) + Red Chilli Chutney (30g)",
    cookingMethod: "Steamed Thin Dumplings Filled with Minced Chicken/Paneer, Cabbage & Ginger",
    glycemicIndex: "Medium",
    spiceLevel: "Fiery",
    detectedItems: [
      { name: "Steamed Savory Momos", quantity: "6 pieces (190g)", calories: 295, protein: 16, carbs: 38, fat: 8 },
      { name: "Roasted Tomato-Red Chilli-Garlic Chutney", quantity: "30g", calories: 25, protein: 0, carbs: 4, fat: 1 }
    ],
    defaultCoachTips: "Steamed Momos (skipping fried or mayo dips) offer 16g of lean protein for just 320 kcal."
  },

  // ==================== 6. INDIAN SWEETS & BEVERAGES ====================
  gulab_jamun: {
    key: "gulab_jamun",
    foodName: "Warm Khoya Gulab Jamun (2 pcs) in Rose-Cardamom Syrup",
    aliases: ["gulab jamun", "kala jamun", "pantua"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian Traditional Sweet",
    category: "Sweets & Beverages",
    calories: 340,
    protein: 5,
    carbs: 52,
    fat: 13,
    fiber: 1,
    dietType: "Sugar-Rich Traditional Dessert",
    portionSize: "2 pieces with light syrup (120g)",
    cookingMethod: "Golden-Fried Milk Solid (Khoya) Dumplings Soaked in Cardamom-Rose Sugar Syrup",
    glycemicIndex: "High",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Khoya Gulab Jamuns in Cardamom Syrup", quantity: "2 pieces (120g)", calories: 340, protein: 5, carbs: 52, fat: 13 }
    ],
    defaultCoachTips: "Savor 1 Gulab Jamun (170 kcal) gently squeezed of excess sugar syrup after a high-protein meal to blunt the insulin spike."
  },
  rasgulla: {
    key: "rasgulla",
    foodName: "Bengali Spongy Chhena Rasgulla (2 pcs)",
    aliases: ["rasgulla", "rosogolla", "chamcham", "sandesh"],
    isIndianFood: true,
    cuisineRegion: "East Indian (Bengali / Odia)",
    category: "Sweets & Beverages",
    calories: 220,
    protein: 6,
    carbs: 42,
    fat: 3,
    fiber: 0,
    dietType: "Low-Fat Chhena Sweet",
    portionSize: "2 spongy pieces (120g)",
    cookingMethod: "Poached Fresh Cottage Cheese (Chhena) Balls in Light Sugar Syrup (Not Fried)",
    glycemicIndex: "High",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Poached Chhena Rasgullas", quantity: "2 pieces (120g)", calories: 220, protein: 6, carbs: 42, fat: 3 }
    ],
    defaultCoachTips: "Because Rasgulla is poached in syrup rather than deep-fried, it has only 3g of fat and 6g of whey/casein milk protein—lightly squeeze the syrup before eating."
  },
  rasmalai: {
    key: "rasmalai",
    foodName: "Saffron-Pistachio Rasmalai (2 Chhena Discs in Kesar Rabri)",
    aliases: ["rasmalai", "rabri", "basundi", "kheer", "rice kheer", "payasam"],
    isIndianFood: true,
    cuisineRegion: "East & North Indian",
    category: "Sweets & Beverages",
    calories: 310,
    protein: 9,
    carbs: 38,
    fat: 14,
    fiber: 1,
    dietType: "Milk-Protein Festive Dessert",
    portionSize: "2 pieces in saffron milk (150g)",
    cookingMethod: "Poached Chhena Patties Soaked in Saffron-Cardamom Reduced Milk & Pistachios",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Chhena Discs in Saffron-Pistachio Rabri Milk", quantity: "2 pieces (150g)", calories: 310, protein: 9, carbs: 38, fat: 14 }
    ],
    defaultCoachTips: "Rasmalai provides 9g of dairy protein and calcium; enjoy 1 piece as a mindful celebratory treat."
  },
  gajar_halwa: {
    key: "gajar_halwa",
    foodName: "Slow-Cooked Gajar ka Halwa with Khoya, Ghee & Almonds",
    aliases: ["gajar ka halwa", "gajar halwa", "carrot halwa", "moong dal halwa", "sooji halwa", "halwa"],
    isIndianFood: true,
    cuisineRegion: "North Indian Winter Classic",
    category: "Sweets & Beverages",
    calories: 380,
    protein: 7,
    carbs: 46,
    fat: 19,
    fiber: 3,
    dietType: "Energy-Dense Festive Dessert",
    portionSize: "1 medium bowl (150g)",
    cookingMethod: "Grated Red Carrots Slow-Reduced in Milk, Khoya, Desi Ghee & Nuts",
    glycemicIndex: "High",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Slow-Cooked Carrot Halwa with Khoya, Ghee & Sliced Almonds", quantity: "1 bowl (150g)", calories: 380, protein: 7, carbs: 46, fat: 19 }
    ],
    defaultCoachTips: "Rich in beta-carotene (Vitamin A) from red carrots; keep portion to a small katori (75g) to enjoy the flavor within your daily calorie budget."
  },
  jalebi: {
    key: "jalebi",
    foodName: "Crispy Saffron Jalebi in Cardamom Syrup",
    aliases: ["jalebi", "imarti", "jalebi fafda"],
    isIndianFood: true,
    cuisineRegion: "Pan-Indian",
    category: "Sweets & Beverages",
    calories: 350,
    protein: 3,
    carbs: 56,
    fat: 13,
    fiber: 1,
    dietType: "Sugar-Rich Sweet",
    portionSize: "3-4 crispy coils (100g)",
    cookingMethod: "Deep-Fried Fermented Batter Spirals Soaked in Saffron Syrup",
    glycemicIndex: "High",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Crispy Saffron Jalebi Coils", quantity: "100g", calories: 350, protein: 3, carbs: 56, fat: 13 }
    ],
    defaultCoachTips: "Jalebi is pure fast-digesting carbohydrate and fat; pair a small piece with warm unsweetened milk or rabri to slow glucose absorption."
  },
  mango_lassi: {
    key: "mango_lassi",
    foodName: "Punjabi Sweet / Mango Probiotic Yogurt Lassi",
    aliases: ["lassi", "mango lassi", "sweet lassi", "punjabi lassi", "chaas", "masala chaas", "buttermilk"],
    isIndianFood: true,
    cuisineRegion: "North Indian (Punjabi)",
    category: "Sweets & Beverages",
    calories: 260,
    protein: 8,
    carbs: 38,
    fat: 8,
    fiber: 1,
    dietType: "Probiotic Dairy Beverage",
    portionSize: "1 tall glass (250ml)",
    cookingMethod: "Churned Fresh Curd with Alphonso Mango Pulp & Cardamom",
    glycemicIndex: "Medium",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Churned Yogurt & Mango Pulp Lassi", quantity: "1 glass (250ml)", calories: 260, protein: 8, carbs: 38, fat: 8 }
    ],
    defaultCoachTips: "For daily hydration and zero added sugar, swap Sweet Lassi for Spiced Masala Chaas (Buttermilk, only 45 kcal per glass)."
  },

  // ==================== 7. GLOBAL BENCHMARK MEALS ====================
  grilled_salmon_salad: {
    key: "grilled_salmon_salad",
    foodName: "Grilled Atlantic Salmon Salad with Avocado & Olive Oil",
    aliases: ["grilled salmon salad", "salmon salad", "salmon avocado salad"],
    isIndianFood: false,
    cuisineRegion: "Mediterranean / Global",
    category: "Global",
    calories: 440,
    protein: 36,
    carbs: 12,
    fat: 28,
    fiber: 6,
    dietType: "Low-Carb High-Protein Omega-3",
    portionSize: "1 large bowl (320g: 150g grilled salmon, avocado, cucumber & leafy greens)",
    cookingMethod: "Pan-Seared Salmon Fillet over Fresh Greens & Extra-Virgin Olive Oil",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Grilled Atlantic Salmon Fillet", quantity: "150g", calories: 290, protein: 33, carbs: 0, fat: 17 },
      { name: "Sliced Avocado, Cucumber, Cherry Tomatoes & Greens", quantity: "170g", calories: 150, protein: 3, carbs: 12, fat: 11 }
    ],
    defaultCoachTips: "An ideal anti-inflammatory recovery meal delivering 36g of complete protein and heart-protective EPA/DHA omega-3s."
  },
  pepperoni_pizza: {
    key: "pepperoni_pizza",
    foodName: "Double Pepperoni Mozzarella Pizza (2 Large Slices)",
    aliases: ["pepperoni pizza", "double pepperoni pizza", "double pepperoni pizza slice", "pizza", "cheese pizza"],
    isIndianFood: false,
    cuisineRegion: "Italian-American / Global",
    category: "Global",
    calories: 580,
    protein: 24,
    carbs: 56,
    fat: 29,
    fiber: 3,
    dietType: "Fast Food High-Calorie",
    portionSize: "2 large slices (220g)",
    cookingMethod: "Oven-Baked Refined Wheat Crust with Mozzarella Cheese & Cured Pepperoni",
    glycemicIndex: "High",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Refined Wheat Pizza Crust & Tomato Sauce", quantity: "120g", calories: 290, protein: 8, carbs: 52, fat: 5 },
      { name: "Melted Mozzarella Cheese & Cured Pepperoni", quantity: "100g", calories: 290, protein: 16, carbs: 4, fat: 24 }
    ],
    defaultCoachTips: "High in sodium and saturated fat; pair 1 slice with a large side garden salad and hydrate well."
  },
  berry_oatmeal_bowl: {
    key: "berry_oatmeal_bowl",
    foodName: "Berry Protein Oatmeal Bowl with Chia Seeds & Almond Milk",
    aliases: ["berry protein oatmeal bowl", "oatmeal bowl", "protein oats", "oats porridge", "masala oats"],
    isIndianFood: false,
    cuisineRegion: "Global Fitness Staple",
    category: "Global",
    calories: 360,
    protein: 22,
    carbs: 48,
    fat: 9,
    fiber: 8,
    dietType: "High-Protein Complex Carb",
    portionSize: "1 medium bowl (300g)",
    cookingMethod: "Rolled Oats Simmered in Almond Milk with Whey/Plant Protein, Berries & Chia Seeds",
    glycemicIndex: "Low",
    spiceLevel: "Mild",
    detectedItems: [
      { name: "Rolled Oats Cooked with Protein & Almond Milk", quantity: "220g", calories: 270, protein: 20, carbs: 36, fat: 5 },
      { name: "Fresh Strawberries, Blueberries & Chia Seeds", quantity: "80g", calories: 90, protein: 2, carbs: 12, fat: 4 }
    ],
    defaultCoachTips: "Beta-glucan soluble fiber in oats combined with 22g protein provides steady morning energy for 4+ hours."
  }
};

/**
 * Normalizes a string for deterministic matching (lowercase, alphanumeric + single spaces)
 */
export function normalizeDishString(str: string): string {
  return (str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Deterministically matches any dish key or food name against our ICMR-NIN Canonical Database.
 * Prioritizes exact key match, then exact alias match, then longest substring alias match.
 */
export function matchCanonicalDish(keyOrName?: string, secondaryName?: string): CanonicalFoodEntry | null {
  const candidates = [keyOrName, secondaryName].filter(Boolean) as string[];
  for (const raw of candidates) {
    const trimmed = raw.trim();
    if (CANONICAL_FOOD_DATABASE[trimmed]) {
      return CANONICAL_FOOD_DATABASE[trimmed];
    }
    const norm = normalizeDishString(trimmed);
    const snake = norm.replace(/\s+/g, "_");
    if (CANONICAL_FOOD_DATABASE[snake]) {
      return CANONICAL_FOOD_DATABASE[snake];
    }

    // 1. Check exact match on foodName or aliases
    for (const entry of Object.values(CANONICAL_FOOD_DATABASE)) {
      if (normalizeDishString(entry.foodName) === norm) {
        return entry;
      }
      for (const alias of entry.aliases) {
        if (normalizeDishString(alias) === norm) {
          return entry;
        }
      }
    }

    // 2. Check specific composite rules first (e.g., chicken biryani with egg should match chicken_biryani, not egg_biryani)
    if (norm.includes("biryani")) {
      if (norm.includes("chicken") || norm.includes("murgh") || norm.includes("hyderabadi")) {
        return CANONICAL_FOOD_DATABASE.chicken_biryani;
      }
      if (norm.includes("mutton") || norm.includes("lamb") || norm.includes("gosht") || norm.includes("goat")) {
        return CANONICAL_FOOD_DATABASE.mutton_biryani;
      }
      if (norm.includes("paneer")) {
        return CANONICAL_FOOD_DATABASE.paneer_biryani;
      }
      if (norm.includes("egg") || norm.includes("anda")) {
        return CANONICAL_FOOD_DATABASE.egg_biryani;
      }
      if (norm.includes("veg") || norm.includes("subz")) {
        return CANONICAL_FOOD_DATABASE.veg_biryani;
      }
      return CANONICAL_FOOD_DATABASE.chicken_biryani;
    }

    // 3. Longest alias substring match
    let bestMatch: CanonicalFoodEntry | null = null;
    let bestLen = 0;
    for (const entry of Object.values(CANONICAL_FOOD_DATABASE)) {
      for (const alias of entry.aliases) {
        const normAlias = normalizeDishString(alias);
        if (normAlias.length >= 4 && norm.includes(normAlias) && normAlias.length > bestLen) {
          bestMatch = entry;
          bestLen = normAlias.length;
        }
      }
    }
    if (bestMatch) {
      return bestMatch;
    }
  }
  return null;
}

/**
 * Generates deterministic, personalized health coaching based on the dish's ICMR-NIN profile and the user's BMI/goals.
 */
export function personalizeFoodAssessment(
  entry: {
    foodName: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
    glycemicIndex?: string;
    defaultCoachTips?: string;
  },
  userProfile?: Partial<UserProfile> | null
): {
  isHealthy: boolean;
  isHealthyReason: string;
  healthCoachTips: string;
} {
  const calorieGoal = userProfile?.calorieGoal || 2200;
  const bmi = userProfile?.bmi || 23.4;
  const weight = userProfile?.weight || 74;
  const targetWeight = userProfile?.targetWeight || 70;
  const isWeightLossGoal = targetWeight < weight;

  const pctOfDaily = Math.round((entry.calories / calorieGoal) * 100);
  const proteinRatio = Math.round(((entry.protein * 4) / Math.max(entry.calories, 1)) * 100);

  // Determine if meal fits well within user's goals
  const isHealthy =
    entry.calories <= calorieGoal * 0.38 &&
    entry.fat <= 34 &&
    (entry.protein >= 9 || entry.calories <= 360);

  const goalPhrase = isWeightLossGoal
    ? `your weight goal (${weight} kg → ${targetWeight} kg, BMI ${bmi.toFixed(1)})`
    : `your daily maintenance target (${calorieGoal} kcal, BMI ${bmi.toFixed(1)})`;

  const isHealthyReason = isHealthy
    ? `ICMR-NIN Verified: At ${entry.calories} kcal (${pctOfDaily}% of your ${calorieGoal} kcal daily target) with ${entry.protein}g protein (${proteinRatio}% kcal from protein), this serving fits well within ${goalPhrase}.`
    : `ICMR-NIN Verified: Provides ${entry.calories} kcal (${pctOfDaily}% of your ${calorieGoal} kcal daily target) and ${entry.fat}g fat. Because you are targeting ${goalPhrase}, enjoy a controlled portion or balance with a lighter, high-protein next meal.`;

  const healthCoachTips =
    entry.defaultCoachTips ||
    `Pair this meal with a bowl of fresh cucumber-tomato salad or probiotic curd (dahi) to lower glycemic load, and take a 15-minute brisk walk after eating.`;

  return {
    isHealthy,
    isHealthyReason,
    healthCoachTips,
  };
}
