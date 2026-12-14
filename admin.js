/* ==========================================================================
   V.H ENGINEERING — Private Admin Portal (SHA-256 + Salt, Lockout, Auto-Lock)
   ========================================================================== */

const AUTH_STORAGE_KEY = "vh_cnc_admin_cred_v3";
const LOCK_STORAGE_KEY = "vh_cnc_admin_lock_v2";
const AUDIT_STORAGE_KEY = "vh_cnc_admin_audit_v2";
const SESSION_KEY = "vh_cnc_admin_session_v2";

// Precomputed salted SHA-256 digest (plaintext passcode never stored in source)
const DEFAULT_CRED = {
  salt: "cnc_salt_84f2",
  hash: "4a2d5003bf8b26eb86df0dc758f585205d75995d11dc9929734b5a48f62f8071",
};

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;
const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

let idleTimerId = null;
let sessionExpiry = 0;

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  initAdminLang();
  initLockoutDisplay();
  bindAuthHandlers();
  checkExistingSession();
  loadLiveWorkshopData(() => {
    if (isAuthenticated()) {
      populateSettingsForm();
      renderDashboardLists();
    }
  });
});

function initAdminLang() {
  const btn = document.getElementById("langToggle");
  const update = () => {
    const lang = getLang();
    document.documentElement.lang = lang;
    if (btn) btn.textContent = lang === "en" ? "සිං" : "EN";
  };
  update();
  btn?.addEventListener("click", () => {
    setLang(getLang() === "en" ? "si" : "en");
    update();
    if (isAuthenticated()) renderDashboardLists();
  });
}

async function sha256Hex(message) {
  if (window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(message);
    const buf = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return fallbackSha256(message);
}

function fallbackSha256(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = "";
  const words = [];
  const asciiBitLength = ascii.length * 8;
  let hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  ascii += "\x80";
  while ((ascii.length % 64) - 56) ascii += "\x00";
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash;
    hash = hash.slice(0, 8);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

function generateRandomSalt() {
  const arr = new Uint8Array(12);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function getStoredCredential() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return DEFAULT_CRED;
    const parsed = JSON.parse(raw);
    if (parsed?.salt && parsed?.hash) return parsed;
  } catch {
    // ignore
  }
  return DEFAULT_CRED;
}

function getLockState() {
  try {
    return JSON.parse(localStorage.getItem(LOCK_STORAGE_KEY) || '{"fails":0,"until":0}');
  } catch {
    return { fails: 0, until: 0 };
  }
}

function saveLockState(state) {
  localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(state));
}

function logSecurityEvent(msg) {
  try {
    const list = JSON.parse(localStorage.getItem(AUDIT_STORAGE_KEY) || "[]");
    list.unshift(`[${new Date().toLocaleString()}] ${msg}`);
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore
  }
}

function initLockoutDisplay() {
  setInterval(() => {
    const lock = getLockState();
    const loginMsg = document.getElementById("loginMsg");
    const submitBtn = document.getElementById("loginSubmitBtn");
    if (!loginMsg || !submitBtn) return;

    const rem = lock.until - Date.now();
    if (rem > 0) {
      submitBtn.disabled = true;
      loginMsg.className = "alert-msg error";
      loginMsg.textContent = `Too many failed attempts. Locked for ${Math.ceil(rem / 1000)}s.`;
    } else if (submitBtn.disabled) {
      submitBtn.disabled = false;
      loginMsg.textContent = "";
    }
  }, 500);
}

function isAuthenticated() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    return data?.active === true && Date.now() < data.expiresAt;
  } catch {
    return false;
  }
}

function startSession() {
  sessionExpiry = Date.now() + IDLE_TIMEOUT_MS;
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ token: generateRandomSalt(), active: true, expiresAt: sessionExpiry })
  );
  showDashboard();
}

function resetIdleTimer() {
  if (!isAuthenticated()) return;
  sessionExpiry = Date.now() + IDLE_TIMEOUT_MS;
  try {
    const raw = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
    raw.expiresAt = sessionExpiry;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(raw));
  } catch {
    // ignore
  }
}

function lockSession(reason = "Session locked.") {
  sessionStorage.removeItem(SESSION_KEY);
  clearInterval(idleTimerId);
  document.getElementById("authGate").style.display = "block";
  document.getElementById("adminDashboard").style.display = "none";
  const loginMsg = document.getElementById("loginMsg");
  if (loginMsg) {
    loginMsg.className = "alert-msg";
    loginMsg.textContent = reason;
  }
}

function checkExistingSession() {
  if (isAuthenticated()) showDashboard();
}

function bindAuthHandlers() {
  const loginForm = document.getElementById("loginForm");
  const passInput = document.getElementById("adminPassInput");
  const loginMsg = document.getElementById("loginMsg");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const lock = getLockState();
    if (Date.now() < lock.until) return;

    const entered = passInput.value;
    const cred = getStoredCredential();
    const digest = await sha256Hex(`${cred.salt}:${entered}`);

    if (constantTimeEqual(digest, cred.hash)) {
      saveLockState({ fails: 0, until: 0 });
      passInput.value = "";
      logSecurityEvent("Admin login succeeded");
      startSession();
    } else {
      const fails = (lock.fails || 0) + 1;
      const until = fails >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
      saveLockState({ fails: until ? 0 : fails, until });
      logSecurityEvent(`Failed login attempt (${fails}/${MAX_ATTEMPTS})`);
      loginMsg.className = "alert-msg error";
      loginMsg.textContent = until
        ? "Too many failed attempts. Locked for 60s."
        : `Invalid passcode (${fails}/${MAX_ATTEMPTS} attempts)`;
    }
  });

  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    logSecurityEvent("Admin signed out manually");
    lockSession("Signed out & locked safely.");
  });
}

function showDashboard() {
  document.getElementById("authGate").style.display = "none";
  document.getElementById("adminDashboard").style.display = "block";

  ["click", "keydown", "mousemove"].forEach((evt) => {
    document.addEventListener(evt, resetIdleTimer, { passive: true });
  });

  clearInterval(idleTimerId);
  idleTimerId = setInterval(() => {
    if (!isAuthenticated()) {
      logSecurityEvent("Session auto-locked after inactivity");
      lockSession("Auto-locked due to inactivity.");
      return;
    }
    const remSec = Math.max(0, Math.floor((sessionExpiry - Date.now()) / 1000));
    const min = String(Math.floor(remSec / 60)).padStart(2, "0");
    const sec = String(remSec % 60).padStart(2, "0");
    const el = document.getElementById("sessionTimer");
    if (el) el.textContent = `Auto-lock: ${min}:${sec}`;
  }, 1000);

  populateSettingsForm();
  renderDashboardLists();
  bindDashboardForms();
}

let formsBound = false;
function bindDashboardForms() {
  if (formsBound) return;
  formsBound = true;

  document.getElementById("settingsForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = getWorkshopData();
    data.settings = {
      nameEn: document.getElementById("setNameEn").value.trim(),
      nameSi: document.getElementById("setNameSi").value.trim(),
      phone: document.getElementById("setPhone").value.trim(),
      whatsapp: document.getElementById("setWhatsapp").value.replace(/\D/g, ""),
      locationEn: document.getElementById("setLocEn").value.trim(),
      locationSi: document.getElementById("setLocSi").value.trim(),
      hoursEn: document.getElementById("setHoursEn").value.trim(),
      hoursSi: document.getElementById("setHoursSi").value.trim(),
    };
    saveWorkshopData(data);
    logSecurityEvent("Updated workshop details");
    const msg = document.getElementById("settingsMsg");
    msg.className = "alert-msg ok";
    msg.textContent = "✓ Saved! Refresh storefront to verify.";
    renderAuditLog();
  });

  document.getElementById("passChangeForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const curr = document.getElementById("currPass").value;
    const next = document.getElementById("newPass").value;
    const conf = document.getElementById("confirmPass").value;
    const msg = document.getElementById("passMsg");

    const cred = getStoredCredential();
    const currDigest = await sha256Hex(`${cred.salt}:${curr}`);
    if (!constantTimeEqual(currDigest, cred.hash)) {
      msg.className = "alert-msg error";
      msg.textContent = "Current passcode is incorrect.";
      return;
    }
    if (next !== conf) {
      msg.className = "alert-msg error";
      msg.textContent = "New passcodes do not match.";
      return;
    }
    const strong = next.length >= 8 && /[A-Za-z]/.test(next) && /[\d!@#$%^&*]/.test(next);
    if (!strong) {
      msg.className = "alert-msg error";
      msg.textContent = "Must be 8+ chars with letters and numbers/symbols.";
      return;
    }

    const newSalt = generateRandomSalt();
    const newHash = await sha256Hex(`${newSalt}:${next}`);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ salt: newSalt, hash: newHash }));
    e.target.reset();
    logSecurityEvent("Admin passcode rotated (new random salt)");
    msg.className = "alert-msg ok";
    msg.textContent = "✓ Passcode updated with new SHA-256 salt!";
    renderAuditLog();
  });

  document.getElementById("addMaterialForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = getWorkshopData();
    data.materials.push({
      id: "mat_" + Date.now(),
      tag: document.getElementById("matTag").value.trim().toUpperCase(),
      thickness: document.getElementById("matThick").value.trim(),
      titleEn: document.getElementById("matTitleEn").value.trim(),
      titleSi: document.getElementById("matTitleSi").value.trim(),
      descEn: document.getElementById("matDescEn").value.trim(),
      descSi: document.getElementById("matDescSi").value.trim(),
      visible: true,
    });
    saveWorkshopData(data);
    e.target.reset();
    logSecurityEvent("Added CNC material");
    renderDashboardLists();
  });

  let editingDesignIndex = -1;
  const resetDesignForm = () => {
    editingDesignIndex = -1;
    document.getElementById("addDesignForm")?.reset();
    document.getElementById("desImg").value = "assets/cnc-wood-door.jpg";
    document.getElementById("desPreviewImg").src = "assets/cnc-wood-door.jpg";
    document.getElementById("desUploadStatus").textContent = "Using preset / URL";
    document.getElementById("desPrice").value = "15000";
    const subBtn = document.getElementById("desSubmitBtn");
    const canBtn = document.getElementById("desCancelEditBtn");
    if (subBtn) subBtn.textContent = "+ Add Design";
    if (canBtn) canBtn.style.display = "none";
  };

  document.getElementById("desCancelEditBtn")?.addEventListener("click", resetDesignForm);

  window.addEventListener("vh-edit-design", (e) => {
    const idx = Number(e.detail);
    const des = getWorkshopData().designs[idx];
    if (!des) return;
    editingDesignIndex = idx;
    document.getElementById("desCode").value = des.code || "";
    document.getElementById("desCat").value = des.cat || "door";
    document.getElementById("desCompat").value = des.compat || "";
    document.getElementById("desImg").value = des.img || "assets/cnc-wood-door.jpg";
    document.getElementById("desPreviewImg").src = des.img || "assets/cnc-wood-door.jpg";
    document.getElementById("desUploadStatus").textContent = des.img?.startsWith("data:image/") ? "Custom photo loaded" : "Using preset / URL";
    document.getElementById("desTitleEn").value = des.titleEn || "";
    document.getElementById("desTitleSi").value = des.titleSi || "";
    document.getElementById("desPrice").value = String(des.priceLkr ?? 0);
    document.getElementById("desDescEn").value = des.descEn || "";
    document.getElementById("desDescSi").value = des.descSi || "";
    const subBtn = document.getElementById("desSubmitBtn");
    const canBtn = document.getElementById("desCancelEditBtn");
    if (subBtn) subBtn.textContent = "✓ Save Design Changes";
    if (canBtn) canBtn.style.display = "inline-flex";
    document.getElementById("addDesignForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("addDesignForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const imgSrc = sanitizeImgSrc(document.getElementById("desImg").value) || "assets/cnc-wood-door.jpg";
    const data = getWorkshopData();
    const entry = {
      id: editingDesignIndex >= 0 ? data.designs[editingDesignIndex].id : "des_" + Date.now(),
      code: document.getElementById("desCode").value.trim().toUpperCase(),
      cat: document.getElementById("desCat").value,
      compat: document.getElementById("desCompat").value.trim(),
      img: imgSrc,
      titleEn: document.getElementById("desTitleEn").value.trim(),
      titleSi: document.getElementById("desTitleSi").value.trim(),
      descEn: document.getElementById("desDescEn").value.trim(),
      descSi: document.getElementById("desDescSi").value.trim(),
      priceLkr: Math.max(0, Number(document.getElementById("desPrice").value || 0)),
      visible: editingDesignIndex >= 0 ? data.designs[editingDesignIndex].visible !== false : true,
    };

    if (editingDesignIndex >= 0 && data.designs[editingDesignIndex]) {
      data.designs[editingDesignIndex] = entry;
      logSecurityEvent(`Updated CNC design: ${entry.code}`);
    } else {
      data.designs.push(entry);
      logSecurityEvent(`Added CNC design: ${entry.code}`);
    }
    saveWorkshopData(data);
    resetDesignForm();
    renderDashboardLists();
  });

  document.getElementById("addHeroPhotoForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const imgSrc = sanitizeImgSrc(document.getElementById("heroPhotoUrl").value) || "assets/cnc-wood-router.jpg";
    const label = document.getElementById("heroPhotoLabel").value.trim().toUpperCase();
    const data = getWorkshopData();
    data.heroSlides.push({
      id: "hero_" + Date.now(),
      img: imgSrc,
      label,
      visible: true,
    });
    saveWorkshopData(data);
    e.target.reset();
    document.getElementById("heroPhotoUrl").value = "assets/cnc-wood-router.jpg";
    document.getElementById("heroPreviewImg").src = "assets/cnc-wood-router.jpg";
    document.getElementById("heroUploadStatus").textContent = "Using preset / URL";
    logSecurityEvent("Added Hero rotating photo");
    renderDashboardLists();
  });

  document.getElementById("addShopForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const imgSrc = sanitizeImgSrc(document.getElementById("shopImg").value) || "assets/cnc-shop-items.jpg";
    const data = getWorkshopData();
    data.shop.push({
      id: "shop_" + Date.now(),
      cat: document.getElementById("shopCat").value,
      img: imgSrc,
      titleEn: document.getElementById("shopTitleEn").value.trim(),
      titleSi: document.getElementById("shopTitleSi").value.trim(),
      specEn: document.getElementById("shopSpecEn").value.trim(),
      specSi: document.getElementById("shopSpecSi").value.trim(),
      priceLkr: Number(document.getElementById("shopPrice").value || 0),
      visible: true,
    });
    saveWorkshopData(data);
    e.target.reset();
    document.getElementById("shopImg").value = "assets/cnc-shop-items.jpg";
    document.getElementById("shopPreviewImg").src = "assets/cnc-shop-items.jpg";
    document.getElementById("shopUploadStatus").textContent = "Using preset / URL";
    logSecurityEvent("Added shop product");
    renderDashboardLists();
  });

  bindPhotoPicker("desFileUpload", "desImg", "desPreviewImg", "desUploadStatus");
  bindPhotoPicker("heroFileUpload", "heroPhotoUrl", "heroPreviewImg", "heroUploadStatus");
  bindPhotoPicker("shopFileUpload", "shopImg", "shopPreviewImg", "shopUploadStatus");
  bindPhotoPicker("quickPhotoFile", "quickPhotoData", "quickPhotoPreview", "quickPhotoStatus");

  const quickTargetEl = document.getElementById("quickPhotoTarget");
  const quickPriceField = document.getElementById("quickPriceField");
  const quickDescField = document.getElementById("quickDescField");
  const syncQuickFields = () => {
    const val = quickTargetEl?.value || "design";
    const isHero = val === "hero";
    if (quickPriceField) quickPriceField.style.display = isHero ? "none" : "flex";
    if (quickDescField) quickDescField.style.display = isHero ? "none" : "flex";
  };
  syncQuickFields();
  quickTargetEl?.addEventListener("change", syncQuickFields);

  document.getElementById("quickPhotoForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const target = quickTargetEl?.value || "design";
    const title = document.getElementById("quickPhotoTitle").value.trim();
    const desc = (document.getElementById("quickPhotoDesc")?.value || "").trim();
    const imgSrc = sanitizeImgSrc(document.getElementById("quickPhotoData").value) || "assets/cnc-wood-router.jpg";
    const price = Math.max(0, Number(document.getElementById("quickPhotoPrice")?.value || 0));
    const data = getWorkshopData();

    if (target === "hero") {
      data.heroSlides.push({ id: "hero_" + Date.now(), img: imgSrc, label: title.toUpperCase(), visible: true });
    } else if (target === "design") {
      const code = `VH-D${String(data.designs.length + 1).padStart(2, "0")}`;
      data.designs.push({
        id: "des_" + Date.now(),
        code,
        cat: "door",
        compat: "Wood / MDF / Eco Board",
        img: imgSrc,
        titleEn: title,
        titleSi: title,
        descEn: desc || "Custom CNC design pattern by V.H ENGINEERING.",
        descSi: desc || "V.H ENGINEERING වෙතින් CNC මෝස්තරය.",
        priceLkr: price,
        visible: true,
      });
    } else {
      data.shop.push({
        id: "shop_" + Date.now(),
        cat: "wood",
        img: imgSrc,
        titleEn: title,
        titleSi: title,
        specEn: desc || "Custom CNC Work • Ready to Order",
        specSi: desc || "CNC නිෂ්පාදනය • ඇණවුම් කළ හැක",
        priceLkr: price,
        visible: true,
      });
    }

    saveWorkshopData(data);
    e.target.reset();
    document.getElementById("quickPhotoData").value = "assets/cnc-wood-router.jpg";
    document.getElementById("quickPhotoPreview").src = "assets/cnc-wood-router.jpg";
    document.getElementById("quickPhotoStatus").textContent = "Select any JPG / PNG photo";
    document.getElementById("quickPhotoPrice").value = "15000";
    syncQuickFields();
    const msg = document.getElementById("quickPhotoMsg");
    if (msg) {
      msg.className = "alert-msg ok";
      msg.textContent = `✓ Added "${title}"! Preview on site or click Publish Live.`;
    }
    logSecurityEvent(`Quick-added photo to ${target}: ${title}`);
    renderDashboardLists();
  });

  const GH_TOKEN_KEY = "vh_cnc_gh_token_v1";
  const tokenInput = document.getElementById("ghPublishToken");
  if (tokenInput) tokenInput.value = localStorage.getItem(GH_TOKEN_KEY) || "";

  document.getElementById("clearTokenBtn")?.addEventListener("click", () => {
    localStorage.removeItem(GH_TOKEN_KEY);
    if (tokenInput) tokenInput.value = "";
    const msg = document.getElementById("publishMsg");
    if (msg) {
      msg.className = "alert-msg";
      msg.textContent = "Saved token cleared from this browser.";
    }
  });

  document.getElementById("downloadDataJsonBtn")?.addEventListener("click", () => {
    const json = JSON.stringify(getWorkshopData(), null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("publishLiveBtn")?.addEventListener("click", async () => {
    const msg = document.getElementById("publishMsg");
    const token = (tokenInput?.value || "").trim();
    if (!token) {
      if (msg) {
        msg.className = "alert-msg error";
        msg.textContent = "Paste your GitHub token first (or use Download data.json).";
      }
      tokenInput?.focus();
      return;
    }
    localStorage.setItem(GH_TOKEN_KEY, token);
    if (msg) {
      msg.className = "alert-msg";
      msg.textContent = "Publishing data.json to GitHub Pages...";
    }

    try {
      const apiUrl = "https://api.github.com/repos/vhengineering7-lgtm/VHenginaring./contents/data.json";
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      };
      let sha = undefined;
      const getRes = await fetch(`${apiUrl}?ref=main`, { headers });
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta.sha;
      }
      const jsonText = JSON.stringify(getWorkshopData(), null, 2);
      const utf8Bytes = new TextEncoder().encode(jsonText);
      let bin = "";
      utf8Bytes.forEach((b) => { bin += String.fromCharCode(b); });
      const contentB64 = btoa(bin);

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Publish workshop photos and catalog updates from Admin",
          content: contentB64,
          branch: "main",
          ...(sha ? { sha } : {}),
        }),
      });
      if (!putRes.ok) {
        const err = await putRes.json().catch(() => ({}));
        throw new Error(err.message || `HTTP ${putRes.status}`);
      }
      markWorkshopDraft(false);
      logSecurityEvent("Published live data.json to GitHub Pages");
      renderAuditLog();
      if (msg) {
        msg.className = "alert-msg ok";
        msg.textContent = "✓ Published live! All customers will see updates within ~30–60s.";
      }
    } catch (err) {
      if (msg) {
        msg.className = "alert-msg error";
        msg.textContent = `Publish failed: ${err.message}`;
      }
    }
  });

  document.getElementById("exportDataBtn")?.addEventListener("click", () => {
    const json = JSON.stringify(getWorkshopData(), null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vh-engineering-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logSecurityEvent("Exported workshop JSON backup");
    renderAuditLog();
  });

  document.getElementById("importDataInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") throw new Error("Invalid file");
      saveWorkshopData({
        settings: { ...DEFAULT_WORKSHOP_DATA.settings, ...(parsed.settings || {}) },
        materials: Array.isArray(parsed.materials) ? parsed.materials : DEFAULT_WORKSHOP_DATA.materials,
        designs: Array.isArray(parsed.designs) ? parsed.designs : DEFAULT_WORKSHOP_DATA.designs,
        shop: Array.isArray(parsed.shop) ? parsed.shop : DEFAULT_WORKSHOP_DATA.shop,
        heroSlides: Array.isArray(parsed.heroSlides) ? parsed.heroSlides : DEFAULT_WORKSHOP_DATA.heroSlides,
      });
      populateSettingsForm();
      renderDashboardLists();
      logSecurityEvent("Imported workshop JSON backup");
    } catch {
      alert("Invalid backup JSON file.");
    } finally {
      e.target.value = "";
    }
  });

  document.getElementById("resetDataBtn")?.addEventListener("click", () => {
    saveWorkshopData(structuredClone(DEFAULT_WORKSHOP_DATA), false);
    markWorkshopDraft(false);
    logSecurityEvent("Factory reset workshop data");
    populateSettingsForm();
    renderDashboardLists();
  });
}

function sanitizeImgSrc(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.startsWith("assets/") || s.startsWith("https://") || s.startsWith("http://") || s.startsWith("data:image/")) {
    return s;
  }
  return "";
}

function compressImageFile(file, maxW = 1100, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function bindPhotoPicker(fileInputId, urlInputId, previewImgId, statusId) {
  const fileEl = document.getElementById(fileInputId);
  const urlEl = document.getElementById(urlInputId);
  const prevEl = document.getElementById(previewImgId);
  const statusEl = document.getElementById(statusId);

  urlEl?.addEventListener("input", () => {
    const clean = sanitizeImgSrc(urlEl.value);
    if (clean && prevEl) prevEl.src = clean;
    if (statusEl) statusEl.textContent = clean.startsWith("data:image/") ? "Custom photo ready" : "Using preset / URL";
  });

  fileEl?.addEventListener("change", async () => {
    const file = fileEl.files?.[0];
    if (!file) return;
    if (statusEl) statusEl.textContent = "Compressing photo...";
    try {
      const dataUrl = await compressImageFile(file);
      if (urlEl) urlEl.value = dataUrl;
      if (prevEl) prevEl.src = dataUrl;
      if (statusEl) statusEl.textContent = `✓ Ready (${Math.round(dataUrl.length / 1024)} KB)`;
    } catch {
      if (statusEl) statusEl.textContent = "Could not load image";
    } finally {
      fileEl.value = "";
    }
  });
}

function populateSettingsForm() {
  const s = getWorkshopData().settings;
  document.getElementById("setNameEn").value = s.nameEn;
  document.getElementById("setNameSi").value = s.nameSi;
  document.getElementById("setPhone").value = s.phone;
  document.getElementById("setWhatsapp").value = s.whatsapp;
  document.getElementById("setLocEn").value = s.locationEn;
  document.getElementById("setLocSi").value = s.locationSi;
  document.getElementById("setHoursEn").value = s.hoursEn;
  document.getElementById("setHoursSi").value = s.hoursSi;
}

function createAdminRow(titleText, subText, isVisible, onToggle, onDelete, thumbSrc = null, onChangePhoto = null, onEdit = null) {
  const row = document.createElement("div");
  row.className = "admin-item";

  const left = document.createElement("div");
  left.style.display = "flex";
  left.style.alignItems = "center";
  left.style.gap = "0.7rem";
  left.style.minWidth = "0";

  if (thumbSrc) {
    const thumb = document.createElement("img");
    thumb.src = thumbSrc;
    thumb.alt = titleText;
    thumb.className = "admin-row-thumb";
    left.appendChild(thumb);
  }

  const info = document.createElement("div");
  info.className = "admin-item-info";
  const strong = document.createElement("strong");
  strong.textContent = titleText;
  const span = document.createElement("span");
  span.textContent = subText;
  info.append(strong, span);
  left.appendChild(info);

  const actions = document.createElement("div");
  actions.className = "admin-item-actions";

  if (onEdit) {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-ghost btn-sm";
    editBtn.textContent = "✏️ Edit";
    editBtn.addEventListener("click", onEdit);
    actions.appendChild(editBtn);
  }

  if (onChangePhoto) {
    const photoBtn = document.createElement("button");
    photoBtn.type = "button";
    photoBtn.className = "btn btn-secondary btn-sm";
    photoBtn.textContent = "📷 Photo";
    photoBtn.addEventListener("click", onChangePhoto);
    actions.appendChild(photoBtn);
  }

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "btn btn-ghost btn-sm";
  toggleBtn.textContent = isVisible ? "Hide" : "Show";
  toggleBtn.addEventListener("click", onToggle);

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "btn btn-danger btn-sm";
  delBtn.textContent = "Delete";
  delBtn.addEventListener("click", onDelete);

  actions.append(toggleBtn, delBtn);
  row.append(left, actions);
  return row;
}

function triggerPhotoSwap(onNewSrc) {
  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = "image/*";
  picker.addEventListener("change", async () => {
    const file = picker.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      onNewSrc(dataUrl);
    } catch {
      alert("Could not process image.");
    }
  });
  picker.click();
}

function renderDashboardLists() {
  const data = getWorkshopData();
  const lang = getLang();

  // Materials
  const matList = document.getElementById("adminMaterialsList");
  matList.innerHTML = "";
  data.materials.forEach((m, idx) => {
    matList.appendChild(
      createAdminRow(
        `${m.tag} — ${lang === "si" ? m.titleSi : m.titleEn}`,
        `${m.thickness} • ${m.visible !== false ? "Visible" : "Hidden"}`,
        m.visible !== false,
        () => {
          const d = getWorkshopData();
          d.materials[idx].visible = d.materials[idx].visible === false;
          saveWorkshopData(d);
          renderDashboardLists();
        },
        () => {
          const d = getWorkshopData();
          d.materials.splice(idx, 1);
          saveWorkshopData(d);
          logSecurityEvent(`Deleted material: ${m.tag}`);
          renderDashboardLists();
        }
      )
    );
  });

  // Designs
  const desList = document.getElementById("adminDesignsList");
  desList.innerHTML = "";
  data.designs.forEach((des, idx) => {
    const priceTxt = Number(des.priceLkr || 0) > 0 ? `LKR ${Number(des.priceLkr).toLocaleString()}` : "Custom Quote";
    desList.appendChild(
      createAdminRow(
        `${des.code} — ${lang === "si" ? des.titleSi : des.titleEn}`,
        `${priceTxt} • ${des.compat} • ${des.visible !== false ? "Visible" : "Hidden"}`,
        des.visible !== false,
        () => {
          const d = getWorkshopData();
          d.designs[idx].visible = d.designs[idx].visible === false;
          saveWorkshopData(d);
          renderDashboardLists();
        },
        () => {
          const d = getWorkshopData();
          d.designs.splice(idx, 1);
          saveWorkshopData(d);
          logSecurityEvent(`Deleted design: ${des.code}`);
          renderDashboardLists();
        },
        des.img,
        () => {
          triggerPhotoSwap((newSrc) => {
            const d = getWorkshopData();
            d.designs[idx].img = newSrc;
            saveWorkshopData(d);
            logSecurityEvent(`Updated photo for design: ${des.code}`);
            renderDashboardLists();
          });
        },
        () => {
          window.dispatchEvent(new CustomEvent("vh-edit-design", { detail: idx }));
        }
      )
    );
  });

  // Hero Rotating Photos
  const heroList = document.getElementById("adminHeroList");
  if (heroList) {
    heroList.innerHTML = "";
    data.heroSlides.forEach((slide, idx) => {
      heroList.appendChild(
        createAdminRow(
          slide.label,
          slide.visible !== false ? "Visible on Home" : "Hidden",
          slide.visible !== false,
          () => {
            const d = getWorkshopData();
            d.heroSlides[idx].visible = d.heroSlides[idx].visible === false;
            saveWorkshopData(d);
            renderDashboardLists();
          },
          () => {
            const d = getWorkshopData();
            d.heroSlides.splice(idx, 1);
            saveWorkshopData(d);
            logSecurityEvent(`Deleted Hero photo: ${slide.label}`);
            renderDashboardLists();
          },
          slide.img,
          () => {
            triggerPhotoSwap((newSrc) => {
              const d = getWorkshopData();
              d.heroSlides[idx].img = newSrc;
              saveWorkshopData(d);
              logSecurityEvent(`Updated Hero photo: ${slide.label}`);
              renderDashboardLists();
            });
          }
        )
      );
    });
  }

  // Shop Products
  const shopList = document.getElementById("adminShopList");
  shopList.innerHTML = "";
  data.shop.forEach((item, idx) => {
    shopList.appendChild(
      createAdminRow(
        `${lang === "si" ? item.titleSi : item.titleEn}`,
        `LKR ${Number(item.priceLkr).toLocaleString()} • ${item.visible !== false ? "Visible" : "Hidden"}`,
        item.visible !== false,
        () => {
          const d = getWorkshopData();
          d.shop[idx].visible = d.shop[idx].visible === false;
          saveWorkshopData(d);
          renderDashboardLists();
        },
        () => {
          const d = getWorkshopData();
          d.shop.splice(idx, 1);
          saveWorkshopData(d);
          logSecurityEvent(`Deleted shop item: ${item.titleEn}`);
          renderDashboardLists();
        },
        item.img,
        () => {
          triggerPhotoSwap((newSrc) => {
            const d = getWorkshopData();
            d.shop[idx].img = newSrc;
            saveWorkshopData(d);
            logSecurityEvent(`Updated photo for shop item: ${item.titleEn}`);
            renderDashboardLists();
          });
        }
      )
    );
  });

  renderAuditLog();
}

function renderAuditLog() {
  const box = document.getElementById("auditLogList");
  if (!box) return;
  box.innerHTML = "";
  try {
    const logs = JSON.parse(localStorage.getItem(AUDIT_STORAGE_KEY) || "[]");
    logs.forEach((line) => {
      const div = document.createElement("div");
      div.textContent = line;
      box.appendChild(div);
    });
  } catch {
    // ignore
  }
}
