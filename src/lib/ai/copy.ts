// Everything Mohar says, in Hinglish, English and Marathi.
// Short sentences, one question at a time, no business jargon.

import type { GrowthPathId, Lang, SlotKey } from "../types";

export interface Ctx {
  n: string; // "Sunita ji" or ""
  product: string; // "Aam Achaar"
  products: string; // "Aam Achaar aur Nimbu Achaar"
  city: string;
  u: string; // unit, singular: "jar" / "packet"
  us: string; // unit, plural
}

type QFn = (c: Ctx) => string;

interface Copy {
  intro: (named: boolean) => string[];
  questions: Record<SlotKey, QFn>;
  quick: Partial<Record<SlotKey, string[]>>;
  skipLabel: string;
  ack: {
    name: QFn;
    products: QFn;
    yearsBig: (y: number) => string;
    years: (y: number) => string;
    daily: (d: number, c: Ctx) => string;
    sales: QFn;
    shipNo: QFn;
    shipYes: QFn;
    business: (b: string) => string;
    city: (c: string) => string;
    pack: (g: string) => string;
    price: (p: string) => string;
    ingredients: QFn;
    costs: (total: string) => string;
    packaging: QFn;
    trueCost: (cost: string, price: string, profit: string, loss: boolean) => string;
    labourEstimated: (v: string) => string;
    kirana: (k: number) => string;
    goal: QFn;
    skipped: QFn;
    unknown: QFn;
    didntCatch: QFn;
  };
  switchedLang: string;
  done: (c: Ctx) => string[];
  isAi: string;
  extraProduct: (p: string, c: Ctx) => string;
  fssaiExplain: string;
  labelExplain: string;
  priceSummary: (cost: string, local: string, lp: string, online: string, op: string) => string;
  noCostsYet: string;
  pathPicked: (path: string, c: Ctx) => string;
  docsStatus: (approved: number) => string;
  pathAnswer: Record<GrowthPathId, string>;
  recommend: (summary: string) => string;
  thanks: string;
  fallback: (c: Ctx) => string;
  saathi: string;
  premium: string;
  greeting: QFn;
  postOnboardQuick: string[];
}

const hi: Copy = {
  intro: (named) => [
    "Namaste! Main Mohar hoon, ek AI assistant. Insaan nahi hoon, par aapki bhasha mein aaram se baat karungi. Main aapka business badhane mein madad karungi.",
    named ? "" : "Pehle bataiye, aapka naam kya hai?",
  ],
  questions: {
    makerName: () => "Aapka naam kya hai?",
    products: (c) => `${c.n ? c.n + ", b" : "B"}ataiye, aap kya banati hain?`,
    yearsExperience: () => "Wah! Kitne saalon se bana rahi hain?",
    dailyProduction: (c) => `Ek din mein lagbhag kitne ${c.us} bana leti hain?`,
    salesChannels: (c) => `Abhi aap apna ${c.product} kahan bechti hain?`,
    canShipOutside: () => "Agar Pune ya Mumbai se order aaye, toh bhej paati hain?",
    businessName: () => "Aapke business ka koi naam hai? Jaise \"Sunita's Kitchen\".",
    location: () => "Aap kis shehar ya gaon se hain?",
    packSizeGrams: (c) => `${c.product} ka ek ${c.u} kitne gram ka hota hai?`,
    sellingPrice: (c) => `Ek ${c.u} kitne rupaye mein bechti hain?`,
    ingredients: (c) => `${c.product} mein kya-kya daalti hain? Bas naam bata dijiye.`,
    ingredientCost: (c) =>
      `Ab kharcha samajhte hain. Ek ${c.u} ${c.product} banane mein saamaan ka kitna kharcha aata hai? Jaise: "aam 62, tel 38, masala 21".`,
    packagingCost: (c) => `Packing (${c.u}, dhakkan, label) ka kharcha ek ${c.u} par kitna aata hai?`,
    labourCost: (c) => `Gas, bijli aur mehnat ka kharcha ek ${c.u} par kitna maanti hain? Pata nahi ho toh bata dijiye, main andaaz laga dungi.`,
    kiranaContacts: (c) => `Aas-paas ki kitni kirana dukaan waalon ko aap jaanti hain${c.city ? `, ${c.city} mein` : ""}?`,
    growthGoal: (c) => `Aakhri sawaal: aap apna ${c.product} kahan tak pahunchana chahti hain?`,
  },
  quick: {
    makerName: ["Sunita"],
    products: ["Aam aur nimbu ka achaar", "Papad", "Garam masala"],
    yearsExperience: ["14 saal se", "5 saal se"],
    dailyProduction: ["30 ke aas paas", "10 jar"],
    salesChannels: ["WhatsApp groups aur aas-paas", "Mele aur padosi"],
    canShipOutside: ["Nahi, mujhe nahi pata kaise bhejna hai", "Haan, courier se"],
    businessName: ["Sunita's Kitchen", "Abhi koi naam nahi"],
    location: ["Nashik", "Pune", "Indore"],
    packSizeGrams: ["500 gram", "250 gram", "1 kilo"],
    sellingPrice: ["₹220", "₹150"],
    ingredients: ["Kachcha aam, sarson ka tel, namak, mirch, haldi, methi, saunf, rai, hing"],
    ingredientCost: ["Aam 62, tel 38, masala aur namak 21", "Pata nahi"],
    packagingCost: ["₹28", "₹20"],
    labourCost: ["₹35", "Pata nahi"],
    kiranaContacts: ["3 dukaan", "Koi nahi"],
    growthGoal: ["Pune aur Mumbai mein bechna hai", "Poore Bharat mein"],
  },
  skipLabel: "Chhodiye, aage badhiye",
  ack: {
    name: (c) => `${c.n}, aapse milkar khushi hui!`,
    products: (c) => `Wah! ${c.products} — sunke hi munh mein paani aa gaya.`,
    yearsBig: (y) => `${y} saal! Itna anubhav bahut keemti hai.`,
    years: (y) => `${y} saal — achhi shuruaat hai.`,
    daily: (d, c) => `${d} ${c.us} roz — bahut badhiya!`,
    sales: () => "Samajh gayi.",
    shipNo: (c) => `Koi baat nahi${c.n ? " " + c.n : ""}. Hum milkar karenge. Pehle aapke business ko samajhte hain.`,
    shipYes: () => "Bahut achha! Isse online bechna aasaan hoga.",
    business: (b) => `"${b}" — sundar naam hai!`,
    city: (c) => `${c} — achha.`,
    pack: (g) => `${g}, theek hai.`,
    price: (p) => `${p} — noted.`,
    ingredients: () => "Shukriya, label ke liye yeh kaam aayega.",
    costs: (t) => `Toh saamaan ka kharcha ${t} hua.`,
    packaging: () => "Theek hai.",
    trueCost: (cost, price, profit, loss) =>
      loss
        ? `Ek baat dhyaan dijiye: ek jar ka asli kharcha ${cost} hai, aur aap ${price} mein bechti hain. Yaani har jar par ${profit} ka nuksaan ho raha hai. Hum ise theek karenge.`
        : `Toh ek jar ka asli kharcha ${cost} hai. Aap ${price} mein bechti hain, yaani har jar par sirf ${profit} bachte hain.`,
    labourEstimated: (v) => `Koi baat nahi. Abhi main ${v} maan leti hoon — baad mein price sheet mein badal sakti hain.`,
    kirana: (k) => (k > 0 ? `${k} dukaan — yeh toh bahut kaam ki baat hai!` : "Koi baat nahi, shuruaat hum karwa denge."),
    goal: () => "Bahut achha sapna hai.",
    skipped: () => "Theek hai, ise baad mein dekh lenge.",
    unknown: () => "Koi baat nahi, ise baad mein bhar lenge.",
    didntCatch: () => "Maaf kijiye, main theek se samajh nahi paayi.",
  },
  switchedLang: "Theek hai, Hindi mein baat karte hain.",
  done: (c) => [
    `Shukriya${c.n ? " " + c.n : ""}! Ab mujhe aapka business achhe se samajh aa gaya.`,
    "Maine aapke liye bechne ke 5 raaste taiyaar kiye hain. Har raaste ke fayde aur mushkilein saath mein hain. Aap chuniye, kahan se shuru karna hai.",
  ],
  isAi: "Main ek AI assistant hoon, insaan nahi. Par aapki har baat yaad rakhti hoon aur aapke saath kaam karti hoon. Har faisla aapka hi rahega.",
  extraProduct: (p) => `Haan, bilkul! ${p} bhi bech sakti hain. Maine use aapke products mein jod diya hai. Pehle ek product se shuru karna aasaan rehta hai, phir baaki jodte hain.`,
  fssaiExplain:
    "FSSAI khaane ka sarkari registration hai. Chhote makers ke liye \"Basic Registration\" hota hai — ab ₹1.5 crore tak ke turnover tak. Main aapke liye form pehle se bhar dungi. Jamaa aap khud karengi, aur verification FSSAI karta hai.",
  labelExplain:
    "Label par brand, product ka naam, saamaan ki list, wazan, MRP, batch number, banane ki tareekh aur FSSAI number hona chahiye. Shelf-life lab test se hi tay hoti hai, main use apne se nahi likhti.",
  priceSummary: (cost, local, lp, online, op) =>
    `Aapka ek jar ${cost} mein banta hai. ${local} mein bechne par ${lp} bachte hain. Online ${online} rakhne par, marketplace fees ke baad lagbhag ${op} bachenge (fees andaazan hain).`,
  noCostsYet: "Pehle kharche bata dijiye, phir main munafa nikaal dungi.",
  pathPicked: (path, c) => `${c.n ? c.n + ", a" : "A"}b main aapke business ke liye kuch zaroori cheezein taiyaar kar rahi hoon — ${path} ke liye listing, label, price sheet aur FSSAI form.`,
  docsStatus: (a) => `Aapke 4 documents mein se ${a} approve ho chuke hain. Baaki \"My Documents\" mein dekh sakti hain.`,
  pathAnswer: {
    kirana: "Kirana shelves: aas-paas ki dukaanon mein jar rakhwana. Fayda: jaldi shuru, aapki jaan-pehchaan kaam aati hai. Mushkil: dheere badhta hai, sirf aas-paas tak. Chahiye: label, MRP aur FSSAI registration.",
    amazon: "Amazon Saheli: online bechna, poore Bharat ke graahak. Fayda: Pune-Mumbai tak pahunch, apna brand. Mushkil: seller sign-up, courier ka kharcha, kaagaz. Chahiye: FSSAI, achhi photos, leak-proof packing.",
    quick: "Blinkit/Zepto: shehar ke graahakon tak minuton mein. Fayda: bada volume. Mushkil: lagaataar stock, barcode, kade niyam. Yeh thoda baad ka kadam hai.",
    ondc: "ONDC: ek sarkari open network, ek listing kai apps par dikhti hai. Fayda: zyada pahunch. Mushkil: seller app se judna padta hai, demand banne mein samay lagta hai.",
    festive: "Festive gifting: Diwali aur shaadiyon ke liye gift hamper. Fayda: bade order, achha munafa. Mushkil: sirf mausam mein, sundar packing chahiye.",
  },
  recommend: (s) => s,
  thanks: "Aapka swagat hai! Kuch aur poochna ho toh likhiye ya voice note bhejiye.",
  fallback: (c) =>
    `Achha sawaal hai${c.n ? " " + c.n : ""}. Iska pakka jawaab dene ke liye mujhe thodi aur jaankari chahiye. Aap mujhse price, FSSAI, label, ya kisi raaste ke baare mein pooch sakti hain.`,
  saathi: "Mohar Saathi aapke shehar ke college students hain. Woh ₹150–250 mein photo kheenchte hain, listing upload karne mein madad karte hain, aur dukaanon tak jaate hain.",
  premium: "Premium ₹199 mahina hai: Mohar aapko khud call karke agla kadam batayegi, food business ke anubhavi mentors se milwayegi, aur Saathi tasks book karegi.",
  greeting: (c) => `Namaste${c.n ? " " + c.n : ""}! Bataiye, aaj kis cheez mein madad karun?`,
  postOnboardQuick: ["Mera munafa kitna hai?", "FSSAI kya hai?", "Amazon Saheli ke baare mein batao", "Mere documents kahan tak pahunche?"],
};

const en: Copy = {
  intro: (named) => [
    "Namaste! I'm Mohar, an AI assistant. I'm not a person, but I'll talk with you comfortably in your language. I'll help you grow your business.",
    named ? "" : "First, what's your name?",
  ],
  questions: {
    makerName: () => "What's your name?",
    products: (c) => `${c.n ? c.n + ", tell" : "Tell"} me, what do you make?`,
    yearsExperience: () => "Lovely! How many years have you been making it?",
    dailyProduction: (c) => `Roughly how many ${c.us} can you make in a day?`,
    salesChannels: () => "Where do you sell right now?",
    canShipOutside: () => "If an order came from Pune or Mumbai, could you send it?",
    businessName: () => "Does your business have a name? For example, \"Sunita's Kitchen\".",
    location: () => "Which town or city are you in?",
    packSizeGrams: (c) => `How many grams is one ${c.u} of ${c.product}?`,
    sellingPrice: (c) => `What price do you sell one ${c.u} at?`,
    ingredients: (c) => `What goes into your ${c.product}? Just the names are enough.`,
    ingredientCost: (c) =>
      `Now let's look at costs. What do the ingredients for one ${c.u} of ${c.product} cost? For example: "mango 62, oil 38, spices 21".`,
    packagingCost: (c) => `What does the packing (${c.u}, lid, label) cost per ${c.u}?`,
    labourCost: (c) => `What would you count for gas, electricity and your time per ${c.u}? If you're not sure, say so and I'll estimate.`,
    kiranaContacts: (c) => `How many kirana shopkeepers do you know nearby${c.city ? ` in ${c.city}` : ""}?`,
    growthGoal: () => "Last question: where would you like your products to reach?",
  },
  quick: {
    makerName: ["Sunita"],
    products: ["Mango and lemon pickle", "Papad", "Garam masala"],
    yearsExperience: ["14 years", "5 years"],
    dailyProduction: ["About 30", "10 jars"],
    salesChannels: ["WhatsApp groups and neighbours", "Fairs and neighbours"],
    canShipOutside: ["No, I don't know how to ship", "Yes, by courier"],
    businessName: ["Sunita's Kitchen", "No name yet"],
    location: ["Nashik", "Pune", "Indore"],
    packSizeGrams: ["500 g", "250 g", "1 kg"],
    sellingPrice: ["₹220", "₹150"],
    ingredients: ["Raw mango, mustard oil, salt, chilli, turmeric, fenugreek, fennel, mustard seeds, asafoetida"],
    ingredientCost: ["Mango 62, oil 38, spices and salt 21", "Not sure"],
    packagingCost: ["₹28", "₹20"],
    labourCost: ["₹35", "Not sure"],
    kiranaContacts: ["3 shops", "None"],
    growthGoal: ["Sell in Pune and Mumbai", "All over India"],
  },
  skipLabel: "Skip for now",
  ack: {
    name: (c) => `Lovely to meet you, ${c.n}!`,
    products: (c) => `Wonderful! ${c.products} — my mouth is watering already.`,
    yearsBig: (y) => `${y} years! That experience is precious.`,
    years: (y) => `${y} years — a good start.`,
    daily: (d, c) => `${d} ${c.us} a day — that's great!`,
    sales: () => "Got it.",
    shipNo: (c) => `No problem${c.n ? " " + c.n : ""}. We'll do it together. First, let's understand your business.`,
    shipYes: () => "Great! That makes selling online easier.",
    business: (b) => `"${b}" — a lovely name!`,
    city: (c) => `${c} — noted.`,
    pack: (g) => `${g} — okay.`,
    price: (p) => `${p} — noted.`,
    ingredients: () => "Thank you, this will go on your label.",
    costs: (t) => `So the ingredients come to ${t}.`,
    packaging: () => "Okay.",
    trueCost: (cost, price, profit, loss) =>
      loss
        ? `Something important: one jar really costs ${cost}, and you sell it at ${price}. That's a loss of ${profit} on every jar. We'll fix this.`
        : `So one jar truly costs ${cost}. You sell at ${price}, which leaves only ${profit} per jar.`,
    labourEstimated: (v) => `No problem. I'll assume ${v} for now — you can change it in the price sheet.`,
    kirana: (k) => (k > 0 ? `${k} shops — that's really useful!` : "No problem, we'll help you start."),
    goal: () => "That's a wonderful goal.",
    skipped: () => "Okay, we'll come back to this later.",
    unknown: () => "No problem, we'll fill this in later.",
    didntCatch: () => "Sorry, I didn't quite get that.",
  },
  switchedLang: "Sure, let's continue in English.",
  done: (c) => [
    `Thank you${c.n ? " " + c.n : ""}! I understand your business well now.`,
    "I've prepared 5 ways to sell beyond your town, each with its pros and cons. You choose where to start.",
  ],
  isAi: "I'm an AI assistant, not a person. I remember what you tell me and work alongside you. Every decision stays yours.",
  extraProduct: (p) => `Yes, of course! You can sell ${p} too. I've added it to your products. It's easier to start with one product, then add the rest.`,
  fssaiExplain:
    "FSSAI is the government food registration. Small makers need \"Basic Registration\" — now for turnover up to ₹1.5 crore. I'll pre-fill the form for you. You submit it yourself, and FSSAI does the verification.",
  labelExplain:
    "A label needs the brand, product name, ingredients, net weight, MRP, batch number, manufacturing date and FSSAI number. Shelf life must come from a lab test, so I never make it up.",
  priceSummary: (cost, local, lp, online, op) =>
    `One jar costs you ${cost} to make. Selling at ${local} leaves ${lp}. At ${online} online, after marketplace fees you'd keep about ${op} (fees are estimates).`,
  noCostsYet: "Tell me your costs first, then I'll work out your profit.",
  pathPicked: (path, c) => `${c.n ? c.n + ", I'm" : "I'm"} now preparing what your business needs for ${path}: a listing, label, price sheet and FSSAI form.`,
  docsStatus: (a) => `${a} of your 4 documents are approved. You can see the rest in "My Documents".`,
  pathAnswer: {
    kirana: "Kirana shelves: placing jars in nearby shops. Pros: quick to start, your contacts help. Cons: slow growth, local reach only. Needs: label, MRP and FSSAI registration.",
    amazon: "Amazon Saheli: selling online to customers across India. Pros: reach Pune and Mumbai, build a brand. Cons: seller sign-up, courier costs, paperwork. Needs: FSSAI, good photos, leak-proof packing.",
    quick: "Blinkit/Zepto: city customers in minutes. Pros: big volumes. Cons: steady stock, barcodes, strict rules. It's a later step.",
    ondc: "ONDC: an open government-backed network — one listing shows on many apps. Pros: wider reach. Cons: you join through a seller app, demand takes time.",
    festive: "Festive gifting: hampers for Diwali and weddings. Pros: bigger orders, better margins. Cons: seasonal, needs nice packaging.",
  },
  recommend: (s) => s,
  thanks: "You're welcome! Type or send a voice note whenever you need me.",
  fallback: (c) =>
    `Good question${c.n ? " " + c.n : ""}. I'd need a little more detail to answer that properly. You can ask me about pricing, FSSAI, labels, or any growth path.`,
  saathi: "Mohar Saathis are college students in your town. For ₹150–250 a task they take product photos, help upload listings and visit shops.",
  premium: "Premium is ₹199 a month: Mohar calls you with next steps, connects you with experienced food-trade mentors and books Saathi tasks.",
  greeting: (c) => `Namaste${c.n ? " " + c.n : ""}! What can I help with today?`,
  postOnboardQuick: ["What's my profit?", "What is FSSAI?", "Tell me about Amazon Saheli", "How are my documents doing?"],
};

const mr: Copy = {
  intro: (named) => [
    "नमस्कार! मी मोहर, एक AI सहाय्यक आहे. मी माणूस नाही, पण तुमच्या भाषेत आरामात बोलेन. तुमचा व्यवसाय वाढवायला मी मदत करेन.",
    named ? "" : "आधी सांगा, तुमचं नाव काय?",
  ],
  questions: {
    makerName: () => "तुमचं नाव काय?",
    products: (c) => `${c.n ? c.n + ", सांगा" : "सांगा"}, तुम्ही काय बनवता?`,
    yearsExperience: () => "वा! किती वर्षांपासून बनवता?",
    dailyProduction: (c) => `एका दिवसात साधारण किती ${c.us} बनवता?`,
    salesChannels: () => "सध्या तुम्ही कुठे विकता?",
    canShipOutside: () => "पुणे किंवा मुंबईहून ऑर्डर आली, तर पाठवू शकाल का?",
    businessName: () => "तुमच्या व्यवसायाचं काही नाव आहे का? जसं \"Sunita's Kitchen\".",
    location: () => "तुम्ही कोणत्या गावात किंवा शहरात आहात?",
    packSizeGrams: (c) => `${c.product} ची एक ${c.u} किती ग्रॅमची असते?`,
    sellingPrice: (c) => `एक ${c.u} किती रुपयांना विकता?`,
    ingredients: (c) => `${c.product} मध्ये काय काय घालता? फक्त नावं सांगा.`,
    ingredientCost: (c) =>
      `आता खर्च पाहूया. एक ${c.u} ${c.product} बनवायला सामानाचा किती खर्च येतो? उदा. "आंबा 62, तेल 38, मसाला 21".`,
    packagingCost: (c) => `पॅकिंग (${c.u}, झाकण, लेबल) चा खर्च एका ${c.u}ला किती येतो?`,
    labourCost: (c) => `गॅस, वीज आणि मेहनतीचा खर्च एका ${c.u}ला किती धरता? माहित नसेल तर सांगा, मी अंदाज लावेन.`,
    kiranaContacts: (c) => `${c.city ? c.city + "मध्ये " : ""}जवळच्या किती किराणा दुकानदारांना तुम्ही ओळखता?`,
    growthGoal: () => "शेवटचा प्रश्न: तुमचं लोणचं कुठपर्यंत पोहोचवायचं आहे?",
  },
  quick: {
    makerName: ["सुनीता"],
    products: ["आंब्याचं आणि लिंबाचं लोणचं", "पापड", "गोडा मसाला"],
    yearsExperience: ["14 वर्षे", "5 वर्षे"],
    dailyProduction: ["साधारण 30", "10 बरण्या"],
    salesChannels: ["WhatsApp ग्रुप आणि शेजारी", "जत्रा आणि शेजारी"],
    canShipOutside: ["नाही, कसं पाठवायचं माहित नाही", "हो, कुरिअरने"],
    businessName: ["Sunita's Kitchen", "अजून नाव नाही"],
    location: ["नाशिक", "पुणे", "कोल्हापूर"],
    packSizeGrams: ["500 ग्रॅम", "250 ग्रॅम", "1 किलो"],
    sellingPrice: ["₹220", "₹150"],
    ingredients: ["कच्चा आंबा, मोहरीचं तेल, मीठ, तिखट, हळद, मेथी, बडीशेप, मोहरी, हिंग"],
    ingredientCost: ["आंबा 62, तेल 38, मसाला 21", "माहित नाही"],
    packagingCost: ["₹28", "₹20"],
    labourCost: ["₹35", "माहित नाही"],
    kiranaContacts: ["3 दुकानं", "एकही नाही"],
    growthGoal: ["पुणे आणि मुंबईत विकायचं आहे", "संपूर्ण भारतात"],
  },
  skipLabel: "नंतर, पुढे चला",
  ack: {
    name: (c) => `${c.n}, तुम्हाला भेटून आनंद झाला!`,
    products: (c) => `वा! ${c.products} — ऐकूनच तोंडाला पाणी सुटलं.`,
    yearsBig: (y) => `${y} वर्षे! हा अनुभव खूप मोलाचा आहे.`,
    years: (y) => `${y} वर्षे — छान सुरुवात आहे.`,
    daily: (d, c) => `रोज ${d} ${c.us} — खूप छान!`,
    sales: () => "समजलं.",
    shipNo: (c) => `काही हरकत नाही${c.n ? " " + c.n : ""}. आपण मिळून करू. आधी तुमचा व्यवसाय समजून घेऊया.`,
    shipYes: () => "छान! त्यामुळे ऑनलाइन विकणं सोपं होईल.",
    business: (b) => `"${b}" — सुंदर नाव आहे!`,
    city: (c) => `${c} — ठीक आहे.`,
    pack: (g) => `${g}, ठीक आहे.`,
    price: (p) => `${p} — नोंद केली.`,
    ingredients: () => "धन्यवाद, हे लेबलसाठी उपयोगी पडेल.",
    costs: (t) => `म्हणजे सामानाचा खर्च ${t} झाला.`,
    packaging: () => "ठीक आहे.",
    trueCost: (cost, price, profit, loss) =>
      loss
        ? `एक महत्त्वाची गोष्ट: एका बरणीचा खरा खर्च ${cost} आहे, आणि तुम्ही ${price} ला विकता. म्हणजे प्रत्येक बरणीवर ${profit} तोटा होतोय. आपण हे सुधारू.`
        : `म्हणजे एका बरणीचा खरा खर्च ${cost} आहे. तुम्ही ${price} ला विकता, म्हणजे प्रत्येक बरणीवर फक्त ${profit} उरतात.`,
    labourEstimated: (v) => `काही हरकत नाही. सध्या मी ${v} धरते — नंतर किंमत पत्रकात बदलू शकता.`,
    kirana: (k) => (k > 0 ? `${k} दुकानं — हे खूप उपयोगी आहे!` : "काही हरकत नाही, सुरुवात आपण करून देऊ."),
    goal: () => "खूप छान स्वप्न आहे.",
    skipped: () => "ठीक आहे, हे नंतर पाहू.",
    unknown: () => "काही हरकत नाही, हे नंतर भरू.",
    didntCatch: () => "माफ करा, मला नीट समजलं नाही.",
  },
  switchedLang: "नक्कीच, आपण मराठीत बोलूया.",
  done: (c) => [
    `धन्यवाद${c.n ? " " + c.n : ""}! आता मला तुमचा व्यवसाय नीट समजला.`,
    "मी तुमच्यासाठी विक्रीचे 5 मार्ग तयार केले आहेत, प्रत्येकाचे फायदे आणि अडचणी सोबत. कुठून सुरुवात करायची ते तुम्ही ठरवा.",
  ],
  isAi: "मी एक AI सहाय्यक आहे, माणूस नाही. तुम्ही सांगितलेलं मी लक्षात ठेवते आणि तुमच्यासोबत काम करते. प्रत्येक निर्णय तुमचाच असेल.",
  extraProduct: (p) => `हो, नक्कीच! ${p} पण विकू शकता. मी ते तुमच्या उत्पादनांमध्ये जोडलं आहे. आधी एका उत्पादनाने सुरुवात करणं सोपं असतं.`,
  fssaiExplain:
    "FSSAI म्हणजे अन्नाची सरकारी नोंदणी. लहान उत्पादकांसाठी \"Basic Registration\" असतं — आता ₹1.5 कोटी उलाढालीपर्यंत. मी फॉर्म आधीच भरून देईन. जमा तुम्ही स्वतः कराल, आणि पडताळणी FSSAI करते.",
  labelExplain:
    "लेबलवर ब्रँड, उत्पादनाचं नाव, घटक, वजन, MRP, बॅच नंबर, उत्पादनाची तारीख आणि FSSAI नंबर हवा. टिकाऊपणा (shelf life) लॅब चाचणीनेच ठरतो, मी तो स्वतःहून लिहित नाही.",
  priceSummary: (cost, local, lp, online, op) =>
    `एक बरणी बनवायला ${cost} लागतात. ${local} ला विकल्यावर ${lp} उरतात. ऑनलाइन ${online} ठेवल्यास, फी नंतर साधारण ${op} उरतील (फी अंदाजे आहे).`,
  noCostsYet: "आधी खर्च सांगा, मग मी नफा काढून देईन.",
  pathPicked: (path, c) => `${c.n ? c.n + ", आता" : "आता"} मी ${path} साठी तुमच्या व्यवसायाच्या गरजेच्या गोष्टी तयार करत आहे — लिस्टिंग, लेबल, किंमत पत्रक आणि FSSAI फॉर्म.`,
  docsStatus: (a) => `तुमच्या 4 कागदपत्रांपैकी ${a} मंजूर झाली आहेत. बाकी "My Documents" मध्ये पाहा.`,
  pathAnswer: {
    kirana: "किराणा शेल्फ: जवळच्या दुकानांत बरण्या ठेवणं. फायदा: लवकर सुरुवात, ओळखी उपयोगी. अडचण: वाढ हळू, फक्त जवळपास. गरज: लेबल, MRP, FSSAI नोंदणी.",
    amazon: "Amazon Saheli: ऑनलाइन विक्री, संपूर्ण भारतात ग्राहक. फायदा: पुणे-मुंबईपर्यंत पोहोच, स्वतःचा ब्रँड. अडचण: नोंदणी, कुरिअर खर्च, कागदपत्रं.",
    quick: "Blinkit/Zepto: शहरातील ग्राहकांपर्यंत काही मिनिटांत. फायदा: मोठा व्हॉल्यूम. अडचण: सतत स्टॉक, बारकोड, कडक नियम. हे नंतरचं पाऊल आहे.",
    ondc: "ONDC: खुलं नेटवर्क, एक लिस्टिंग अनेक अ‍ॅप्सवर. फायदा: जास्त पोहोच. अडचण: सेलर अ‍ॅपमधून जोडावं लागतं, मागणी यायला वेळ लागतो.",
    festive: "सणासुदीचे गिफ्ट: दिवाळी, लग्नासाठी हॅम्पर. फायदा: मोठ्या ऑर्डर, चांगला नफा. अडचण: फक्त हंगामात, सुंदर पॅकिंग हवं.",
  },
  recommend: (s) => s,
  thanks: "स्वागत आहे! काही विचारायचं असेल तर लिहा किंवा व्हॉइस नोट पाठवा.",
  fallback: (c) =>
    `चांगला प्रश्न${c.n ? " " + c.n : ""}. नीट उत्तर द्यायला मला थोडी अजून माहिती हवी. तुम्ही मला किंमत, FSSAI, लेबल किंवा कोणत्याही मार्गाबद्दल विचारू शकता.`,
  saathi: "मोहर साथी म्हणजे तुमच्या शहरातील कॉलेज विद्यार्थी. ते ₹150–250 मध्ये फोटो काढतात, लिस्टिंग अपलोड करायला मदत करतात आणि दुकानांना भेट देतात.",
  premium: "Premium ₹199 महिना: मोहर स्वतः फोन करून पुढचं पाऊल सांगेल, अनुभवी मार्गदर्शकांशी ओळख करून देईल, आणि साथी टास्क बुक करेल.",
  greeting: (c) => `नमस्कार${c.n ? " " + c.n : ""}! आज कशात मदत करू?`,
  postOnboardQuick: ["माझा नफा किती?", "FSSAI म्हणजे काय?", "Amazon Saheli बद्दल सांगा", "माझी कागदपत्रं कुठपर्यंत आली?"],
};

export const COPY: Record<Lang, Copy> = { hi, en, mr };

export const LANG_NAMES: Record<Lang, string> = { hi: "हिंदी", en: "English", mr: "मराठी" };

export const PATH_NAMES: Record<Lang, Record<GrowthPathId, string>> = {
  hi: { kirana: "kirana shelves", amazon: "Amazon Saheli", quick: "quick commerce", ondc: "ONDC", festive: "festive gifting" },
  en: { kirana: "kirana shelves", amazon: "Amazon Saheli", quick: "quick commerce", ondc: "ONDC", festive: "festive gifting" },
  mr: { kirana: "किराणा शेल्फ", amazon: "Amazon Saheli", quick: "क्विक कॉमर्स", ondc: "ONDC", festive: "सणासुदीचे गिफ्ट" },
};

export const ASK_ABOUT_PATH: Record<Lang, (name: string) => string> = {
  hi: (n) => `${n} ke baare mein samjhaiye`,
  en: (n) => `Tell me about ${n}`,
  mr: (n) => `${n} बद्दल समजावून सांगा`,
};
