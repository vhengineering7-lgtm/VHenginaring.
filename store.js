/* ==========================================================================
   V.H ENGINEERING — Shared Store, Bilingual Dictionary (EN Default / SI), Theme
   ========================================================================== */

const CNC_STORAGE_KEY = "vh_cnc_workshop_v2";
const CNC_LANG_KEY = "vh_cnc_lang_v2";
const CNC_THEME_KEY = "vh_cnc_theme_v4";

const DEFAULT_WORKSHOP_DATA = {
  settings: {
    nameEn: "V.H ENGINEERING",
    nameSi: "V.H ENGINEERING",
    phone: "077 329 2403",
    whatsapp: "94773292403",
    locationEn: "26 Narahenpita - Nawala Rd, Colombo 11222",
    locationSi: "26 නාරාහේන්පිට - නාවල පාර, කොළඹ 11222",
    hoursEn: "Mon – Sat: 8:30 AM – 6:30 PM",
    hoursSi: "සඳුදා – සෙනසුරාදා: පෙ.ව. 8.30 – ප.ව. 6.30",
  },
  materials: [
    {
      id: "wood",
      tag: "WOOD",
      titleEn: "Solid Wood & Timber CNC",
      titleSi: "ලී කැටයම් සහ කැපුම් (Wood)",
      descEn: "2D/3D relief carving, door designs, wall art, and precision routing on teak, mahogany, nadun, and hardwood.",
      descSi: "තේක්ක, මහෝගනී, නැදුන් ඇතුළු දැව වර්ගවල 2D/3D කැටයම්, දොර මෝස්තර සහ පුවරු කැපීම.",
      thickness: "3mm – 75mm",
      visible: true,
    },
    {
      id: "ecoboard",
      tag: "ECO BOARD",
      titleEn: "PVC / WPC Eco Board",
      titleSi: "ඉකෝ බෝඩ් (Eco Board)",
      descEn: "Waterproof WPC/PVC Eco Board jali fretwork, room partitions, ceiling grilles, and vanity cabinet cutouts.",
      descSi: "ජලයට ඔරොත්තු දෙන Eco Board ජාලි (Jali), කාමර වෙන්කරන පුවරු සහ කැබිනට් කැපීම.",
      thickness: "5mm – 25mm",
      visible: true,
    },
    {
      id: "cladding",
      tag: "CLADDING",
      titleEn: "ACP Cladding & V-Grooving",
      titleSi: "ක්ලැඩින් කැපුම් (Cladding)",
      descEn: "Precision V-grooving, folding slots, and custom architectural facade shapes on Aluminium Composite Panels.",
      descSi: "ගොඩනැගිලි ඉදිරිපස අලංකරණය සඳහා Aluminium Composite Cladding V-Grooving සහ හැඩතල කැපීම.",
      thickness: "3mm – 6mm",
      visible: true,
    },
    {
      id: "mdf",
      tag: "MDF BOARD",
      titleEn: "MDF Lattice & 3D Panels",
      titleSi: "MDF බෝඩ් (MDF Board)",
      descEn: "Smooth, crisp routing for decorative wall panels, ceiling jali, speaker enclosures, and custom furniture fronts.",
      descSi: "බිත්ති සැරසිලි, සිවිලිම් මෝස්තර, ස්පීකර් පෙට්ටි සහ අලංකාර MDF ජාලි පුවරු කැපීම.",
      thickness: "3mm – 30mm",
      visible: true,
    },
    {
      id: "acrylic",
      tag: "ACRYLIC",
      titleEn: "Acrylic Signage & 3D Letters",
      titleSi: "ඇක්‍රිලික් කැපුම් (Acrylic)",
      descEn: "Clean CNC routing and engraving for illuminated shop nameboards, 3D sign letters, awards, and display stands.",
      descSi: "වෙළඳ නාම පුවරු, 3D අකුරු, Light Box සහ Display Stand සඳහා පිරිසිදු Acrylic කැපීම්.",
      thickness: "2mm – 20mm",
      visible: true,
    },
  ],
  designs: [
    {
      id: "d1",
      code: "VH-D01",
      cat: "door",
      img: "assets/cnc-wood-door.jpg",
      titleEn: "Royal Teak Floral Door Relief",
      titleSi: "තේක්ක මල් 3D දොර කැටයම",
      compat: "Wood / MDF",
      descEn: "Deep 3D relief floral & border carving designed for main entrance doors and luxury interior panels.",
      descSi": "ප්‍රධාන දොරවල් සහ අලංකාර පුවරු සඳහා 3D මල් කැටයම් මෝස්තරය.",
      priceLkr: 18500,
      visible: true,
    },
    {
      id: "d2",
      code: "VH-D02",
      cat: "jali",
      img: "assets/cnc-wood-router.jpg",
      titleEn: "Modern Geometric Jali Lattice",
      titleSi: "නවීන ජ්‍යාමිතික ජාලි මෝස්තරය",
      compat: "Eco Board / MDF / Wood",
      descEn: "Precision interlocking lattice grille ideal for stairways, living room dividers, and ceiling drops.",
      descSi: "පඩිපෙළ, සාලය වෙන්කිරීම සහ සිවිලිම් සඳහා ජාලි මෝස්තරය.",
      priceLkr: 9500,
      visible: true,
    },
    {
      id: "d3",
      code: "VH-D03",
      cat: "panel",
      img: "assets/cnc-materials-sheet.jpg",
      titleEn: "Architectural Wave & Fluted Panel",
      titleSi: "3D රැළි සහ Fluted බිත්ති පැනලය",
      compat: "MDF / Wood / Eco Board",
      descEn: "Seamless repeating 3D textured wave groove pattern for TV feature walls and reception desks.",
      descSi: "TV බිත්ති සහ Reception සඳහා 3D රැළි මෝස්තර බිත්ති පැනලය.",
      priceLkr: 12000,
      visible: true,
    },
    {
      id: "d4",
      code: "VH-D04",
      cat: "signage",
      img: "assets/cnc-acrylic-cladding.jpg",
      titleEn: "3D Illuminated Acrylic & ACP Signage",
      titleSi: "3D ඇක්‍රිලික් සහ Cladding නාම පුවරු",
      compat: "Acrylic / Cladding",
      descEn: "Custom beveled 3D shop lettering paired with V-grooved aluminum composite backing boards.",
      descSi: "වෙළඳ නාම පුවරු සඳහා 3D Acrylic අකුරු සහ ACP Cladding පසුබිම්.",
      priceLkr: 22000,
      visible: true,
    },
  ],
  shop: [
    {
      id: "s1",
      cat: "wood",
      img: "assets/cnc-wood-door.jpg",
      titleEn: "CNC Carved Teak Door Panel (32 × 80 in)",
      titleSi: "CNC කැටයම් කළ තේක්ක දොර පැනලය",
      specEn: "Solid Teak • 35mm Thick • Ready to Polish",
      specSi: "තේක්ක ලී • 35mm ඝනකම",
      priceLkr: 48500,
      visible: true,
    },
    {
      id: "s2",
      cat: "sheet",
      img: "assets/cnc-shop-items.jpg",
      titleEn: "Eco Board Jali Partition Screen (4 × 8 ft)",
      titleSi: "Eco Board ජාලි Partition පුවරුව (4 × 8 ft)",
      specEn: "12mm Waterproof WPC • Custom Pattern",
      specSi: "12mm ජලයට ඔරොත්තු දෙන WPC",
      priceLkr: 16500,
      visible: true,
    },
    {
      id: "s3",
      cat: "sheet",
      img: "assets/cnc-wood-router.jpg",
      titleEn: "MDF Decorative Wall Lattice (4 × 4 ft)",
      titleSi: "MDF බිත්ති සැරසිලි ජාලි පුවරුව (4 × 4 ft)",
      specEn: "9mm High-Density MDF • Smooth Edges",
      specSi: "9mm MDF • සුමට නිමාව",
      priceLkr: 7800,
      visible: true,
    },
    {
      id: "s4",
      cat: "acrylic",
      img: "assets/cnc-acrylic-cladding.jpg",
      titleEn: "Custom 3D Acrylic Shop Nameboard",
      titleSi: "3D ඇක්‍රිලික් වෙළඳ නාම පුවරුව",
      specEn: "5mm Cast Acrylic + ACP Backing • LED Ready",
      specSi: "5mm Acrylic + ACP පසුබිම",
      priceLkr: 24000,
      visible: true,
    },
    {
      id: "s5",
      cat: "sheet",
      img: "assets/cnc-materials-sheet.jpg",
      titleEn: "ACP Cladding V-Grooved Box Panel",
      titleSi: "ACP Cladding V-Groove කළ පැනලය",
      specEn: "4mm PVDF Cladding • Custom Fold Size",
      specSi: "4mm Cladding • අවශ්‍ය ප්‍රමාණයට",
      priceLkr: 11200,
      visible: true,
    },
    {
      id: "s6",
      cat: "wood",
      img: "assets/cnc-shop-items.jpg",
      titleEn: "3D Carved Wooden Wall Plaque / Gift Art",
      titleSi: "3D කැටයම් ලී බිත්ති සැරසිල්ල",
      specEn: "20mm Natural Timber • Matte Finish",
      specSi: "20mm ස්වභාවික ලී • Matte නිමාව",
      priceLkr: 6500,
      visible: true,
    },
  ],
  heroSlides: [
    { id: "h1", img: "assets/cnc-wood-router.jpg", label: "LIVE CNC WOODWORKING • 3D JALI", visible: true },
    { id: "h2", img: "assets/cnc-wood-door.jpg", label: "TEAK DOOR 3D FLORAL RELIEF", visible: true },
    { id: "h3", img: "assets/cnc-materials-sheet.jpg", label: "5 MATERIAL SAMPLES • SHEET CNC", visible: true },
    { id: "h4", img: "assets/cnc-acrylic-cladding.jpg", label: "ACRYLIC LETTERS & ACP CLADDING", visible: true },
    { id: "h5", img: "assets/cnc-shop-items.jpg", label: "FINISHED CNC WORKSHOP DISPLAY", visible: true },
  ],
};

function getWorkshopData() {
  try {
    const raw = localStorage.getItem(CNC_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_WORKSHOP_DATA);
    const parsed = JSON.parse(raw);
    return {
      settings: { ...DEFAULT_WORKSHOP_DATA.settings, ...(parsed.settings || {}) },
      materials: Array.isArray(parsed.materials) ? parsed.materials : structuredClone(DEFAULT_WORKSHOP_DATA.materials),
      designs: Array.isArray(parsed.designs) ? parsed.designs : structuredClone(DEFAULT_WORKSHOP_DATA.designs),
      shop: Array.isArray(parsed.shop) ? parsed.shop : structuredClone(DEFAULT_WORKSHOP_DATA.shop),
      heroSlides: Array.isArray(parsed.heroSlides) ? parsed.heroSlides : structuredClone(DEFAULT_WORKSHOP_DATA.heroSlides),
    };
  } catch {
    return structuredClone(DEFAULT_WORKSHOP_DATA);
  }
}

const CNC_DRAFT_KEY = "vh_cnc_has_draft_v2";

function markWorkshopDraft(isDraft) {
  if (isDraft) localStorage.setItem(CNC_DRAFT_KEY, "1");
  else localStorage.removeItem(CNC_DRAFT_KEY);
}

function hasWorkshopDraft() {
  return localStorage.getItem(CNC_DRAFT_KEY) === "1";
}

function saveWorkshopData(data, isDraft = true) {
  localStorage.setItem(CNC_STORAGE_KEY, JSON.stringify(data));
  if (isDraft) markWorkshopDraft(true);
}

async function loadLiveWorkshopData(onLoaded) {
  if (location.protocol !== "http:" && location.protocol !== "https:") return;
  if (hasWorkshopDraft()) return;
  try {
    const res = await fetch(`data.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    const parsed = await res.json();
    if (!parsed || typeof parsed !== "object") return;
    const normalized = {
      settings: { ...DEFAULT_WORKSHOP_DATA.settings, ...(parsed.settings || {}) },
      materials: Array.isArray(parsed.materials) ? parsed.materials : structuredClone(DEFAULT_WORKSHOP_DATA.materials),
      designs: Array.isArray(parsed.designs) ? parsed.designs : structuredClone(DEFAULT_WORKSHOP_DATA.designs),
      shop: Array.isArray(parsed.shop) ? parsed.shop : structuredClone(DEFAULT_WORKSHOP_DATA.shop),
      heroSlides: Array.isArray(parsed.heroSlides) ? parsed.heroSlides : structuredClone(DEFAULT_WORKSHOP_DATA.heroSlides),
    };
    localStorage.setItem(CNC_STORAGE_KEY, JSON.stringify(normalized));
    if (typeof onLoaded === "function") onLoaded(normalized);
  } catch {
    // Offline or local file fallback
  }
}

function getLang() {
  return localStorage.getItem(CNC_LANG_KEY) === "si" ? "si" : "en";
}

function setLang(lang) {
  const l = lang === "si" ? "si" : "en";
  localStorage.setItem(CNC_LANG_KEY, l);
  document.documentElement.lang = l;
}

function getTheme() {
  return localStorage.getItem(CNC_THEME_KEY) === "light" ? "light" : "dark";
}

function applyTheme(theme) {
  const t = theme === "light" ? "light" : "dark";
  localStorage.setItem(CNC_THEME_KEY, t);
  document.documentElement.setAttribute("data-theme", t);
  const btn = document.getElementById("themeToggle");
  if (btn) {
    btn.textContent = t === "light" ? "🌙" : "☀️";
    btn.setAttribute("aria-label", t === "light" ? "Switch to Dark Theme" : "Switch to Light Theme");
    btn.title = t === "light" ? "Dark Mode" : "Light Mode";
  }
}

function initThemeToggle() {
  applyTheme(getTheme());
  document.getElementById("themeToggle")?.addEventListener("click", () => {
    applyTheme(getTheme() === "light" ? "dark" : "light");
  });
}
