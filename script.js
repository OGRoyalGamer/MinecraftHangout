/* ==========================================================================
   MINECRAFTHANGOUT — MAIN WEBSITE SCRIPT (script.js)
   Firebase v10.12.2 Modular SDK | Vanilla JavaScript
   Safe Defer Icons | 20 Working Settings Features | Blue Tick Only | 9x XP
   ========================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  verifyBeforeUpdateEmail,
  updatePassword,
  deleteUser
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* ==========================================================================
   1. FIREBASE CONFIG & CONSTANTS
   ========================================================================== */
const firebaseConfig = {
  apiKey: "AIzaSyBfjZJPbDuH8Zay_kCufHherIGZQO-3h7s",
  authDomain: "minecrafthangout.firebaseapp.com",
  projectId: "minecrafthangout",
  storageBucket: "minecrafthangout.firebasestorage.app",
  messagingSenderId: "562545041004",
  appId: "1:562545041004:web:aaac70c33a5edd64530249",
  measurementId: "G-R6KRHR54SH"
};

const OWNER_EMAILS = [
  "rehan18122006@gmail.com",
  "mirzarehanbaig18122006@gmail.com"
];

const VALID_SECTIONS = [
  "home",
  "sociallinks",
  "mods",
  "pngs",
  "products",
  "polls",
  "community",
  "collections",
  "profile",
  "settings"
];

const MORE_NAV_SECTIONS = ["sociallinks", "polls", "collections", "settings"];

const DEFAULT_TAB_LABELS = {
  home: "Home",
  sociallinks: "Social Links",
  mods: "Mods",
  pngs: "Minecraft PNGs",
  products: "Products",
  polls: "Polls",
  community: "Community Post",
  collections: "Collections",
  settings: "Settings"
};

const DEFAULT_HOME_CFG = {
  homeHeroTitlePrefix: "Welcome to",
  homeHeroHighlight: "MinecraftHangout!",
  homeHeroSubtitle: "Explore • Download • Connect • Play",
  homeSearchPlaceholder: "Search for mods, PNGs, products, posts...",
  homeHeroBg: "",
  homeHeroOverlay: 0.65,
  homeCat1Title: "Mods",
  homeCat1Sub: "Java & Bedrock",
  homeCat2Title: "PNGs",
  homeCat2Sub: "Minecraft Art",
  homeCat3Title: "Products",
  homeCat3Sub: "Gaming Gear",
  homeCat4Title: "Community",
  homeCat4Sub: "Join the Hangout",
  homeCat5Title: "Polls & Events",
  homeCat5Sub: "Be a Part",
  homeCol1Heading: "Featured Resources",
  homeCol2Heading: "Trending Mods",
  homeCol3Heading: "Featured Products"
};

const DEFAULT_PRODUCTS_HERO = {
  productsHeroTitle: "Products",
  productsHeroSubtitle: "Curated gaming gear & affiliate picks. Tap any product to zoom & shop.",
  productsHeroBg: "",
  productsHeroOverlay: 0.62
};

// 20 Settings Features (17 toggles + 3 action buttons)
const FEATURE_TOGGLE_KEYS = [
  "compactCards",
  "reduceMotion",
  "highContrast",
  "largeFont",
  "showAuthor",
  "dataSaver",
  "newTabLinks",
  "showScrollTop",
  "enableNotifs",
  "soundFx",
  "haptics",
  "showXpBar",
  "xpToasts",
  "searchHistory",
  "cardDiscount",
  "autoCloseNav",
  "analyticsOptOut"
];

const ALL_FEATURE_KEYS = [
  ...FEATURE_TOGGLE_KEYS,
  "exportMyData",
  "clearLocalCache",
  "resetAllSettings"
];

const FEATURE_CHECKBOX_IDS = {
  compactCards: "featCompactCards",
  reduceMotion: "featReduceMotion",
  highContrast: "featHighContrast",
  largeFont: "featLargeFont",
  showAuthor: "featShowAuthor",
  dataSaver: "featDataSaver",
  newTabLinks: "featNewTabLinks",
  showScrollTop: "featShowScrollTop",
  enableNotifs: "featEnableNotifs",
  soundFx: "featSoundFx",
  haptics: "featHaptics",
  showXpBar: "featShowXpBar",
  xpToasts: "featXpToasts",
  searchHistory: "featSearchHistory",
  cardDiscount: "featCardDiscount",
  autoCloseNav: "featAutoCloseNav",
  analyticsOptOut: "featAnalyticsOptOut"
};

const DEFAULT_USER_PREFS = {
  compactCards: false,
  reduceMotion: false,
  highContrast: false,
  largeFont: false,
  showAuthor: true,
  dataSaver: false,
  newTabLinks: true,
  showScrollTop: true,
  enableNotifs: true,
  soundFx: false,
  haptics: true,
  showXpBar: true,
  xpToasts: true,
  searchHistory: true,
  cardDiscount: false,
  autoCloseNav: true,
  analyticsOptOut: false
};

const SL_FONT_MAP = {
  "Plus Jakarta Sans": '"Plus Jakarta Sans", sans-serif',
  "Inter": '"Inter", sans-serif',
  "Outfit": '"Outfit", sans-serif',
  "Poppins": '"Poppins", sans-serif',
  "Space Grotesk": '"Space Grotesk", sans-serif',
  "Playfair Display": '"Playfair Display", serif',
  "JetBrains Mono": '"JetBrains Mono", monospace'
};

// Verified Blue Tick ONLY (no OWNER pill)
const VERIFIED_BADGE_INLINE = `
  <span class="verified-wrap" aria-label="Verified">
    <svg class="blue-tick" viewBox="0 0 24 24" width="15" height="15">
      <circle cx="12" cy="12" r="10" fill="#00c2ff"></circle>
      <path d="M8.5 12.5l2.2 2.2 4.8-5" stroke="#07131a" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>
    </svg>
  </span>
`;

const app = initializeApp(firebaseConfig);
try { getAnalytics(app); } catch {}
const auth = getAuth(app);
const db = getFirestore(app);

/* ==========================================================================
   2. SAFE ICON & FEEDBACK HELPERS
   ========================================================================== */
function refreshIcons() {
  try {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  } catch {}
}

document.addEventListener("DOMContentLoaded", refreshIcons);
window.addEventListener("load", refreshIcons);

/* ==========================================================================
   3. GLOBAL APP STATE
   ========================================================================== */
let currentUser = null;
let authResolved = false;
let pendingAction = null;
let extraAdminEmails = [];
let maxUploadKb = 700;

// Live Firestore collections & configs
let liveMods = [];
let liveUploads = [];
let liveProducts = [];
let livePolls = [];
let liveSocialLinks = [];
let liveMainConfig = {};
let liveCustomizeConfig = {};

// Admin master controls for the 20 Settings features
let adminFeaturesControl = {
  enabled: ALL_FEATURE_KEYS.reduce((acc, k) => { acc[k] = true; return acc; }, {}),
  defaults: { ...DEFAULT_USER_PREFS }
};

// User's local overrides (from localStorage mh_user_prefs)
let userPrefOverrides = loadUserPrefOverrides();
let effectivePrefs = { ...DEFAULT_USER_PREFS };

// Social Links profile defaults
let socialProfile = {
  name: "Rehan",
  bio: "Minecraft Content Creator & Web Developer from Hyderabad.",
  avatar: "",
  profileAlign: "center",
  linksTextAlign: "left",
  fontFamily: "Plus Jakarta Sans",
  showVerified: true,
  newsletterEnabled: true,
  ignoreAdminTraffic: true,
  socials: {}
};

// Active modals & edit targets
let editingCollectionId = null;
let pickerTargetItem = null;
let pendingAvatarDataUrl = "";
let pendingBannerDataUrl = "";
let currentFileDataUrl = "";
let activePngPreview = null;
let activeModModalItem = null;
let activeProductItem = null;
let activeDetailPost = null;
let editingPostId = null;
let deletingPostId = null;

// Mods state
let activeModEdition = "Bedrock";
const modSearchByEdition = { Bedrock: "", Java: "" };

// Active section tracking
let activeSectionName = "home";

// Unsaved form dirty-state tracking
const formDirtySnapshots = new Map();
const GUARDED_FORM_MODALS = {
  uploadModal: "uploadForm",
  editProfileModal: "editProfileForm",
  editPostModal: "editPostForm",
  collectionModal: "collectionModalForm",
  changeEmailModal: "emailForm",
  changePassModal: "passwordForm"
};

/* ==========================================================================
   4. SECURITY, FORMATTING, AUDIO & HAPTIC HELPERS
   ========================================================================== */
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&",
    "<": "<",
    ">": ">",
    '"': """,
    "'": "'"
  }[ch]));
}

function isSafeUrl(url) {
  const clean = String(url || "").trim();
  if (!clean) return false;
  return (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("#") ||
    clean.startsWith("mailto:")
  );
}

function isSafeImgSrc(src) {
  const clean = String(src || "").trim();
  if (!clean) return false;
  return (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/")
  );
}

function safeCssBgUrl(src) {
  return String(src || "").replace(/["\\\r\n]/g, "");
}

function sanitizeGeoKey(val) {
  return String(val || "Unknown").replace(/[.$/[\]#]/g, "_").slice(0, 60);
}

function isOwnerUser(user) {
  if (!user || !user.email) return false;
  const email = user.email.toLowerCase();
  return OWNER_EMAILS.includes(email) || extraAdminEmails.includes(email);
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function makeId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatSizeLimit(kb) {
  const num = Number(kb) || 700;
  if (num >= 1024) {
    const mb = num / 1024;
    return `${Number.isInteger(mb) ? mb : mb.toFixed(1)}MB`;
  }
  return `${num}KB`;
}

function parsePriceNumber(raw) {
  const num = parseFloat(String(raw ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function formatPriceText(raw) {
  const clean = String(raw ?? "").trim();
  if (!clean) return "";
  if (/^[₹$€£]/.test(clean)) return clean;
  if (/^\d/.test(clean)) return `₹${clean}`;
  return clean;
}

function formatDiscountBadge(rawDiscount, origRaw, nowRaw) {
  const manual = String(rawDiscount ?? "").trim();
  if (manual) {
    const compact = manual.replace(/\s+/g, "");
    if (/^-\d+(\.\d+)?%$/.test(compact)) return compact;
    if (/^\d+(\.\d+)?%$/.test(compact)) return `-${compact}`;
    if (/^-\d+(\.\d+)?$/.test(compact)) return `${compact}%`;
    if (/^\d+(\.\d+)?$/.test(compact)) return `-${compact}%`;
    return manual;
  }
  const nOrig = parsePriceNumber(origRaw);
  const nNow = parsePriceNumber(nowRaw);
  if (nOrig && nNow && nOrig > nNow) {
    const pct = Math.round(((nOrig - nNow) / nOrig) * 100);
    if (pct > 0) return `-${pct}%`;
  }
  return "";
}

function matchesHiddenSearch(term, fields) {
  const clean = String(term || "").trim().toLowerCase();
  if (!clean) return true;
  const haystack = fields.map((f) => String(f || "")).join(" ").toLowerCase();
  return clean
    .split(/\s+/)
    .map((w) => w.replace(/^#/, ""))
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function darkenHex(hex, percent = 14) {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return hex;
  const num = parseInt(clean, 16);
  const f = 1 - percent / 100;
  const r = Math.max(0, Math.round(((num >> 16) & 255) * f));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * f));
  const b = Math.max(0, Math.round((num & 255) * f));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function hexToRgba(hex, alpha = 0.14) {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return "";
  const num = parseInt(clean, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

// Feature #10: Subtle UI click sound (Web Audio API — zero external assets)
let audioCtx = null;
function playUiClickSound(freq = 560, duration = 0.04) {
  if (!effectivePrefs.soundFx) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.stop(now + duration);
  } catch {}
}

// Feature #11: Mobile haptic tap vibration
function triggerHaptic(ms = 12) {
  if (!effectivePrefs.haptics) return;
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {}
}

function fireTapFeedback(freq = 560) {
  playUiClickSound(freq, 0.035);
  triggerHaptic(10);
}

const toastEl = document.getElementById("toast");
let toastTimer = null;
function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

function showBoxMsg(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = `status-msg ${type}`;
  el.classList.remove("hidden");
}

/* ==========================================================================
   5. 20 WORKING SETTINGS FEATURES + ADMIN LIVE CONTROL SYNC
   ========================================================================== */
function loadUserPrefOverrides() {
  try {
    const raw = localStorage.getItem("mh_user_prefs");
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveUserPrefOverrides() {
  try {
    localStorage.setItem("mh_user_prefs", JSON.stringify(userPrefOverrides));
  } catch {}
}

function applyExternalLinkTargets() {
  const targetVal = effectivePrefs.newTabLinks ? "_blank" : "_self";
  const relVal = effectivePrefs.newTabLinks ? "noopener noreferrer" : "";

  const ids = ["pdBuyNowBtn", "btnModrinth", "btnCurseforge", "announcementLink"];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.target = targetVal;
    if (relVal) el.setAttribute("rel", relVal);
    else el.removeAttribute("rel");
  });

  document.querySelectorAll(".sl-social-icon, .sl-link-card").forEach((a) => {
    const href = a.getAttribute("href") || "";
    if (href.startsWith("#") || href.startsWith("mailto:")) return;
    a.target = targetVal;
    if (relVal) a.setAttribute("rel", relVal);
    else a.removeAttribute("rel");
  });
}

function computeAndApplyAllFeatures() {
  const enabledMap = adminFeaturesControl.enabled || {};
  const defaultMap = adminFeaturesControl.defaults || {};

  // Compute effective toggle states respecting Admin master control
  FEATURE_TOGGLE_KEYS.forEach((key) => {
    const isVisibleToUser = enabledMap[key] !== false;
    const adminDefault = typeof defaultMap[key] === "boolean" ? defaultMap[key] : DEFAULT_USER_PREFS[key];
    const hasOverride = Object.prototype.hasOwnProperty.call(userPrefOverrides, key);

    effectivePrefs[key] = isVisibleToUser
      ? (hasOverride ? Boolean(userPrefOverrides[key]) : adminDefault)
      : adminDefault;

    const inputEl = document.getElementById(FEATURE_CHECKBOX_IDS[key]);
    if (inputEl) inputEl.checked = effectivePrefs[key];
  });

  // Hide/show individual feature rows inside Settings based on Admin panel
  ALL_FEATURE_KEYS.forEach((key) => {
    const isVisible = enabledMap[key] !== false;
    document.querySelectorAll(`[data-feature-row="${key}"]`).forEach((row) => {
      row.classList.toggle("hidden", !isVisible);
    });
  });

  // Auto-hide Experience or Privacy & Data tab if Admin disabled every option inside
  ["experience", "privacy-data"].forEach((tabId) => {
    const panel = document.getElementById(`panel-${tabId}`);
    const tabBtn = document.querySelector(`.settings-tab[data-settings-tab="${tabId}"]`);
    if (!panel || !tabBtn) return;
    const rows = Array.from(panel.querySelectorAll("[data-feature-row]"));
    const anyVisible = rows.some((r) => !r.classList.contains("hidden"));
    tabBtn.classList.toggle("hidden", !anyVisible);
    if (!anyVisible && tabBtn.classList.contains("active")) {
      document.querySelector('.settings-tab[data-settings-tab="manage-account"]')?.click();
    }
  });

  // Apply CSS classes for Features 1–6, 8, 9, 12, 14, 15
  document.body.classList.toggle("feat-compact-cards", effectivePrefs.compactCards);
  document.body.classList.toggle("feat-reduce-motion", effectivePrefs.reduceMotion);
  document.body.classList.toggle("feat-high-contrast", effectivePrefs.highContrast);
  document.documentElement.classList.toggle("feat-large-font", effectivePrefs.largeFont);
  document.body.classList.toggle("feat-hide-authors", !effectivePrefs.showAuthor);
  document.body.classList.toggle("feat-data-saver", effectivePrefs.dataSaver);
  document.body.classList.toggle("feat-hide-scroll-top", !effectivePrefs.showScrollTop);
  document.body.classList.toggle("feat-hide-notifs", !effectivePrefs.enableNotifs);
  document.body.classList.toggle("feat-hide-xp-bar", !effectivePrefs.showXpBar);
  document.body.classList.toggle("feat-hide-search-history", !effectivePrefs.searchHistory);
  document.body.classList.toggle("feat-card-discount", effectivePrefs.cardDiscount);

  applyExternalLinkTargets();
  renderSearchHistoryChips();
}

// Bind all 17 Settings checkboxes
FEATURE_TOGGLE_KEYS.forEach((key) => {
  const el = document.getElementById(FEATURE_CHECKBOX_IDS[key]);
  if (!el) return;
  el.addEventListener("change", () => {
    userPrefOverrides[key] = el.checked;
    saveUserPrefOverrides();
    computeAndApplyAllFeatures();
    fireTapFeedback(620);
    if (key === "dataSaver") applySiteCustomize(liveCustomizeConfig);
  });
});

// Feature #18: Export My Personal Data (JSON)
document.getElementById("exportMyDataBtn")?.addEventListener("click", () => {
  fireTapFeedback();
  const payload = {
    exportedAt: new Date().toISOString(),
    preferences: effectivePrefs,
    language: localStorage.getItem("mh_lang") || "en",
    theme: localStorage.getItem("mh_theme") || "dark",
    user: currentUser
      ? {
          id: currentUser.id,
          displayName: currentUser.displayName,
          username: currentUser.username,
          email: currentUser.email,
          bio: currentUser.bio || "",
          xp: currentUser.xp || 0,
          level: currentUser.level || 1,
          cart: currentUser.cart || [],
          collections: currentUser.collections || []
        }
      : null
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `minecrafthangout-my-data-${todayUTC()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  showToast("Personal data exported!");
});

// Feature #19: Clear Local Cache & Searches (keeps login & user toggles intact)
document.getElementById("clearLocalCacheBtn")?.addEventListener("click", () => {
  fireTapFeedback();
  localStorage.removeItem("mh_search_history");
  localStorage.removeItem("mh_last_notif_key");
  localStorage.removeItem("mh_active_section");
  localStorage.removeItem("mh_sidebar_open");
  sessionStorage.removeItem("mh_visit_logged");
  renderSearchHistoryChips();
  renderNotifications();
  showToast("Local cache & search history cleared!");
});

// Feature #20: Reset All Settings to Default
document.getElementById("resetAllSettingsBtn")?.addEventListener("click", () => {
  if (!window.confirm("Reset theme, language, and all 20 Settings options back to defaults?")) return;
  fireTapFeedback();
  userPrefOverrides = {};
  localStorage.removeItem("mh_user_prefs");
  localStorage.removeItem("mh_theme");
  localStorage.removeItem("mh_use_system_theme");
  localStorage.removeItem("mh_lang");
  localStorage.removeItem("mh_search_history");

  const sysT = document.getElementById("systemThemeToggle");
  if (sysT) sysT.checked = false;
  document.getElementById("themeOptions")?.classList.remove("disabled");
  applyTheme("dark");

  document.querySelectorAll('input[name="language"]').forEach((r) => {
    r.checked = r.value === "en";
    r.closest(".lang-option")?.classList.toggle("active", r.checked);
  });

  computeAndApplyAllFeatures();
  showToast("All settings reset to default!");
});

// Add author visibility class to detail modals
document.getElementById("pngPreviewAuthor")?.classList.add("card-author-line");
document.getElementById("postDetailAuthor")?.classList.add("card-author-line");

/* ==========================================================================
   6. MODAL & UNSAVED CHANGES GUARD SYSTEM
   ========================================================================== */
function getModalExtraState(modalId) {
  if (modalId === "editProfileModal") {
    return `${pendingAvatarDataUrl.length}:${pendingBannerDataUrl.length}`;
  }
  if (modalId === "uploadModal") {
    return `${currentFileDataUrl.length}`;
  }
  return "";
}

function getFormSnapshot(modalId) {
  const formId = GUARDED_FORM_MODALS[modalId];
  if (!formId) return "";
  const formEl = document.getElementById(formId);
  if (!formEl) return "";
  const parts = [getModalExtraState(modalId)];
  formEl.querySelectorAll("input, textarea, select").forEach((field) => {
    if (field.type === "file") {
      parts.push(`${field.id}:files=${field.files?.length || 0}`);
    } else if (field.type === "checkbox" || field.type === "radio") {
      parts.push(`${field.id || field.name}:${field.checked}`);
    } else {
      parts.push(`${field.id || field.name}:${field.value}`);
    }
  });
  return parts.join("|");
}

function markModalFormClean(modalId) {
  if (!GUARDED_FORM_MODALS[modalId]) return;
  formDirtySnapshots.set(modalId, getFormSnapshot(modalId));
}

function isModalFormDirty(modalId) {
  if (!GUARDED_FORM_MODALS[modalId]) return false;
  const initial = formDirtySnapshots.get(modalId);
  if (initial === undefined) return false;
  return getFormSnapshot(modalId) !== initial;
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add("open");
  markModalFormClean(id);
  refreshIcons();
}

function closeModal(id, force = false) {
  const modal = document.getElementById(id);
  if (!modal || !modal.classList.contains("open")) return;
  if (!force && isModalFormDirty(id)) {
    const ok = window.confirm("You have unsaved changes. Discard and close?");
    if (!ok) return;
  }
  modal.classList.remove("open");
  formDirtySnapshots.delete(id);
  if (id === "productZoomModal") resetZoomState();
}

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target !== backdrop) return;
    if (backdrop.id === "cropModal") cancelCropper();
    else if (backdrop.id === "authModal") closeAuthModal();
    else closeModal(backdrop.id);
  });
});

/* ==========================================================================
   7. PRIVACY-SAFE ANALYTICS TRACKING (RESPECTS FEATURE #17 OPT-OUT)
   ========================================================================== */
let cachedGeo = null;
async function getGeoLocationSafe() {
  if (cachedGeo) return cachedGeo;
  try {
    const res = await fetch("https://ipapi.co/json/");
    if (!res.ok) throw new Error("geo fail");
    const data = await res.json();
    cachedGeo = {
      country: sanitizeGeoKey(data.country_name || "Unknown"),
      state: sanitizeGeoKey(data.region || "Unknown")
    };
  } catch {
    cachedGeo = { country: "Unknown", state: "Unknown" };
  }
  return cachedGeo;
}

function shouldSkipAnalytics() {
  if (effectivePrefs.analyticsOptOut) return true;
  if (socialProfile.ignoreAdminTraffic !== false && isOwnerUser(currentUser)) return true;
  if (/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return true;
  return false;
}

async function trackSocialEvent(type, linkId = null) {
  if (shouldSkipAnalytics()) return;
  const geo = await getGeoLocationSafe();
  const day = todayUTC();
  const field = type === "view" ? "views" : "clicks";

  try {
    const dailyUpdate = {
      date: day,
      [field]: increment(1),
      [`countries.${geo.country}.${field}`]: increment(1),
      [`states.${geo.country} - ${geo.state}.${field}`]: increment(1)
    };
    if (type === "click" && linkId) {
      dailyUpdate[`linkClicks.${linkId}`] = increment(1);
      await updateDoc(doc(db, "social_links", linkId), { clicks: increment(1) });
    }
    await setDoc(doc(db, "social_daily_stats", day), dailyUpdate, { merge: true });
    await setDoc(doc(db, "site_config", "social_totals"), {
      [field]: increment(1),
      [`countries.${geo.country}.${field}`]: increment(1),
      [`states.${geo.country} - ${geo.state}.${field}`]: increment(1)
    }, { merge: true });
  } catch {}
}

async function trackSiteMetric(metric, itemId = null) {
  if (shouldSkipAnalytics()) return;
  const geo = await getGeoLocationSafe();
  const day = todayUTC();

  try {
    const dailyPayload = {
      date: day,
      [metric]: increment(1),
      [`countries.${geo.country}.${metric}`]: increment(1),
      [`states.${geo.country} - ${geo.state}.${metric}`]: increment(1)
    };
    await setDoc(doc(db, "site_daily_stats", day), dailyPayload, { merge: true });
    await setDoc(doc(db, "site_config", "site_totals"), {
      [metric]: increment(1),
      [`countries.${geo.country}.${metric}`]: increment(1)
    }, { merge: true });

    if (metric === "productClicks" && itemId) {
      await updateDoc(doc(db, "products", itemId), { clicks: increment(1) });
    }
  } catch {}
}

function maybeTrackInitialVisit() {
  if (sessionStorage.getItem("mh_visit_logged")) return;
  sessionStorage.setItem("mh_visit_logged", "1");
  trackSiteMetric("visitors");
}

/* ==========================================================================
   8. LIVE ADMIN CUSTOMIZE SYNC (HOME, PRODUCTS BANNER, COLORS, TAB NAMES)
   ========================================================================== */
function setOptionalColorVar(root, varName, val) {
  const clean = String(val || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(clean)) {
    root.style.setProperty(varName, clean);
    return true;
  }
  root.style.removeProperty(varName);
  return false;
}

function applySiteCustomize(cfg = {}) {
  liveCustomizeConfig = cfg;
  const root = document.documentElement;

  document.title = cfg.tabTitle && cfg.tabTitle.trim() ? cfg.tabTitle.trim() : "MinecraftHangout";
  const fav = document.getElementById("siteFavicon");
  const logoImg = document.getElementById("brandLogoImg");
  const favUrl = cfg.favicon || cfg.faviconUrl || "";
  const validFav = isSafeImgSrc(favUrl) ? favUrl : "images.jpeg";
  if (fav) fav.href = validFav;
  if (logoImg) logoImg.src = validFav;

  const customNames = cfg.tabNames && typeof cfg.tabNames === "object" ? cfg.tabNames : {};
  Object.keys(DEFAULT_TAB_LABELS).forEach((key) => {
    const labelText = String(customNames[key] || "").trim() || DEFAULT_TAB_LABELS[key];
    document.querySelectorAll(`[data-nav-label="${key}"]`).forEach((el) => {
      el.textContent = labelText;
    });
    document.querySelectorAll(`[data-page-heading="${key}"]`).forEach((el) => {
      el.textContent = labelText;
    });
  });

  const configuredKb = Number(cfg.maxUploadKb || 700);
  maxUploadKb = Number.isFinite(configuredKb) && configuredKb >= 100
    ? Math.min(Math.round(configuredKb), 950)
    : 700;
  const sizeText = formatSizeLimit(maxUploadKb);
  const maxLabelEl = document.getElementById("uploadMaxSizeLabel");
  if (maxLabelEl) maxLabelEl.textContent = sizeText;
  document.querySelectorAll(".upload-limit-label").forEach((el) => {
    el.textContent = sizeText;
  });

  // Global wallpaper (respects Data Saver)
  const bgLayer = document.getElementById("customBgLayer");
  const bgOverlay = document.getElementById("customBgOverlay");
  const bgImg = cfg.bgImage || cfg.bgUrl || "";
  if (bgLayer && bgOverlay) {
    if (!effectivePrefs.dataSaver && isSafeImgSrc(bgImg)) {
      bgLayer.style.backgroundImage = `url("${safeCssBgUrl(bgImg)}")`;
      bgLayer.classList.remove("hidden");
      const dim = typeof cfg.bgOverlay === "number" ? cfg.bgOverlay : 0.72;
      bgOverlay.style.background = `rgba(14, 16, 20, ${Math.min(0.95, Math.max(0, dim))})`;
      bgOverlay.classList.remove("hidden");
    } else {
      bgLayer.style.backgroundImage = "";
      bgLayer.classList.add("hidden");
      bgOverlay.classList.add("hidden");
    }
  }

  // Global theme colors
  if (setOptionalColorVar(root, "--accent", cfg.accentColor)) {
    root.style.setProperty("--accent-hover", darkenHex(cfg.accentColor, 14));
    root.style.setProperty("--accent-soft", hexToRgba(cfg.accentColor, 0.14));
  } else {
    root.style.removeProperty("--accent-hover");
    root.style.removeProperty("--accent-soft");
  }
  setOptionalColorVar(root, "--accent-text", cfg.buttonTextColor || cfg.accentTextColor);
  setOptionalColorVar(root, "--heading-color", cfg.headingColor);
  setOptionalColorVar(root, "--text-main", cfg.textColor || cfg.paragraphColor);
  setOptionalColorVar(root, "--text-muted", cfg.mutedTextColor);
  setOptionalColorVar(root, "--bg-surface", cfg.cardColor || cfg.surfaceColor);
  setOptionalColorVar(root, "--bg-body", cfg.bodyBgColor);

  // Product Price Colors
  setOptionalColorVar(root, "--prod-price-color", cfg.prodPriceColor);
  setOptionalColorVar(root, "--prod-orig-color", cfg.prodOrigColor);
  if (setOptionalColorVar(root, "--prod-discount-color", cfg.prodDiscountColor)) {
    root.style.setProperty("--prod-discount-bg", hexToRgba(cfg.prodDiscountColor, 0.15));
  } else {
    root.style.removeProperty("--prod-discount-bg");
  }

  // Home Gaming Hub Banner & Labels
  const setText = (id, value, fallback) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value || "").trim() || fallback;
  };

  setText("homeHeroTitlePrefix", cfg.homeHeroTitlePrefix, DEFAULT_HOME_CFG.homeHeroTitlePrefix);
  setText("homeHeroHighlight", cfg.homeHeroHighlight, DEFAULT_HOME_CFG.homeHeroHighlight);
  setText("homeHeroSubtitle", cfg.homeHeroSubtitle, DEFAULT_HOME_CFG.homeHeroSubtitle);

  const heroSearch = document.getElementById("homeGlobalSearchInput");
  if (heroSearch) {
    heroSearch.placeholder = String(cfg.homeSearchPlaceholder || "").trim() || DEFAULT_HOME_CFG.homeSearchPlaceholder;
  }

  const homeBg = document.getElementById("homeHeroBg");
  const homeOv = document.getElementById("homeHeroOverlay");
  if (homeBg) {
    homeBg.style.backgroundImage = !effectivePrefs.dataSaver && isSafeImgSrc(cfg.homeHeroBg)
      ? `url("${safeCssBgUrl(cfg.homeHeroBg)}")`
      : "";
  }
  if (homeOv) {
    const hDim = typeof cfg.homeHeroOverlay === "number" ? cfg.homeHeroOverlay : DEFAULT_HOME_CFG.homeHeroOverlay;
    const clamped = Math.min(0.95, Math.max(0.1, hDim));
    homeOv.style.background = `linear-gradient(90deg, rgba(16,18,24,${Math.min(0.96, clamped + 0.2)}) 0%, rgba(16,18,24,${clamped}) 58%, rgba(16,18,24,${Math.max(0.1, clamped - 0.3)}) 100%)`;
  }

  [1, 2, 3, 4, 5].forEach((n) => {
    setText(`homeCat${n}Title`, cfg[`homeCat${n}Title`], DEFAULT_HOME_CFG[`homeCat${n}Title`]);
    setText(`homeCat${n}Sub`, cfg[`homeCat${n}Sub`], DEFAULT_HOME_CFG[`homeCat${n}Sub`]);
  });

  setText("homeCol1Heading", cfg.homeCol1Heading, DEFAULT_HOME_CFG.homeCol1Heading);
  setText("homeCol2Heading", cfg.homeCol2Heading, DEFAULT_HOME_CFG.homeCol2Heading);
  setText("homeCol3Heading", cfg.homeCol3Heading, DEFAULT_HOME_CFG.homeCol3Heading);

  // Products Hero Banner
  const prodBg = document.getElementById("productsHeroBg");
  const prodOv = document.getElementById("productsHeroOverlay");
  const prodTitleEl = document.getElementById("productsHeroTitle");
  const prodSubEl = document.getElementById("productsHeroSubtitle");

  if (prodTitleEl && String(cfg.productsHeroTitle || "").trim()) {
    prodTitleEl.textContent = String(cfg.productsHeroTitle).trim();
  }
  if (prodSubEl) {
    prodSubEl.textContent = String(cfg.productsHeroSubtitle || "").trim() || DEFAULT_PRODUCTS_HERO.productsHeroSubtitle;
  }
  if (prodBg) {
    prodBg.style.backgroundImage = !effectivePrefs.dataSaver && isSafeImgSrc(cfg.productsHeroBg)
      ? `url("${safeCssBgUrl(cfg.productsHeroBg)}")`
      : "";
  }
  if (prodOv) {
    const pDim = typeof cfg.productsHeroOverlay === "number" ? cfg.productsHeroOverlay : DEFAULT_PRODUCTS_HERO.productsHeroOverlay;
    const clamped = Math.min(0.95, Math.max(0.1, pDim));
    prodOv.style.background = `linear-gradient(90deg, rgba(16,18,24,${Math.min(0.96, clamped + 0.22)}) 0%, rgba(16,18,24,${clamped}) 60%, rgba(16,18,24,${Math.max(0.1, clamped - 0.28)}) 100%)`;
  }
}

/* ==========================================================================
   9. REAL-TIME FIRESTORE LISTENERS
   ========================================================================== */
onSnapshot(doc(db, "site_config", "main"), (snap) => {
  liveMainConfig = snap.exists() ? snap.data() : {};

  const banner = document.getElementById("announcementBanner");
  if (liveMainConfig.bannerEnabled && liveMainConfig.bannerText) {
    document.getElementById("announcementText").textContent = liveMainConfig.bannerText;
    const link = document.getElementById("announcementLink");
    if (liveMainConfig.bannerLink && isSafeUrl(liveMainConfig.bannerLink)) {
      link.href = liveMainConfig.bannerLink;
      link.classList.remove("hidden");
    } else {
      link.classList.add("hidden");
    }
    banner.classList.remove("hidden");
    document.body.classList.add("has-banner");
  } else {
    banner.classList.add("hidden");
    document.body.classList.remove("has-banner");
  }

  const maint = document.getElementById("maintenanceScreen");
  if (liveMainConfig.maintenanceMode) {
    document.getElementById("maintenanceScreenMsg").textContent = liveMainConfig.maintenanceMsg || "Back soon!";
    maint.classList.remove("hidden");
  } else {
    maint.classList.add("hidden");
  }

  applyExternalLinkTargets();
  renderNotifications();
}, () => {});

onSnapshot(doc(db, "site_config", "customize"), (snap) => {
  applySiteCustomize(snap.exists() ? snap.data() : {});
}, () => {});

onSnapshot(doc(db, "site_config", "features_control"), (snap) => {
  const data = snap.exists() ? snap.data() : {};
  adminFeaturesControl = {
    enabled: {
      ...ALL_FEATURE_KEYS.reduce((acc, k) => { acc[k] = true; return acc; }, {}),
      ...(data.enabled && typeof data.enabled === "object" ? data.enabled : {})
    },
    defaults: {
      ...DEFAULT_USER_PREFS,
      ...(data.defaults && typeof data.defaults === "object" ? data.defaults : {})
    }
  };
  computeAndApplyAllFeatures();
  applySiteCustomize(liveCustomizeConfig);
}, () => {});

onSnapshot(doc(db, "site_config", "admin_access"), (snap) => {
  if (snap.exists() && Array.isArray(snap.data().emails)) {
    extraAdminEmails = snap.data().emails.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean);
  } else {
    extraAdminEmails = [];
  }
}, () => {});

onSnapshot(doc(db, "site_config", "social_profile"), (snap) => {
  if (snap.exists()) socialProfile = { ...socialProfile, ...snap.data() };
  renderPublicSocialLinks();
  refreshIcons();
}, () => {});

onSnapshot(query(collection(db, "social_links"), orderBy("order", "asc")), (snap) => {
  liveSocialLinks = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPublicSocialLinks();
  refreshIcons();
}, () => {});

onSnapshot(query(collection(db, "mods"), orderBy("createdAt", "desc")), (snap) => {
  liveMods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderMods();
  renderHomeShowcase();
  renderNotifications();
  if (activeModModalItem) {
    const updated = liveMods.find((m) => m.id === activeModModalItem.id);
    if (updated) {
      activeModModalItem = updated;
      renderModModalContent(updated);
    }
  }
  refreshIcons();
}, () => {});

onSnapshot(query(collection(db, "uploads"), orderBy("createdAt", "desc")), (snap) => {
  liveUploads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPngs();
  renderCommunityPosts();
  renderHomeShowcase();
  renderProfilePage();
  renderNotifications();
  if (activeDetailPost) {
    const updated = liveUploads.find((u) => u.id === activeDetailPost.id);
    if (updated) {
      activeDetailPost = updated;
      renderPostDetailModal(updated);
    }
  }
  refreshIcons();
}, () => {});

onSnapshot(query(collection(db, "products"), orderBy("createdAt", "desc")), (snap) => {
  liveProducts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderProducts();
  renderHomeShowcase();
  renderProfileCart();
  renderNotifications();
  if (activeProductItem) {
    const updated = liveProducts.find((p) => p.id === activeProductItem.id);
    if (updated) {
      activeProductItem = updated;
      renderProductDetailModal(updated);
    }
  }
  refreshIcons();
}, () => {});

onSnapshot(query(collection(db, "polls"), orderBy("createdAt", "desc")), (snap) => {
  livePolls = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPolls();
  renderNotifications();
  refreshIcons();
}, () => {});

/* ==========================================================================
   10. NAVIGATION, SWIPE GESTURE, NOTIFICATIONS & SCROLL-TO-TOP
   ========================================================================== */
function setSidebarOpen(isOpen, persist = true) {
  document.body.classList.toggle("sidebar-open", isOpen);
  if (persist) {
    localStorage.setItem("mh_sidebar_open", isOpen ? "1" : "0");
  }
}

function getInitialSection() {
  const hash = window.location.hash.replace("#", "").trim().toLowerCase();
  if (VALID_SECTIONS.includes(hash)) return hash;
  const saved = (localStorage.getItem("mh_active_section") || "").trim().toLowerCase();
  if (VALID_SECTIONS.includes(saved)) return saved;
  return "home";
}

function switchSection(section, options = {}) {
  const target = VALID_SECTIONS.includes(section) ? section : "home";
  activeSectionName = target;

  document.querySelectorAll(".nav-item[data-section]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === target);
  });

  document.querySelectorAll(".topbar-nav-item[data-section]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === target);
  });
  document.getElementById("moreNavBtn")?.classList.toggle("active", MORE_NAV_SECTIONS.includes(target));

  document.querySelectorAll(".page-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${target}`);
  });

  if (options.persist !== false) {
    localStorage.setItem("mh_active_section", target);
    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }
  }

  if (target === "home") renderHomeShowcase();
  if (target === "collections") renderCollectionsPage();
  if (target === "profile") renderProfilePage();
  if (target === "sociallinks" && !options.silent && !options.isInit) trackSocialEvent("view");

  // Feature #16: Respect Auto-Close Menu on Navigate
  if (!options.isInit && window.innerWidth <= 860 && effectivePrefs.autoCloseNav) {
    setSidebarOpen(false);
  }
  document.getElementById("moreNavDropdown")?.classList.remove("open");

  if (!options.isInit) fireTapFeedback(520);
  if (!options.keepScroll) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  refreshIcons();
}

document.querySelectorAll("[data-section]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

document.querySelectorAll("[data-go-section]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.goSection));
});

window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace("#", "").trim().toLowerCase();
  if (VALID_SECTIONS.includes(hash) && hash !== activeSectionName) {
    switchSection(hash, { persist: false });
  }
});

// Apply initial preferences BEFORE first section render
computeAndApplyAllFeatures();
setSidebarOpen(localStorage.getItem("mh_sidebar_open") === "1" && window.innerWidth > 860, false);
switchSection(getInitialSection(), { persist: true, keepScroll: true, isInit: true });

document.getElementById("hangoutRefresh")?.addEventListener("click", () => window.location.reload());

document.getElementById("menuToggleBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  fireTapFeedback(480);
  setSidebarOpen(!document.body.classList.contains("sidebar-open"));
});
document.getElementById("sidebarBackdrop")?.addEventListener("click", () => setSidebarOpen(false));

// Mobile Swipe-to-Open / Close Sidebar
(function setupSwipeSidebar() {
  let startX = 0;
  let startY = 0;
  let tracking = false;
  let openedAtStart = false;

  document.addEventListener("touchstart", (e) => {
    if (window.innerWidth > 860 || e.touches.length !== 1) return;
    if (document.querySelector(".modal-backdrop.open")) return;
    if (e.target.closest("input, textarea, select, .crop-stage, .zoom-viewport, .settings-nav, .edition-tabs, .mods-controls-bar")) {
      return;
    }

    const touch = e.touches[0];
    openedAtStart = document.body.classList.contains("sidebar-open");
    if (!openedAtStart && touch.clientX > 100) return;

    startX = touch.clientX;
    startY = touch.clientY;
    tracking = true;
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    if (!tracking || e.changedTouches.length !== 1) {
      tracking = false;
      return;
    }
    tracking = false;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

    if (!openedAtStart && dx > 0) setSidebarOpen(true);
    else if (openedAtStart && dx < 0) setSidebarOpen(false);
  }, { passive: true });
})();

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
    e.preventDefault();
    setSidebarOpen(!document.body.classList.contains("sidebar-open"));
  } else if (e.key === "Escape") {
    const openModals = Array.from(document.querySelectorAll(".modal-backdrop.open"));
    if (openModals.length) {
      const top = openModals[openModals.length - 1];
      if (top.id === "cropModal") cancelCropper();
      else if (top.id === "authModal") closeAuthModal();
      else closeModal(top.id);
    }
  }
});

// Dropdowns
const dropdownIds = ["moreNavDropdown", "notifDropdown", "uploadDropdown", "profileDropdown"];
function toggleTopDropdown(targetId) {
  dropdownIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === targetId) el.classList.toggle("open");
    else el.classList.remove("open");
  });
}

document.getElementById("moreNavBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleTopDropdown("moreNavDropdown");
});
document.getElementById("notifMenuBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  fireTapFeedback(600);
  toggleTopDropdown("notifDropdown");
  const latestKey = computeLatestNotifKey();
  if (latestKey) localStorage.setItem("mh_last_notif_key", latestKey);
  document.getElementById("notifDot")?.classList.add("hidden");
});
document.getElementById("uploadMenuBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  fireTapFeedback(520);
  toggleTopDropdown("uploadDropdown");
});
document.getElementById("profileMenuBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  fireTapFeedback(520);
  toggleTopDropdown("profileDropdown");
});
document.addEventListener("click", () => {
  dropdownIds.forEach((id) => document.getElementById(id)?.classList.remove("open"));
  document.querySelectorAll(".post-dots-wrap.open").forEach((p) => p.classList.remove("open"));
});

// Live Notifications feed
function computeLatestNotifKey() {
  const keys = [];
  if (liveMainConfig.bannerEnabled && liveMainConfig.bannerText) keys.push(`b:${liveMainConfig.bannerText}`);
  if (liveMods[0]) keys.push(`m:${liveMods[0].id}`);
  if (liveProducts[0]) keys.push(`p:${liveProducts[0].id}`);
  if (liveUploads[0]) keys.push(`u:${liveUploads[0].id}`);
  if (livePolls[0]) keys.push(`pl:${livePolls[0].id}`);
  return keys.join("|");
}

function renderNotifications() {
  const listEl = document.getElementById("notifList");
  const dotEl = document.getElementById("notifDot");
  if (!listEl) return;

  const items = [];
  if (liveMainConfig.bannerEnabled && liveMainConfig.bannerText) {
    items.push({
      icon: "megaphone",
      title: liveMainConfig.bannerText,
      sub: "Announcement",
      action: () => {
        if (liveMainConfig.bannerLink && isSafeUrl(liveMainConfig.bannerLink)) {
          window.open(liveMainConfig.bannerLink, effectivePrefs.newTabLinks ? "_blank" : "_self", "noopener,noreferrer");
        }
      }
    });
  }
  if (liveMods[0]) {
    const m = liveMods[0];
    items.push({ icon: "blocks", title: `New Mod: ${m.title}`, sub: m.edition || "Java", action: () => openModModal(m) });
  }
  const latestPng = liveUploads.find((u) => u.type === "PNG");
  if (latestPng) {
    items.push({ icon: "layers", title: `New PNG: ${latestPng.title}`, sub: "Minecraft PNGs", action: () => openPngPreview(latestPng) });
  }
  if (liveProducts[0]) {
    const p = liveProducts[0];
    items.push({ icon: "shopping-bag", title: `New Product: ${p.title}`, sub: formatPriceText(p.price), action: () => openProductDetailModal(p) });
  }
  if (livePolls[0]) {
    const pl = livePolls[0];
    items.push({ icon: "bar-chart-2", title: `Live Poll: ${pl.question}`, sub: "Tap to vote", action: () => switchSection("polls") });
  }

  if (!items.length) {
    listEl.innerHTML = `<div class="notif-empty">No new announcements.</div>`;
    dotEl?.classList.add("hidden");
    return;
  }

  listEl.innerHTML = "";
  items.forEach((it) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "notif-item";
    btn.innerHTML = `<i data-lucide="${it.icon}"></i><div><strong>${escapeHtml(it.title)}</strong><span>${escapeHtml(it.sub)}</span></div>`;
    btn.addEventListener("click", () => {
      document.getElementById("notifDropdown")?.classList.remove("open");
      it.action();
    });
    listEl.appendChild(btn);
  });

  const latestKey = computeLatestNotifKey();
  const seenKey = localStorage.getItem("mh_last_notif_key") || "";
  if (dotEl) dotEl.classList.toggle("hidden", latestKey === seenKey);
  refreshIcons();
}

// Smooth Scroll-to-Top Arrow
const scrollTopBtn = document.getElementById("scrollTopBtn");
let scrollAnimFrame = null;
window.addEventListener("scroll", () => {
  if (!scrollTopBtn) return;
  scrollTopBtn.classList.toggle("hidden", window.scrollY < 260);
}, { passive: true });

scrollTopBtn?.addEventListener("click", (e) => {
  e.preventDefault();
  fireTapFeedback(540);
  if (scrollAnimFrame) cancelAnimationFrame(scrollAnimFrame);
  const startY = window.scrollY;
  if (startY <= 0) return;

  const duration = effectivePrefs.reduceMotion ? 0 : Math.min(520, Math.max(280, startY * 0.25));
  if (duration === 0) return window.scrollTo(0, 0);
  const startTime = performance.now();

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    window.scrollTo(0, Math.round(startY * (1 - eased)));
    if (t < 1) scrollAnimFrame = requestAnimationFrame(step);
    else scrollAnimFrame = null;
  }
  scrollAnimFrame = requestAnimationFrame(step);
});

/* ==========================================================================
   11. HOME GAMING HUB (GLOBAL SEARCH + FEATURE #14 HISTORY + 3 SHOWCASE COLS)
   ========================================================================== */
function getSearchHistory() {
  try {
    const raw = localStorage.getItem("mh_search_history");
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveSearchHistoryTerm(term) {
  if (!effectivePrefs.searchHistory) return;
  const clean = String(term || "").trim();
  if (clean.length < 2) return;
  const next = [clean, ...getSearchHistory().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
  try {
    localStorage.setItem("mh_search_history", JSON.stringify(next));
  } catch {}
  renderSearchHistoryChips();
}

function renderSearchHistoryChips() {
  const row = document.getElementById("homeSearchHistoryRow");
  if (!row) return;
  const hist = effectivePrefs.searchHistory ? getSearchHistory() : [];
  if (!hist.length) {
    row.classList.add("hidden");
    row.innerHTML = "";
    return;
  }
  row.classList.remove("hidden");
  row.innerHTML = "";
  hist.forEach((term) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "search-history-chip";
    chip.textContent = term;
    chip.addEventListener("click", () => {
      if (homeSearchInput) homeSearchInput.value = term;
      runHomeSearch(false);
    });
    row.appendChild(chip);
  });
}

function getAllSearchableItems() {
  return [
    ...liveMods.map((m) => ({ ...m, type: "Mod" })),
    ...liveUploads.map((u) => ({ ...u })),
    ...liveProducts.map((p) => ({ ...p, type: "Product" }))
  ];
}

function searchAllContent(term) {
  const clean = String(term || "").trim();
  if (!clean) return [];
  return getAllSearchableItems().filter((item) =>
    matchesHiddenSearch(clean, [item.title, item.description, item.subtitle, item.hashtags, item.version, item.price, item.author])
  );
}

const homeSearchForm = document.getElementById("homeGlobalSearchForm");
const homeSearchInput = document.getElementById("homeGlobalSearchInput");
const homeResultsBox = document.getElementById("homeSearchResultsBox");
const homeResultsGrid = document.getElementById("homeSearchResultsGrid");
const homeResultsCount = document.getElementById("homeSearchResultsCount");

function runHomeSearch(recordHistory = true) {
  const term = (homeSearchInput?.value || "").trim();
  if (!term) {
    homeResultsBox?.classList.add("hidden");
    return;
  }
  if (recordHistory) saveSearchHistoryTerm(term);

  const matches = searchAllContent(term);
  homeResultsBox?.classList.remove("hidden");
  homeResultsCount.textContent = `Results for "${term}" (${matches.length})`;
  homeResultsGrid.innerHTML = "";
  if (!matches.length) {
    homeResultsGrid.innerHTML = `<div class="empty-card">No matching mods, PNGs, products, or posts found.</div>`;
  } else {
    matches.slice(0, 18).forEach((item) => homeResultsGrid.appendChild(buildItemCard(item)));
  }
  refreshIcons();
}

homeSearchForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runHomeSearch(true);
});

homeSearchInput?.addEventListener("input", () => {
  if (!homeSearchInput.value.trim()) homeResultsBox?.classList.add("hidden");
});

document.getElementById("homeClearSearchBtn")?.addEventListener("click", () => {
  if (homeSearchInput) homeSearchInput.value = "";
  homeResultsBox?.classList.add("hidden");
});

// Topbar Quick Global Search Modal
const globalSearchInput = document.getElementById("globalSearchModalInput");
const globalSearchResults = document.getElementById("globalSearchModalResults");

document.getElementById("topSearchBtn")?.addEventListener("click", () => {
  fireTapFeedback(560);
  openModal("globalSearchModal");
  setTimeout(() => globalSearchInput?.focus(), 140);
});

function runGlobalModalSearch(recordHistory = false) {
  const term = (globalSearchInput?.value || "").trim();
  if (!globalSearchResults) return;
  if (!term) {
    globalSearchResults.innerHTML = `<div class="empty-card">Type to search across Mods, PNGs, Products & Community Posts.</div>`;
    return;
  }
  if (recordHistory) saveSearchHistoryTerm(term);
  const matches = searchAllContent(term);
  globalSearchResults.innerHTML = "";
  if (!matches.length) {
    globalSearchResults.innerHTML = `<div class="empty-card">No matches found for "${escapeHtml(term)}".</div>`;
  } else {
    matches.slice(0, 18).forEach((item) => globalSearchResults.appendChild(buildItemCard(item)));
  }
  refreshIcons();
}

globalSearchInput?.addEventListener("input", () => runGlobalModalSearch(false));
document.getElementById("globalSearchModalForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  runGlobalModalSearch(true);
});

function buildHomeMiniCard(item, kind) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "hub-mini-card";

  let thumbCls = "hub-mini-thumb";
  let fallbackIcon = "blocks";
  let subText = "";
  let subCls = "hub-mini-sub";
  let metaHtml = "";

  if (kind === "png") {
    thumbCls += " is-png";
    fallbackIcon = "layers";
    subText = `PNG by ${item.author || "Admin"}`;
    subCls += " card-author-line";
    metaHtml = `<span><i data-lucide="heart" style="width:12px;height:12px;vertical-align:-2px;"></i> ${(item.likes || []).length}</span>`;
  } else if (kind === "mod") {
    fallbackIcon = "blocks";
    subText = `${item.edition || "Java"} · ${item.version || "Latest"}`;
    metaHtml = `<span>${Number(item.views || 0)} views</span><span>•</span><span>${(item.likes || []).length} likes</span>`;
  } else if (kind === "product") {
    thumbCls += " is-product";
    fallbackIcon = "shopping-bag";
    const orig = formatPriceText(item.originalPrice || item.cutPrice || "");
    const now = formatPriceText(item.price || "");
    const disc = formatDiscountBadge(item.discountPercent || item.discount || "", item.originalPrice || item.cutPrice, item.price);
    subText = item.description || "Curated gear pick";
    metaHtml = `
      ${orig ? `<span class="prod-price-orig">${escapeHtml(orig)}</span>` : ""}
      ${now ? `<span class="prod-price-now" style="font-size:0.84rem;">${escapeHtml(now)}</span>` : ""}
      ${disc ? `<span class="prod-discount-badge" style="font-size:0.65rem;padding:1px 6px;">${escapeHtml(disc)}</span>` : ""}
    `;
  }

  const thumbContent = isSafeImgSrc(item.thumb)
    ? `<img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
    : `<i data-lucide="${fallbackIcon}"></i>`;

  btn.innerHTML = `
    <div class="${thumbCls}">${thumbContent}</div>
    <div class="hub-mini-info">
      <div class="hub-mini-title">${escapeHtml(item.title)}</div>
      <div class="${subCls}">${escapeHtml(subText)}</div>
      <div class="hub-mini-meta">${metaHtml}</div>
    </div>
  `;

  btn.addEventListener("click", () => {
    fireTapFeedback(520);
    if (kind === "png") openPngPreview(item);
    else if (kind === "mod") openModModal(item);
    else if (kind === "product") openProductDetailModal(item);
  });

  return btn;
}

function renderHomeShowcase() {
  const resBox = document.getElementById("homeFeaturedResources");
  const modBox = document.getElementById("homeTrendingMods");
  const prodBox = document.getElementById("homeFeaturedProducts");

  if (resBox) {
    const pngs = liveUploads.filter((u) => u.type === "PNG").slice(0, 3);
    resBox.innerHTML = "";
    if (!pngs.length) {
      resBox.innerHTML = `<div class="hub-empty-mini">No PNGs uploaded yet.</div>`;
    } else {
      pngs.forEach((p) => resBox.appendChild(buildHomeMiniCard(p, "png")));
    }
  }

  if (modBox) {
    const mods = [...liveMods]
      .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || Number(b.views || 0) - Number(a.views || 0))
      .slice(0, 3);
    modBox.innerHTML = "";
    if (!mods.length) {
      modBox.innerHTML = `<div class="hub-empty-mini">No mods published yet.</div>`;
    } else {
      mods.forEach((m) => modBox.appendChild(buildHomeMiniCard(m, "mod")));
    }
  }

  if (prodBox) {
    const prods = liveProducts.slice(0, 3);
    prodBox.innerHTML = "";
    if (!prods.length) {
      prodBox.innerHTML = `<div class="hub-empty-mini">No products listed yet.</div>`;
    } else {
      prods.forEach((p) => prodBox.appendChild(buildHomeMiniCard(p, "product")));
    }
  }
}

/* ==========================================================================
   12. SOCIAL LINKS SECTION (BEACONS.AI STYLE — BLUE TICK ONLY)
   ========================================================================== */
function isLinkScheduledNow(link) {
  const now = todayUTC();
  if (link.startDate && now < link.startDate) return false;
  if (link.endDate && now > link.endDate) return false;
  return true;
}

function renderPublicSocialLinks() {
  const wrap = document.getElementById("socialLinksWrap");
  const card = document.getElementById("slProfileCard");
  if (!wrap || !card) return;

  const fontName = socialProfile.fontFamily || socialProfile.font || "Plus Jakarta Sans";
  wrap.style.setProperty("--sl-font", SL_FONT_MAP[fontName] || SL_FONT_MAP["Plus Jakarta Sans"]);

  const pAlign = ["left", "center", "right"].includes(socialProfile.profileAlign)
    ? socialProfile.profileAlign
    : "center";
  card.classList.remove("align-left", "align-center", "align-right");
  card.classList.add(`align-${pAlign}`);

  const name = socialProfile.name || "Rehan";
  const avEl = document.getElementById("slProfileAvatar");
  if (avEl) {
    avEl.innerHTML = isSafeImgSrc(socialProfile.avatar)
      ? `<img src="${escapeHtml(socialProfile.avatar)}" alt="${escapeHtml(name)}" />`
      : `<span>${escapeHtml(name.charAt(0).toUpperCase())}</span>`;
  }

  document.getElementById("slProfileName").textContent = name;
  document.getElementById("slProfileBio").textContent = socialProfile.bio || "";
  document.getElementById("slVerifiedBadge")?.classList.toggle("hidden", socialProfile.showVerified === false);
  document.getElementById("slNewsletterCard")?.classList.toggle("hidden", socialProfile.newsletterEnabled === false);

  const row = document.getElementById("slSocialIconsRow");
  if (row) {
    const s = socialProfile.socials || {};
    const iconDefs = [
      { key: "youtube", label: "YouTube", icon: "youtube" },
      { key: "instagram", label: "Instagram", icon: "instagram" },
      { key: "facebook", label: "Facebook", icon: "facebook" },
      { key: "snapchat", label: "Snapchat", icon: "ghost" },
      { key: "x", label: "X (Twitter)", icon: "twitter" },
      { key: "beacons", label: "Beacons", icon: "sparkles" },
      { key: "email", label: "Email", icon: "mail", isMail: true }
    ];
    row.innerHTML = iconDefs
      .filter((d) => Boolean(s[d.key]))
      .map((d) => {
        const raw = String(s[d.key]).trim();
        const href = d.isMail && !raw.startsWith("mailto:") ? `mailto:${raw}` : raw;
        if (!isSafeUrl(href)) return "";
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="sl-social-icon" title="${d.label}" aria-label="${d.label}"><i data-lucide="${d.icon}"></i></a>`;
      })
      .join("");
  }

  const container = document.getElementById("slLinksContainer");
  if (!container) return;
  container.innerHTML = "";

  const activeLinks = liveSocialLinks.filter((l) => l.visible !== false && isLinkScheduledNow(l));
  if (!activeLinks.length) {
    container.innerHTML = `<div class="empty-card">No links published yet.</div>`;
    return;
  }

  const defaultTextAlign = ["left", "center", "right"].includes(socialProfile.linksTextAlign)
    ? socialProfile.linksTextAlign
    : "left";

  activeLinks.forEach((link) => {
    const rawUrl = String(link.url || "#").trim();
    if (!isSafeUrl(rawUrl)) return;

    const a = document.createElement("a");
    const tAlign = ["left", "center", "right"].includes(link.textAlign) ? link.textAlign : defaultTextAlign;
    a.className = `sl-link-card text-${tAlign}`;
    const isInternal = rawUrl.startsWith("#");
    a.href = rawUrl;
    if (!isInternal) {
      a.target = effectivePrefs.newTabLinks ? "_blank" : "_self";
      if (effectivePrefs.newTabLinks) a.rel = "noopener noreferrer";
    }

    const iconHTML = isSafeImgSrc(link.customIconUrl)
      ? `<img src="${escapeHtml(link.customIconUrl)}" alt="" />`
      : `<i data-lucide="${escapeHtml(link.icon || "link")}"></i>`;

    a.innerHTML = `
      <div class="sl-link-icon">${iconHTML}</div>
      <div class="sl-link-text">
        <strong>${escapeHtml(link.title)}</strong>
        ${link.description ? `<span>${escapeHtml(link.description)}</span>` : ""}
      </div>
      <i data-lucide="chevron-right" class="sl-link-arrow"></i>
    `;

    a.addEventListener("click", (e) => {
      trackSocialEvent("click", link.id);
      if (isInternal) {
        e.preventDefault();
        switchSection(rawUrl.replace("#", ""));
      }
    });
    container.appendChild(a);
  });

  applyExternalLinkTargets();
}

document.getElementById("openPrivacyModalBtn")?.addEventListener("click", () => openModal("privacyModal"));

document.getElementById("slNewsletterForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("slNewsletterEmail");
  const msgEl = document.getElementById("slNewsletterMsg");
  const btn = document.getElementById("slNewsletterBtn");
  const email = input.value.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return showBoxMsg(msgEl, "Please enter a valid email address.", "error");
  }

  btn.disabled = true;
  try {
    await setDoc(doc(db, "newsletter_subscribers", email), {
      email,
      active: true,
      subscribedAt: new Date().toISOString()
    });
    showBoxMsg(msgEl, "Subscribed! Thank you for joining.", "success");
    input.value = "";
  } catch (err) {
    if (err?.code === "permission-denied") {
      showBoxMsg(msgEl, "You are already subscribed!", "success");
      input.value = "";
    } else {
      showBoxMsg(msgEl, "Could not subscribe right now.", "error");
    }
  } finally {
    btn.disabled = false;
  }
});

/* ==========================================================================
   13. MODS SECTION
   ========================================================================== */
const modsSearchInput = document.getElementById("modsSearchInput");
const modsSearchClear = document.getElementById("modsSearchClear");
const modsSortSelect = document.getElementById("modsSortSelect");

document.querySelectorAll(".edition-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    fireTapFeedback(540);
    activeModEdition = tab.dataset.edition;
    document.querySelectorAll(".edition-tab").forEach((t) => t.classList.toggle("active", t === tab));
    if (modsSearchInput) {
      modsSearchInput.value = modSearchByEdition[activeModEdition] || "";
      modsSearchInput.placeholder = `Search ${activeModEdition} mods...`;
      modsSearchClear?.classList.toggle("hidden", !modsSearchInput.value);
    }
    renderMods();
    refreshIcons();
  });
});

modsSearchInput?.addEventListener("input", () => {
  modSearchByEdition[activeModEdition] = modsSearchInput.value;
  modsSearchClear?.classList.toggle("hidden", !modsSearchInput.value);
  renderMods();
  refreshIcons();
});

modsSearchClear?.addEventListener("click", () => {
  modsSearchInput.value = "";
  modSearchByEdition[activeModEdition] = "";
  modsSearchClear.classList.add("hidden");
  renderMods();
  refreshIcons();
});

modsSortSelect?.addEventListener("change", () => {
  renderMods();
  refreshIcons();
});

function renderMods() {
  const grid = document.getElementById("modsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const term = modSearchByEdition[activeModEdition] || "";
  const list = liveMods.filter((m) => {
    if ((m.edition || "Java") !== activeModEdition) return false;
    return matchesHiddenSearch(term, [m.title, m.subtitle, m.hashtags, m.version]);
  });

  const sortBy = modsSortSelect?.value || "newest";
  if (sortBy === "views") {
    list.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
  } else if (sortBy === "likes") {
    list.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
  } else if (sortBy === "az") {
    list.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
  } else {
    list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }

  if (!list.length) {
    grid.innerHTML = `<div class="empty-card">No ${escapeHtml(activeModEdition)} mods found.</div>`;
    return;
  }

  list.forEach((mod) => grid.appendChild(buildItemCard(mod)));
}

async function openModModal(mod) {
  activeModModalItem = mod;
  renderModModalContent(mod);
  openModal("modDetailModal");
  try {
    await updateDoc(doc(db, "mods", mod.id), { views: increment(1) });
  } catch {}
}

function renderModModalContent(mod) {
  document.getElementById("modModalTitle").textContent = mod.title || "Mod";
  const img = document.getElementById("modModalImg");
  img.src = isSafeImgSrc(mod.thumb) ? mod.thumb : "";
  img.classList.toggle("hidden", !isSafeImgSrc(mod.thumb));
  document.getElementById("modModalDesc").textContent = mod.subtitle || "No description.";
  document.getElementById("modModalViews").textContent = `${mod.views || 0} views`;
  document.getElementById("modModalLikes").textContent = `${(mod.likes || []).length} likes`;

  const tags = [mod.edition || "Java", mod.version, mod.loader, mod.category, mod.environment].filter(Boolean);
  document.getElementById("modModalTags").innerHTML = tags.map((t) => `<span class="item-badge">${escapeHtml(t)}</span>`).join("");

  const mr = document.getElementById("btnModrinth");
  const cf = document.getElementById("btnCurseforge");
  const mrUrl = mod.modrinthUrl || mod.url || "";
  const cfUrl = mod.curseforgeUrl || "";

  mr.href = isSafeUrl(mrUrl) ? mrUrl : "#";
  mr.classList.toggle("hidden", !isSafeUrl(mrUrl));
  cf.href = isSafeUrl(cfUrl) ? cfUrl : "#";
  cf.classList.toggle("hidden", !isSafeUrl(cfUrl));
  applyExternalLinkTargets();

  const comments = mod.comments || [];
  document.getElementById("modCommentsList").innerHTML = comments.length
    ? comments.map((c) => `<div class="comment-item"><strong>${escapeHtml(c.author)} ${c.isOwner ? VERIFIED_BADGE_INLINE : ""}</strong> ${escapeHtml(c.text)}</div>`).join("")
    : `<p class="item-sub">No comments yet.</p>`;
}

document.getElementById("btnModrinth")?.addEventListener("click", () => trackSiteMetric("downloads"));
document.getElementById("btnCurseforge")?.addEventListener("click", () => trackSiteMetric("downloads"));
document.getElementById("shareModBtn")?.addEventListener("click", () => {
  navigator.clipboard?.writeText(window.location.href);
  showToast("Link copied!");
});

document.getElementById("modCommentForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return openAuthModal("Sign in to comment.");
  if (currentUser.banned) return showToast("Your account is restricted.");
  const input = document.getElementById("modCommentInput");
  const text = input.value.trim();
  if (!text || !activeModModalItem) return;

  await updateDoc(doc(db, "mods", activeModModalItem.id), {
    comments: [
      ...(activeModModalItem.comments || []),
      {
        author: currentUser.displayName || currentUser.username,
        isOwner: isOwnerUser(currentUser),
        text,
        createdAt: new Date().toISOString()
      }
    ]
  });
  input.value = "";
  await awardXp(10, "Comment");
});

/* ==========================================================================
   14. MINECRAFT PNGS SECTION
   ========================================================================== */
const pngSearchInput = document.getElementById("pngSearchInput");
const pngSearchClear = document.getElementById("pngSearchClear");

pngSearchInput?.addEventListener("input", () => {
  pngSearchClear?.classList.toggle("hidden", !pngSearchInput.value);
  renderPngs();
  refreshIcons();
});

pngSearchClear?.addEventListener("click", () => {
  pngSearchInput.value = "";
  pngSearchClear.classList.add("hidden");
  renderPngs();
  refreshIcons();
});

function renderPngs() {
  const grid = document.getElementById("pngGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const term = pngSearchInput?.value || "";
  const list = liveUploads.filter((item) => {
    if (item.type !== "PNG") return false;
    return matchesHiddenSearch(term, [item.title, item.hashtags]);
  });

  if (!list.length) {
    grid.innerHTML = `<div class="empty-card">No Minecraft PNGs found.</div>`;
    return;
  }

  list.forEach((png) => grid.appendChild(buildItemCard(png)));
}

function openPngPreview(item) {
  activePngPreview = item;
  document.getElementById("pngPreviewTitle").textContent = item.title || "Minecraft PNG";
  document.getElementById("pngPreviewImg").src = isSafeImgSrc(item.thumb) ? item.thumb : "";
  document.getElementById("pngPreviewAuthor").textContent = `Uploaded by ${item.author || "Admin"}`;
  openModal("pngPreviewModal");
}

document.getElementById("sharePngBtn")?.addEventListener("click", () => {
  navigator.clipboard?.writeText(window.location.href);
  showToast("Link copied!");
});

document.getElementById("pngDownloadBtn")?.addEventListener("click", async () => {
  if (!activePngPreview?.thumb || !isSafeImgSrc(activePngPreview.thumb)) {
    return showToast("No image available.");
  }
  fireTapFeedback(660);
  const downloadedId = activePngPreview.id;
  try {
    const a = document.createElement("a");
    if (activePngPreview.thumb.startsWith("data:")) {
      a.href = activePngPreview.thumb;
    } else {
      const resp = await fetch(activePngPreview.thumb);
      const blob = await resp.blob();
      a.href = URL.createObjectURL(blob);
    }
    a.download = `${(activePngPreview.title || "minecraft_png").replace(/[^a-z0-9]/gi, "_")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    trackSiteMetric("downloads");
    const gaveXp = await awardXpOnceToday(`png_${downloadedId}`, 20, "PNG Download");
    if (!gaveXp) showToast("Downloading PNG...");
  } catch {
    window.open(activePngPreview.thumb, effectivePrefs.newTabLinks ? "_blank" : "_self", "noopener,noreferrer");
    trackSiteMetric("downloads");
    await awardXpOnceToday(`png_${downloadedId}`, 20, "PNG Download");
  }
});

/* ==========================================================================
   15. PRODUCTS SECTION (SAVE TO CART + OPTIONAL DISCOUNT PILL + ZOOM VIEWER)
   ========================================================================== */
const prodSearchInput = document.getElementById("productsSearchInput");
const prodSearchClear = document.getElementById("productsSearchClear");

prodSearchInput?.addEventListener("input", () => {
  prodSearchClear?.classList.toggle("hidden", !prodSearchInput.value);
  renderProducts();
  refreshIcons();
});

prodSearchClear?.addEventListener("click", () => {
  prodSearchInput.value = "";
  prodSearchClear.classList.add("hidden");
  renderProducts();
  refreshIcons();
});

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const term = prodSearchInput?.value || "";
  const list = liveProducts.filter((p) => {
    return matchesHiddenSearch(term, [p.title, p.description, p.subtitle, p.price, p.hashtags]);
  });

  if (!list.length) {
    grid.innerHTML = `<div class="empty-card">No products found.</div>`;
    return;
  }

  list.forEach((product) => grid.appendChild(buildProductCard(product)));
}

function buildProductCard(prod, options = {}) {
  const inCart = isProductInCart(prod.id);
  const card = document.createElement("div");
  card.className = "item-card clickable";

  const origText = formatPriceText(prod.originalPrice || prod.cutPrice || "");
  const nowText = formatPriceText(prod.price || "");
  const discText = formatDiscountBadge(prod.discountPercent || prod.discount || "", prod.originalPrice || prod.cutPrice, prod.price);
  const thumb = isSafeImgSrc(prod.thumb)
    ? `<img src="${escapeHtml(prod.thumb)}" alt="${escapeHtml(prod.title)}" loading="lazy" />`
    : `<div class="thumb-placeholder"><i data-lucide="shopping-bag"></i></div>`;

  // .card-discount-pill shows ONLY when Feature #15 is enabled
  card.innerHTML = `
    ${discText ? `<span class="card-discount-pill">${escapeHtml(discText)}</span>` : ""}
    <button type="button" class="card-save-top ${inCart ? "saved" : ""}" title="${inCart ? "In Cart (Remove)" : "Save to Cart"}" aria-label="${inCart ? "Remove from cart" : "Save to cart"}">
      <i data-lucide="${inCart ? "bookmark-check" : "bookmark"}"></i>
    </button>
    <div class="item-thumb product-thumb">${thumb}</div>
    <div class="item-body">
      <div class="item-title truncate-1">${escapeHtml(prod.title)}</div>
      <div class="prod-price-line">
        ${origText ? `<span class="prod-price-orig">${escapeHtml(origText)}</span>` : ""}
        ${nowText ? `<span class="prod-price-now">${escapeHtml(nowText)}</span>` : ""}
      </div>
      ${options.inCart ? `<div style="margin-top:6px;"><button type="button" class="btn-danger-ghost remove-cart-btn">Remove</button></div>` : ""}
    </div>
  `;

  card.querySelector(".card-save-top").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleCartItem(prod);
  });

  const removeBtn = card.querySelector(".remove-cart-btn");
  if (removeBtn) {
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleCartItem(prod);
    });
  }

  card.addEventListener("click", () => openProductDetailModal(prod));
  return card;
}

function isProductInCart(productId) {
  return Boolean(currentUser?.cart?.some((item) => item.id === productId));
}

function openProductDetailModal(prod) {
  activeProductItem = prod;
  renderProductDetailModal(prod);
  openModal("productDetailModal");
  awardXpOnceToday(`pview_${prod.id}`, 5, "Product View");
}

function renderProductDetailModal(prod) {
  const img = document.getElementById("pdImg");
  img.src = isSafeImgSrc(prod.thumb) ? prod.thumb : "";
  document.getElementById("pdTitle").textContent = prod.title || "Product";

  const descEl = document.getElementById("pdDesc");
  const descText = prod.description || prod.subtitle || "";
  descEl.textContent = descText;
  descEl.classList.toggle("hidden", !descText);

  const rawOrig = prod.originalPrice || prod.cutPrice || "";
  const rawNow = prod.price || "";
  const origEl = document.getElementById("pdOrigPrice");
  const nowEl = document.getElementById("pdPrice");
  const discEl = document.getElementById("pdDiscount");

  if (rawOrig) {
    origEl.textContent = formatPriceText(rawOrig);
    origEl.classList.remove("hidden");
  } else {
    origEl.classList.add("hidden");
  }

  nowEl.textContent = formatPriceText(rawNow) || "Check price";

  const discBadgeText = formatDiscountBadge(prod.discountPercent || prod.discount || "", rawOrig, rawNow);
  if (discBadgeText) {
    discEl.textContent = discBadgeText;
    discEl.classList.remove("hidden");
  } else {
    discEl.classList.add("hidden");
  }

  const cartBtn = document.getElementById("pdAddCartBtn");
  const inCart = isProductInCart(prod.id);
  cartBtn.innerHTML = inCart
    ? `<i data-lucide="check"></i><span>In Cart (Remove)</span>`
    : `<i data-lucide="shopping-cart"></i><span>Add to Cart</span>`;

  const buyBtn = document.getElementById("pdBuyNowBtn");
  const buyUrl = prod.url || "";
  if (isSafeUrl(buyUrl)) {
    buyBtn.href = buyUrl;
    buyBtn.classList.remove("hidden");
  } else {
    buyBtn.href = "#";
    buyBtn.classList.add("hidden");
  }
  applyExternalLinkTargets();
  refreshIcons();
}

async function toggleCartItem(prod) {
  if (!currentUser) {
    return openAuthModal("Sign in to save products to your cart.", () => toggleCartItem(prod));
  }
  fireTapFeedback(580);
  const cart = Array.isArray(currentUser.cart) ? [...currentUser.cart] : [];
  const idx = cart.findIndex((i) => i.id === prod.id);

  if (idx > -1) {
    cart.splice(idx, 1);
    showToast("Removed from your cart.");
  } else {
    cart.unshift({
      id: prod.id,
      type: "Product",
      title: prod.title || "Product",
      thumb: prod.thumb || "",
      price: formatPriceText(prod.price || ""),
      originalPrice: formatPriceText(prod.originalPrice || prod.cutPrice || ""),
      discountPercent: prod.discountPercent || prod.discount || "",
      description: prod.description || prod.subtitle || "",
      url: prod.url || ""
    });
    showToast("Saved to your cart!");
  }

  currentUser.cart = cart;
  try {
    await updateDoc(doc(db, "users", currentUser.id), { cart });
  } catch {}

  if (activeProductItem && activeProductItem.id === prod.id) {
    renderProductDetailModal(activeProductItem);
  }
  renderProducts();
  renderProfilePage();
  refreshIcons();
}

document.getElementById("pdAddCartBtn")?.addEventListener("click", () => {
  if (activeProductItem) toggleCartItem(activeProductItem);
});

document.getElementById("pdBuyNowBtn")?.addEventListener("click", () => {
  if (!activeProductItem) return;
  fireTapFeedback(680);
  trackSiteMetric("productClicks", activeProductItem.id);
  awardXpOnceToday(`pbuy_${activeProductItem.id}`, 30, "Product Buy Click");
});

/* ---- Interactive Product Image Zoom Viewer ---- */
const zoomViewport = document.getElementById("zoomViewport");
const zoomImg = document.getElementById("zoomImg");
const zoomRangeInput = document.getElementById("zoomRangeInput");
const zoomPctLabel = document.getElementById("zoomPctLabel");

let zoomScale = 1;
let zoomX = 0;
let zoomY = 0;
const activeZoomPointers = new Map();
let lastPinchDist = null;
let zoomDragStartX = 0;
let zoomDragStartY = 0;

function applyZoomTransform() {
  if (!zoomImg) return;
  const maxPan = Math.max(0, (zoomScale - 1) * 260);
  zoomX = Math.max(-maxPan, Math.min(maxPan, zoomX));
  zoomY = Math.max(-maxPan, Math.min(maxPan, zoomY));
  zoomImg.style.transform = `translate(${zoomX}px, ${zoomY}px) scale(${zoomScale})`;
  if (zoomRangeInput) zoomRangeInput.value = String(zoomScale);
  if (zoomPctLabel) zoomPctLabel.textContent = `${Math.round(zoomScale * 100)}%`;
}

function setZoomScale(nextScale) {
  zoomScale = Math.min(4, Math.max(1, Math.round(nextScale * 10) / 10));
  if (zoomScale === 1) {
    zoomX = 0;
    zoomY = 0;
  }
  applyZoomTransform();
}

function resetZoomState() {
  zoomScale = 1;
  zoomX = 0;
  zoomY = 0;
  activeZoomPointers.clear();
  lastPinchDist = null;
  zoomViewport?.classList.remove("is-dragging");
  applyZoomTransform();
}

function openProductZoomViewer() {
  if (!activeProductItem || !isSafeImgSrc(activeProductItem.thumb)) return;
  document.getElementById("zoomModalTitle").textContent = activeProductItem.title || "Product Preview";
  if (zoomImg) zoomImg.src = activeProductItem.thumb;
  resetZoomState();
  openModal("productZoomModal");
}

const pdImgBox = document.getElementById("pdImgBox");
pdImgBox?.addEventListener("click", openProductZoomViewer);
pdImgBox?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    openProductZoomViewer();
  }
});

document.getElementById("zoomInBtn")?.addEventListener("click", () => setZoomScale(zoomScale + 0.4));
document.getElementById("zoomOutBtn")?.addEventListener("click", () => setZoomScale(zoomScale - 0.4));
document.getElementById("zoomResetBtn")?.addEventListener("click", resetZoomState);
zoomRangeInput?.addEventListener("input", () => setZoomScale(parseFloat(zoomRangeInput.value) || 1));

zoomViewport?.addEventListener("wheel", (e) => {
  e.preventDefault();
  setZoomScale(zoomScale + (e.deltaY < 0 ? 0.25 : -0.25));
}, { passive: false });

zoomViewport?.addEventListener("dblclick", () => {
  setZoomScale(zoomScale > 1.2 ? 1 : 2.2);
});

zoomViewport?.addEventListener("pointerdown", (e) => {
  activeZoomPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  zoomViewport.setPointerCapture?.(e.pointerId);
  if (activeZoomPointers.size === 1 && zoomScale > 1) {
    zoomDragStartX = e.clientX - zoomX;
    zoomDragStartY = e.clientY - zoomY;
    zoomViewport.classList.add("is-dragging");
  }
  if (activeZoomPointers.size === 2) {
    const pts = Array.from(activeZoomPointers.values());
    lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }
});

zoomViewport?.addEventListener("pointermove", (e) => {
  if (!activeZoomPointers.has(e.pointerId)) return;
  activeZoomPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activeZoomPointers.size === 2) {
    const pts = Array.from(activeZoomPointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    if (lastPinchDist && dist > 10) {
      setZoomScale(zoomScale * (dist / lastPinchDist));
    }
    lastPinchDist = dist;
  } else if (activeZoomPointers.size === 1 && zoomScale > 1) {
    zoomX = e.clientX - zoomDragStartX;
    zoomY = e.clientY - zoomDragStartY;
    applyZoomTransform();
  }
});

["pointerup", "pointercancel"].forEach((ev) => {
  zoomViewport?.addEventListener(ev, (e) => {
    activeZoomPointers.delete(e.pointerId);
    if (activeZoomPointers.size < 2) lastPinchDist = null;
    if (activeZoomPointers.size === 0) zoomViewport.classList.remove("is-dragging");
  });
});

/* ==========================================================================
   16. COMMUNITY POSTS
   ========================================================================== */
const commSearch = document.getElementById("communitySearchInput");
const commClear = document.getElementById("communitySearchClear");

commSearch?.addEventListener("input", () => {
  commClear?.classList.toggle("hidden", !commSearch.value);
  renderCommunityPosts();
  refreshIcons();
});

commClear?.addEventListener("click", () => {
  commSearch.value = "";
  commClear.classList.add("hidden");
  renderCommunityPosts();
  refreshIcons();
});

function renderCommunityPosts() {
  const grid = document.getElementById("communityGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const term = commSearch?.value || "";
  const list = liveUploads.filter((u) => {
    if (u.type !== "Community") return false;
    return matchesHiddenSearch(term, [u.title, u.description, u.hashtags, u.author]);
  });

  if (!list.length) {
    grid.innerHTML = `<div class="empty-card">No community posts found.</div>`;
    return;
  }

  list.forEach((post) => grid.appendChild(buildItemCard(post)));
}

function openPostDetailModal(post, focusComment = false) {
  activeDetailPost = post;
  renderPostDetailModal(post);
  openModal("postDetailModal");
  if (focusComment) {
    setTimeout(() => document.getElementById("postDetailCommentInput")?.focus(), 180);
  }
}

function renderPostDetailModal(post) {
  document.getElementById("postDetailHeaderTitle").textContent = post.author ? `Post by ${post.author}` : "Community Post";
  const img = document.getElementById("postDetailImg");
  img.src = isSafeImgSrc(post.thumb) ? post.thumb : "";
  img.classList.toggle("hidden", !isSafeImgSrc(post.thumb));

  document.getElementById("postDetailTitle").textContent = post.title || "";
  document.getElementById("postDetailAuthor").innerHTML = `by ${escapeHtml(post.author || "User")} ${post.isOwner ? VERIFIED_BADGE_INLINE : ""}`;

  const descEl = document.getElementById("postDetailDesc");
  descEl.textContent = post.description || "";
  descEl.classList.toggle("hidden", !post.description);

  const likes = post.likes || [];
  const liked = Boolean(currentUser && likes.includes(currentUser.id));
  const likeBtn = document.getElementById("postDetailLikeBtn");
  likeBtn.style.color = liked ? "var(--danger)" : "";
  document.getElementById("postDetailLikeCount").textContent = likes.length;

  const saved = isItemInAnyCollection(post.id);
  const saveBtn = document.getElementById("postDetailSaveBtn");
  saveBtn.innerHTML = saved
    ? `<i data-lucide="bookmark-check"></i><span>Saved</span>`
    : `<i data-lucide="bookmark"></i><span>Save</span>`;
  saveBtn.style.borderColor = saved ? "var(--accent)" : "";
  saveBtn.style.color = saved ? "var(--accent)" : "";

  const comments = post.comments || [];
  document.getElementById("postDetailCommentsList").innerHTML = comments.length
    ? comments.map((c) => `<div class="comment-item"><strong>${escapeHtml(c.author)} ${c.isOwner ? VERIFIED_BADGE_INLINE : ""}</strong> ${escapeHtml(c.text)}</div>`).join("")
    : `<p class="item-sub">No comments yet.</p>`;

  refreshIcons();
}

document.getElementById("postDetailLikeBtn")?.addEventListener("click", () => {
  if (activeDetailPost) toggleLike(activeDetailPost);
});
document.getElementById("postDetailSaveBtn")?.addEventListener("click", () => {
  if (activeDetailPost) openSavePicker(activeDetailPost);
});
document.getElementById("postDetailCommentForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return openAuthModal("Sign in to comment.");
  if (currentUser.banned) return showToast("Your account is restricted.");
  const input = document.getElementById("postDetailCommentInput");
  const text = input.value.trim();
  if (!text || !activeDetailPost) return;

  await updateDoc(doc(db, "uploads", activeDetailPost.id), {
    comments: [
      ...(activeDetailPost.comments || []),
      {
        author: currentUser.displayName || currentUser.username,
        isOwner: isOwnerUser(currentUser),
        text,
        createdAt: new Date().toISOString()
      }
    ]
  });
  input.value = "";
  await awardXp(10, "Comment");
});

document.getElementById("editPostForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!editingPostId || !currentUser) return;
  try {
    await updateDoc(doc(db, "uploads", editingPostId), {
      title: document.getElementById("editPostTitle").value.trim(),
      description: document.getElementById("editPostDesc").value.trim()
    });
    closeModal("editPostModal", true);
    editingPostId = null;
    showToast("Post updated!");
  } catch {
    showToast("Could not update post.");
  }
});

document.getElementById("confirmDeletePostBtn")?.addEventListener("click", async () => {
  if (!deletingPostId || !currentUser) return;
  try {
    await deleteDoc(doc(db, "uploads", deletingPostId));
    if (activeDetailPost?.id === deletingPostId) closeModal("postDetailModal", true);
    closeModal("deletePostModal", true);
    deletingPostId = null;
    showToast("Post deleted permanently.");
  } catch {
    showToast("Could not delete post.");
  }
});

/* ==========================================================================
   17. GENERIC CARD BUILDER (LIKE +2 XP & BLUE TICK ONLY)
   ========================================================================== */
async function toggleLike(item) {
  if (!currentUser) return openAuthModal("Sign in to like.");
  fireTapFeedback(640);
  const col = item.type === "Mod" ? "mods" : item.type === "Product" ? "products" : "uploads";
  const likes = Array.isArray(item.likes) ? [...item.likes] : [];
  const idx = likes.indexOf(currentUser.id);
  const adding = idx === -1;
  if (adding) likes.push(currentUser.id);
  else likes.splice(idx, 1);

  try {
    await updateDoc(doc(db, col, item.id), { likes });
    if (adding) {
      await awardXpOnceToday(`like_${item.id}`, 2, "Like");
    }
  } catch {}
}

function buildItemCard(item) {
  if (item.type === "Product") return buildProductCard(item);

  const saved = isItemInAnyCollection(item.id);
  const isMod = item.type === "Mod";
  const isPng = item.type === "PNG";
  const isComm = item.type === "Community";
  const liked = Boolean(currentUser && (item.likes || []).includes(currentUser.id));
  const isMyPost = isComm && currentUser && item.authorId === currentUser.id;

  const card = document.createElement("div");
  card.className = `item-card clickable ${isComm ? "comm-card" : ""}`;

  const icon = isMod ? "blocks" : isComm ? "camera" : "image";
  const thumb = isSafeImgSrc(item.thumb)
    ? `<img src="${escapeHtml(item.thumb)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
    : `<div class="thumb-placeholder"><i data-lucide="${icon}"></i></div>`;

  const topLeftControls = isMyPost
    ? `
      <div class="post-dots-wrap">
        <button type="button" class="post-dots-btn" title="Post options" aria-label="Post options"><i data-lucide="more-vertical"></i></button>
        <div class="post-dots-menu">
          <button type="button" class="dropdown-item edit-post-btn"><i data-lucide="pencil"></i><span>Edit</span></button>
          <button type="button" class="dropdown-item danger del-post-btn"><i data-lucide="trash-2"></i><span>Delete</span></button>
        </div>
      </div>
    `
    : (item.featured ? `<span class="featured-ribbon">Featured</span>` : "");

  card.innerHTML = `
    ${topLeftControls}
    <button type="button" class="card-save-top ${saved ? "saved" : ""}" title="Save" aria-label="Save"><i data-lucide="${saved ? "bookmark-check" : "bookmark"}"></i></button>
    <div class="item-thumb ${isComm ? "community-thumb" : ""}">${thumb}</div>
    <div class="item-body">
      <div class="item-top">
        <div class="item-title ${isMod || isPng ? "truncate-1" : ""}">${escapeHtml(item.title)}</div>
        ${isMod ? `<span class="item-badge">${escapeHtml(item.edition || "Java")}</span>` : ""}
      </div>
      ${isComm && item.description ? `<div class="post-desc-text">${escapeHtml(item.description)}</div>` : ""}
      <div class="item-sub ${isComm ? "card-author-line" : ""}">${isComm ? `by ${escapeHtml(item.author || "User")} ${item.isOwner ? VERIFIED_BADGE_INLINE : ""}` : escapeHtml(item.subtitle || "")}</div>
      <div class="card-social-bar">
        <button type="button" class="social-action-btn like-btn ${liked ? "liked" : ""}"><i data-lucide="heart"></i><span>${(item.likes || []).length}</span></button>
        ${isComm
          ? `<button type="button" class="social-action-btn comment-btn"><i data-lucide="message-circle"></i><span>${(item.comments || []).length}</span></button>`
          : isMod
            ? `<span>${item.views || 0} views</span>`
            : `<span>PNG</span>`}
      </div>
    </div>
  `;

  if (isMyPost) {
    const dotsWrap = card.querySelector(".post-dots-wrap");
    card.querySelector(".post-dots-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".post-dots-wrap.open").forEach((p) => {
        if (p !== dotsWrap) p.classList.remove("open");
      });
      dotsWrap.classList.toggle("open");
    });
    card.querySelector(".edit-post-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      dotsWrap.classList.remove("open");
      editingPostId = item.id;
      document.getElementById("editPostTitle").value = item.title || "";
      document.getElementById("editPostDesc").value = item.description || "";
      openModal("editPostModal");
    });
    card.querySelector(".del-post-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      dotsWrap.classList.remove("open");
      deletingPostId = item.id;
      openModal("deletePostModal");
    });
  }

  card.querySelector(".card-save-top").addEventListener("click", (e) => {
    e.stopPropagation();
    openSavePicker(item);
  });
  card.querySelector(".like-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleLike(item);
  });

  const commentBtn = card.querySelector(".comment-btn");
  if (commentBtn) {
    commentBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openPostDetailModal(item, true);
    });
  }

  card.addEventListener("click", () => {
    if (isMod) openModModal(item);
    else if (isPng) openPngPreview(item);
    else if (isComm) openPostDetailModal(item, false);
  });

  return card;
}

/* ==========================================================================
   18. POLLS SECTION
   ========================================================================== */
async function togglePollVote(poll, optNum) {
  if (!currentUser) return openAuthModal("Sign in to vote.");
  fireTapFeedback(580);
  const field = optNum === 1 ? "option1Votes" : "option2Votes";
  const votes = Array.isArray(poll[field]) ? [...poll[field]] : [];
  const idx = votes.indexOf(currentUser.id);
  if (idx > -1) votes.splice(idx, 1);
  else votes.push(currentUser.id);
  try {
    await updateDoc(doc(db, "polls", poll.id), { [field]: votes });
    const rewarded = Array.isArray(currentUser.xpRewardedPollIds) ? currentUser.xpRewardedPollIds : [];
    if (idx === -1 && !rewarded.includes(poll.id)) {
      await awardXp(5, "Poll Vote", { xpRewardedPollIds: [...rewarded, poll.id] });
    }
  } catch {}
}

function renderPolls() {
  const grid = document.getElementById("pollsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  if (!livePolls.length) {
    grid.innerHTML = `<div class="empty-card">No polls yet.</div>`;
    return;
  }

  livePolls.forEach((p) => {
    const v1 = p.option1Votes || [];
    const v2 = p.option2Votes || [];
    const totalVotes = v1.length + v2.length;
    const uniqueVoters = new Set([...v1, ...v2]).size;
    const p1 = totalVotes ? Math.round((v1.length / totalVotes) * 100) : 0;
    const p2 = totalVotes ? Math.round((v2.length / totalVotes) * 100) : 0;

    const card = document.createElement("div");
    card.className = "poll-card";
    card.innerHTML = `
      <div class="poll-question">${escapeHtml(p.question)}</div>
      <div class="poll-options">
        <button type="button" class="poll-option-btn ${currentUser && v1.includes(currentUser.id) ? "voted" : ""}" data-o="1">
          <div class="poll-progress-fill" style="width:${p1}%"></div>
          <div class="poll-option-inner">
            <div class="poll-option-left">
              ${isSafeImgSrc(p.option1Img) ? `<img src="${escapeHtml(p.option1Img)}" class="poll-opt-img" alt="" />` : ""}
              <span>${escapeHtml(p.option1Text)}</span>
            </div>
            <span class="poll-opt-pct">${p1}%</span>
          </div>
        </button>
        <button type="button" class="poll-option-btn ${currentUser && v2.includes(currentUser.id) ? "voted" : ""}" data-o="2">
          <div class="poll-progress-fill" style="width:${p2}%"></div>
          <div class="poll-option-inner">
            <div class="poll-option-left">
              ${isSafeImgSrc(p.option2Img) ? `<img src="${escapeHtml(p.option2Img)}" class="poll-opt-img" alt="" />` : ""}
              <span>${escapeHtml(p.option2Text)}</span>
            </div>
            <span class="poll-opt-pct">${p2}%</span>
          </div>
        </button>
      </div>
      <div class="poll-footer">
        <span>${uniqueVoters} voted (${totalVotes} total)</span>
        <span>${p.pollType === "image" ? "Image Poll" : "Text Poll"}</span>
      </div>
    `;
    card.querySelector('[data-o="1"]').addEventListener("click", () => togglePollVote(p, 1));
    card.querySelector('[data-o="2"]').addEventListener("click", () => togglePollVote(p, 2));
    grid.appendChild(card);
  });
}

/* ==========================================================================
   19. USER XP & LEVEL PROGRESS BAR SYSTEM
   ========================================================================== */
function getRankTitle(level) {
  if (level >= 15) return "Legend";
  if (level >= 10) return "Pro Crafter";
  if (level >= 6) return "Redstoner";
  if (level >= 3) return "Builder";
  return "Newbie";
}

function getLevelInfo(rawXp) {
  const totalXp = Math.max(0, Math.floor(Number(rawXp) || 0));
  let remaining = totalXp;
  let level = 1;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level++;
    needed = 100 + (level - 1) * 50;
  }

  return {
    totalXp,
    level,
    currentLevelXp: remaining,
    xpForNext: needed,
    xpLeft: needed - remaining,
    percent: Math.min(100, Math.round((remaining / needed) * 100)),
    rankTitle: getRankTitle(level)
  };
}

function renderXpBar(justLeveledUp = false) {
  const card = document.getElementById("xpCard");
  if (!card) return;
  if (!currentUser) {
    card.classList.add("hidden");
    return;
  }

  card.classList.remove("hidden");
  const info = getLevelInfo(currentUser.xp);

  const badge = document.getElementById("xpLevelBadge");
  badge.textContent = `LVL ${info.level}`;
  document.getElementById("xpRankName").textContent = info.rankTitle;
  document.getElementById("xpRemainingText").textContent = `${info.xpLeft} XP left for Level ${info.level + 1}`;
  document.getElementById("xpFractionText").textContent = `${info.currentLevelXp} / ${info.xpForNext} XP`;
  document.getElementById("xpTotalText").textContent = `${info.totalXp} Total XP`;

  const track = document.getElementById("xpBarTrack");
  const fill = document.getElementById("xpBarFill");
  track.setAttribute("aria-valuenow", String(info.percent));
  requestAnimationFrame(() => {
    fill.style.width = `${info.percent}%`;
  });

  if (justLeveledUp) {
    badge.classList.add("level-up-pop");
    setTimeout(() => badge.classList.remove("level-up-pop"), 900);
  }
}

async function awardXp(amount, reason = "", extraFields = {}) {
  if (!currentUser || amount <= 0) return false;
  const oldInfo = getLevelInfo(currentUser.xp);
  const newXp = oldInfo.totalXp + amount;
  const newInfo = getLevelInfo(newXp);

  try {
    await updateDoc(doc(db, "users", currentUser.id), {
      xp: increment(amount),
      level: newInfo.level,
      ...extraFields
    });
  } catch {
    return false;
  }

  currentUser.xp = newXp;
  currentUser.level = newInfo.level;
  Object.assign(currentUser, extraFields);
  renderXpBar(newInfo.level > oldInfo.level);

  const leveledUp = newInfo.level > oldInfo.level;
  if (effectivePrefs.xpToasts) {
    if (leveledUp) {
      playUiClickSound(780, 0.09);
      showToast(`Level Up! Level ${newInfo.level} — ${newInfo.rankTitle}`);
    } else {
      showToast(`+${amount} XP${reason ? ` • ${reason}` : ""}`);
    }
  }
  return true;
}

async function awardXpOnceToday(actionKey, amount, reason) {
  if (!currentUser || !actionKey) return false;
  const today = todayUTC();
  const prevDate = currentUser.xpDailyDate || "";
  const currentKeys = prevDate === today && Array.isArray(currentUser.xpDailyKeys)
    ? [...currentUser.xpDailyKeys]
    : [];

  if (currentKeys.includes(actionKey)) return false;
  currentKeys.push(actionKey);

  return awardXp(amount, reason, {
    xpDailyDate: today,
    xpDailyKeys: currentKeys.slice(-150)
  });
}

async function maybeAwardDailyXp() {
  if (!currentUser) return;
  const today = todayUTC();
  if (currentUser.lastDailyXpDate === today) return;
  await awardXp(15, "Daily Login", { lastDailyXpDate: today });
}

/* ==========================================================================
   20. CIRCULAR PROFILE PHOTO CROPPER
   ========================================================================== */
const cropCanvas = document.getElementById("cropCanvas");
const cropCtx = cropCanvas ? cropCanvas.getContext("2d") : null;
const cropZoomInput = document.getElementById("cropZoomInput");

let cropImageObj = null;
let cropBaseScale = 1;
let cropZoom = 1;
let cropOffsetX = 0;
let cropOffsetY = 0;
let cropDragging = false;
let cropDragStartX = 0;
let cropDragStartY = 0;

function clampCropOffsets() {
  if (!cropImageObj || !cropCanvas) return;
  const cw = cropCanvas.width;
  const ch = cropCanvas.height;
  const scale = cropBaseScale * cropZoom;
  const drawW = cropImageObj.naturalWidth * scale;
  const drawH = cropImageObj.naturalHeight * scale;
  const maxX = Math.max(0, (drawW - cw) / 2);
  const maxY = Math.max(0, (drawH - ch) / 2);
  cropOffsetX = Math.max(-maxX, Math.min(maxX, cropOffsetX));
  cropOffsetY = Math.max(-maxY, Math.min(maxY, cropOffsetY));
}

function drawCropCanvas() {
  if (!cropImageObj || !cropCtx || !cropCanvas) return;
  const cw = cropCanvas.width;
  const ch = cropCanvas.height;
  const scale = cropBaseScale * cropZoom;
  const drawW = cropImageObj.naturalWidth * scale;
  const drawH = cropImageObj.naturalHeight * scale;

  cropCtx.clearRect(0, 0, cw, ch);
  cropCtx.fillStyle = "#0d0f13";
  cropCtx.fillRect(0, 0, cw, ch);
  cropCtx.drawImage(
    cropImageObj,
    (cw - drawW) / 2 + cropOffsetX,
    (ch - drawH) / 2 + cropOffsetY,
    drawW,
    drawH
  );

  const radius = cw / 2 - 4;
  cropCtx.save();
  cropCtx.beginPath();
  cropCtx.rect(0, 0, cw, ch);
  cropCtx.arc(cw / 2, ch / 2, radius, 0, Math.PI * 2, true);
  cropCtx.fillStyle = "rgba(0, 0, 0, 0.58)";
  cropCtx.fill("evenodd");
  cropCtx.restore();

  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#00c2ff";
  cropCtx.beginPath();
  cropCtx.arc(cw / 2, ch / 2, radius, 0, Math.PI * 2);
  cropCtx.strokeStyle = accent;
  cropCtx.lineWidth = 2.5;
  cropCtx.stroke();
}

function openCropperWithDataUrl(dataUrl) {
  const img = new Image();
  img.onload = () => {
    cropImageObj = img;
    cropBaseScale = Math.max(cropCanvas.width / img.naturalWidth, cropCanvas.height / img.naturalHeight);
    cropZoom = 1;
    cropOffsetX = 0;
    cropOffsetY = 0;
    if (cropZoomInput) cropZoomInput.value = "1";
    drawCropCanvas();
    openModal("cropModal");
  };
  img.onerror = () => showToast("Could not load selected image.");
  img.src = dataUrl;
}

function cancelCropper() {
  cropImageObj = null;
  document.getElementById("editAvatarInput").value = "";
  closeModal("cropModal", true);
}

cropCanvas?.addEventListener("pointerdown", (e) => {
  if (!cropImageObj) return;
  cropDragging = true;
  cropDragStartX = e.clientX - cropOffsetX;
  cropDragStartY = e.clientY - cropOffsetY;
  cropCanvas.setPointerCapture?.(e.pointerId);
});

cropCanvas?.addEventListener("pointermove", (e) => {
  if (!cropDragging) return;
  cropOffsetX = e.clientX - cropDragStartX;
  cropOffsetY = e.clientY - cropDragStartY;
  clampCropOffsets();
  drawCropCanvas();
});

["pointerup", "pointercancel"].forEach((ev) => {
  cropCanvas?.addEventListener(ev, () => { cropDragging = false; });
});

cropZoomInput?.addEventListener("input", () => {
  cropZoom = parseFloat(cropZoomInput.value) || 1;
  clampCropOffsets();
  drawCropCanvas();
});

document.getElementById("cropResetBtn")?.addEventListener("click", () => {
  cropZoom = 1;
  cropOffsetX = 0;
  cropOffsetY = 0;
  if (cropZoomInput) cropZoomInput.value = "1";
  drawCropCanvas();
});

document.getElementById("cropCancelBtn")?.addEventListener("click", cancelCropper);
document.getElementById("cropCancelX")?.addEventListener("click", cancelCropper);

document.getElementById("cropApplyBtn")?.addEventListener("click", () => {
  if (!cropImageObj || !cropCanvas) return;
  const out = document.createElement("canvas");
  const size = 256;
  out.width = size;
  out.height = size;
  const octx = out.getContext("2d");

  const ratio = size / cropCanvas.width;
  const scale = cropBaseScale * cropZoom * ratio;
  const drawW = cropImageObj.naturalWidth * scale;
  const drawH = cropImageObj.naturalHeight * scale;

  octx.fillStyle = "#14161a";
  octx.fillRect(0, 0, size, size);
  octx.drawImage(
    cropImageObj,
    (size - drawW) / 2 + cropOffsetX * ratio,
    (size - drawH) / 2 + cropOffsetY * ratio,
    drawW,
    drawH
  );

  pendingAvatarDataUrl = out.toDataURL("image/jpeg", 0.86);
  const mini = document.getElementById("editAvatarMiniPreview");
  if (mini) mini.innerHTML = `<img src="${pendingAvatarDataUrl}" alt="Preview" />`;
  document.getElementById("editAvatarFileName").textContent = "Cropped photo ready";
  closeModal("cropModal", true);
  cropImageObj = null;
});

/* ==========================================================================
   21. AUTH, PROFILE (BANNER + BLUE TICK), COLLECTIONS, UPLOAD & THEME/LANG
   ========================================================================== */
const authModal = document.getElementById("authModal");
const authMainView = document.getElementById("authMainView");
const forgotView = document.getElementById("forgotView");
const statusMsg = document.getElementById("statusMsg");
let authMode = "signin";

function openAuthModal(reason = "", callback = null) {
  pendingAction = callback;
  authMainView.classList.remove("hidden");
  forgotView.classList.add("hidden");
  document.getElementById("comingSoonBox").classList.add("hidden");
  statusMsg.classList.add("hidden");
  setAuthMode("signin");
  if (reason) document.getElementById("authSubtext").textContent = reason;
  authModal.classList.add("open");
  refreshIcons();
}

function closeAuthModal() {
  authModal.classList.remove("open");
  pendingAction = null;
}

document.getElementById("closeAuthModal")?.addEventListener("click", closeAuthModal);
document.querySelectorAll(".social-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("comingSoonText").textContent = `${btn.dataset.provider} Sign-In coming soon!`;
    document.getElementById("comingSoonBox").classList.remove("hidden");
  });
});

document.getElementById("togglePassBtn")?.addEventListener("click", () => {
  const input = document.getElementById("passwordInput");
  input.type = input.type === "password" ? "text" : "password";
});

function setAuthMode(mode) {
  authMode = mode;
  statusMsg.classList.add("hidden");
  document.querySelectorAll(".mode-tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
  document.getElementById("usernameGroup").classList.toggle("hidden", mode !== "signup");
  document.getElementById("signupUsername").required = mode === "signup";
  document.getElementById("identifierInput").placeholder = mode === "signup" ? "Email address" : "Username or email";
  document.getElementById("authHeading").innerHTML = mode === "signup"
    ? `Create Your Minecraft <span>Hangout</span> Account`
    : `Sign In To Minecraft <span>Hangout</span>`;
  document.getElementById("authSubtext").textContent = mode === "signup"
    ? "Join to upload builds, save collections, and use your cart."
    : "Welcome back! Sign in to save items and cart.";
  document.getElementById("submitBtnText").textContent = mode === "signup" ? "Create Account" : "Sign In";
  const switchHint = document.getElementById("switchHint");
  switchHint.innerHTML = mode === "signup"
    ? `Already have an account? <button type="button" id="quickSwitchBtn">Sign In</button>`
    : `Don't have an account? <button type="button" id="quickSwitchBtn">Sign Up</button>`;
  document.getElementById("quickSwitchBtn")?.addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
}

document.querySelectorAll(".mode-tab").forEach((t) => t.addEventListener("click", () => setAuthMode(t.dataset.mode)));
document.getElementById("quickSwitchBtn")?.addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
document.getElementById("openForgotBtn")?.addEventListener("click", () => {
  authMainView.classList.add("hidden");
  forgotView.classList.remove("hidden");
});
document.getElementById("backToSignInBtn")?.addEventListener("click", () => {
  forgotView.classList.add("hidden");
  authMainView.classList.remove("hidden");
});

async function resolveEmail(identifier) {
  const clean = identifier.trim();
  if (clean.includes("@")) return clean.toLowerCase();
  const snap = await getDocs(query(collection(db, "users"), where("usernameLower", "==", clean.toLowerCase())));
  return snap.empty ? null : snap.docs[0].data().email;
}

document.getElementById("forgotRequestForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("forgotStatusMsg");
  try {
    const email = await resolveEmail(document.getElementById("forgotIdentifier").value);
    if (!email) return showBoxMsg(msg, "Account not found.", "error");
    await sendPasswordResetEmail(auth, email);
    showBoxMsg(msg, `Reset link sent to ${email}!`, "success");
  } catch (err) {
    showBoxMsg(msg, err.message, "error");
  }
});

document.getElementById("authForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    if (authMode === "signup") {
      const username = document.getElementById("signupUsername").value.trim();
      const email = document.getElementById("identifierInput").value.trim().toLowerCase();
      const pass = document.getElementById("passwordInput").value;
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      const userData = {
        id: cred.user.uid,
        displayName: username,
        username,
        usernameLower: username.toLowerCase(),
        email,
        provider: "email",
        bio: "",
        avatar: "",
        banner: "",
        cart: [],
        collections: [{ id: makeId(), name: "Favorites", items: [] }],
        xp: 0,
        level: 1,
        lastDailyXpDate: "",
        xpDailyDate: "",
        xpDailyKeys: [],
        xpRewardedPollIds: [],
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, "users", cred.user.uid), userData);
      currentUser = userData;
    } else {
      const email = await resolveEmail(document.getElementById("identifierInput").value);
      if (!email) return showBoxMsg(statusMsg, "Account not found.", "error");
      await signInWithEmailAndPassword(auth, email, document.getElementById("passwordInput").value);
    }
    e.target.reset();
    const cb = pendingAction;
    closeAuthModal();
    showToast("Signed in!");
    if (typeof cb === "function") setTimeout(cb, 250);
  } catch (err) {
    showBoxMsg(statusMsg, err.message, "error");
  }
});

onAuthStateChanged(auth, async (fbUser) => {
  if (fbUser) {
    try {
      const snap = await getDoc(doc(db, "users", fbUser.uid));
      currentUser = snap.exists()
        ? {
            banner: "",
            cart: [],
            collections: [],
            xp: 0,
            level: 1,
            xpDailyDate: "",
            xpDailyKeys: [],
            xpRewardedPollIds: [],
            ...snap.data()
          }
        : {
            id: fbUser.uid,
            displayName: (fbUser.email || "user").split("@")[0],
            username: (fbUser.email || "user").split("@")[0],
            email: fbUser.email || "",
            banner: "",
            cart: [],
            collections: [],
            xp: 0,
            level: 1,
            xpDailyDate: "",
            xpDailyKeys: [],
            xpRewardedPollIds: []
          };
    } catch {
      currentUser = {
        id: fbUser.uid,
        displayName: (fbUser.email || "user").split("@")[0],
        username: (fbUser.email || "user").split("@")[0],
        email: fbUser.email || "",
        banner: "",
        cart: [],
        collections: [],
        xp: 0,
        level: 1,
        xpDailyDate: "",
        xpDailyKeys: [],
        xpRewardedPollIds: []
      };
    }
  } else {
    currentUser = null;
  }
  authResolved = true;
  refreshAllUI();
  maybeTrackInitialVisit();
  maybeAwardDailyXp();
  if (activeSectionName === "sociallinks") trackSocialEvent("view");
});

function refreshAllUI() {
  const signedIn = Boolean(currentUser);
  document.getElementById("openSignInBtn")?.classList.toggle("hidden", signedIn);
  document.getElementById("logoutBtn")?.classList.toggle("hidden", !signedIn);

  const pBtn = document.getElementById("profileMenuBtn");
  if (signedIn && pBtn) {
    const display = currentUser.displayName || currentUser.username;
    pBtn.classList.add("signed-in");
    pBtn.innerHTML = isSafeImgSrc(currentUser.avatar)
      ? `<img src="${escapeHtml(currentUser.avatar)}" alt="${escapeHtml(display)}" />`
      : escapeHtml(display.charAt(0).toUpperCase());
    document.getElementById("settingsEmailDisplay").textContent = currentUser.email;
    document.getElementById("settingsSignInBtn")?.classList.add("hidden");
  } else if (pBtn) {
    pBtn.classList.remove("signed-in");
    pBtn.innerHTML = `<i data-lucide="user"></i>`;
    document.getElementById("settingsEmailDisplay").textContent = "Not signed in";
    document.getElementById("settingsSignInBtn")?.classList.remove("hidden");
  }

  renderHomeShowcase();
  renderMods();
  renderPngs();
  renderProducts();
  renderPolls();
  renderCommunityPosts();
  renderProfilePage();
  renderCollectionsPage();
  refreshIcons();
}

document.getElementById("openSignInBtn")?.addEventListener("click", () => openAuthModal());
document.getElementById("settingsSignInBtn")?.addEventListener("click", () => openAuthModal());
document.getElementById("openProfileBtn")?.addEventListener("click", () => {
  if (currentUser) switchSection("profile");
  else openAuthModal("Sign in to view profile.", () => switchSection("profile"));
});
document.getElementById("logoutBtn")?.addEventListener("click", () => openModal("logoutModal"));
document.getElementById("confirmLogoutBtn")?.addEventListener("click", async () => {
  closeModal("logoutModal", true);
  await signOut(auth);
  showToast("Logged out.");
});

document.getElementById("navUploadCommunityBtn")?.addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to upload a Community Post.");
  if (currentUser.banned) return showToast("Your account is restricted.");
  document.getElementById("uploadForm").reset();
  currentFileDataUrl = "";
  document.getElementById("uploadFileName").textContent = "No image chosen";
  document.getElementById("uploadPreviewImg").style.display = "none";
  document.getElementById("previewPlaceholder").style.display = "block";
  openModal("uploadModal");
});

document.getElementById("navCreateCollectionBtn")?.addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to create a collection.");
  editingCollectionId = null;
  document.getElementById("collectionModalTitle").textContent = "Create Collection";
  document.getElementById("collectionModalName").value = "";
  openModal("collectionModal");
});

function renderProfileCart() {
  const cartGrid = document.getElementById("profileCartGrid");
  if (!cartGrid) return;
  cartGrid.innerHTML = "";
  if (!currentUser) {
    cartGrid.innerHTML = `<div class="empty-card">Sign in to see your cart.</div>`;
    return;
  }
  const cart = currentUser.cart || [];
  if (!cart.length) {
    cartGrid.innerHTML = `<div class="empty-card">Your cart is empty. Browse Products and tap "Save" or "Add to Cart"!</div>`;
    return;
  }
  cart.forEach((savedItem) => {
    const live = liveProducts.find((p) => p.id === savedItem.id);
    cartGrid.appendChild(buildProductCard(live || savedItem, { inCart: true }));
  });
}

function renderProfilePage() {
  const commGrid = document.getElementById("profileCommunityGrid");
  const colsWrap = document.getElementById("profileCollectionsWrap");
  const bannerImg = document.getElementById("profileBannerImg");
  const editBannerBtn = document.getElementById("editBannerQuickBtn");
  if (!commGrid || !colsWrap) return;

  if (!currentUser) {
    if (bannerImg) { bannerImg.src = ""; bannerImg.classList.add("hidden"); }
    editBannerBtn?.classList.add("hidden");
    document.getElementById("profileAvatarLg").innerHTML = `<i data-lucide="user"></i>`;
    document.getElementById("profileDisplayName").textContent = "Guest";
    document.getElementById("profileOwnerBadges").classList.add("hidden");
    document.getElementById("profileUsernameTag").textContent = "@guest";
    document.getElementById("profileBio").textContent = authResolved ? "Sign in to view your profile, XP, and cart." : "Loading...";
    document.getElementById("profilePostCount").textContent = "0 Posts";
    document.getElementById("profileColCount").textContent = "0 Collections";
    document.getElementById("profileCartCount").textContent = "0 In Cart";
    commGrid.innerHTML = `<div class="empty-card">Sign in to view your posts.</div>`;
    colsWrap.innerHTML = "";
    renderProfileCart();
    renderXpBar();
    return;
  }

  editBannerBtn?.classList.remove("hidden");
  if (bannerImg) {
    if (isSafeImgSrc(currentUser.banner)) {
      bannerImg.src = currentUser.banner;
      bannerImg.classList.remove("hidden");
    } else {
      bannerImg.src = "";
      bannerImg.classList.add("hidden");
    }
  }

  const name = currentUser.displayName || currentUser.username;
  document.getElementById("profileAvatarLg").innerHTML = isSafeImgSrc(currentUser.avatar)
    ? `<img src="${escapeHtml(currentUser.avatar)}" alt="${escapeHtml(name)}" />`
    : escapeHtml(name.charAt(0).toUpperCase());
  document.getElementById("profileDisplayName").textContent = name;
  document.getElementById("profileOwnerBadges").classList.toggle("hidden", !isOwnerUser(currentUser));
  document.getElementById("profileUsernameTag").textContent = `@${currentUser.username}`;
  document.getElementById("profileBio").textContent = currentUser.bio || "No bio added yet.";

  const myPosts = liveUploads.filter((u) => u.type === "Community" && u.authorId === currentUser.id);
  const cols = currentUser.collections || [];
  const cart = currentUser.cart || [];

  document.getElementById("profilePostCount").textContent = `${myPosts.length} Posts`;
  document.getElementById("profileColCount").textContent = `${cols.length} Collections`;
  document.getElementById("profileCartCount").textContent = `${cart.length} In Cart`;

  renderXpBar();
  renderProfileCart();

  commGrid.innerHTML = "";
  if (!myPosts.length) {
    commGrid.innerHTML = `<div class="empty-card">No community posts yet.</div>`;
  } else {
    myPosts.forEach((p) => commGrid.appendChild(buildItemCard(p)));
  }

  renderCollectionsInto(colsWrap);
}

function updateEditBannerPreviewUI() {
  const prev = document.getElementById("editBannerPreview");
  const rmBtn = document.getElementById("removeBannerBtn");
  const lbl = document.getElementById("editBannerFileName");
  if (!prev) return;

  if (isSafeImgSrc(pendingBannerDataUrl)) {
    prev.style.backgroundImage = `url("${safeCssBgUrl(pendingBannerDataUrl)}")`;
    prev.innerHTML = "";
    rmBtn?.classList.remove("hidden");
  } else {
    prev.style.backgroundImage = "";
    prev.innerHTML = `<span class="muted-text">No banner set</span>`;
    rmBtn?.classList.add("hidden");
    if (lbl) lbl.textContent = "No banner selected";
  }
}

function openEditProfileDialog() {
  if (!currentUser) return openAuthModal("Sign in to edit your profile.");
  pendingAvatarDataUrl = currentUser.avatar || "";
  pendingBannerDataUrl = currentUser.banner || "";

  document.getElementById("editNameInput").value = currentUser.displayName || currentUser.username;
  document.getElementById("editUsernameInput").value = currentUser.username;
  document.getElementById("editBioInput").value = currentUser.bio || "";
  document.getElementById("editAvatarInput").value = "";
  document.getElementById("editBannerInput").value = "";

  document.getElementById("editAvatarFileName").textContent = pendingAvatarDataUrl ? "Current photo set" : "No file selected";
  document.getElementById("editAvatarMiniPreview").innerHTML = isSafeImgSrc(pendingAvatarDataUrl)
    ? `<img src="${escapeHtml(pendingAvatarDataUrl)}" alt="Avatar" />`
    : "";

  document.getElementById("editBannerFileName").textContent = pendingBannerDataUrl ? "Current banner set" : "No banner selected";
  updateEditBannerPreviewUI();
  openModal("editProfileModal");
}

document.getElementById("openEditProfileBtn")?.addEventListener("click", openEditProfileDialog);
document.getElementById("editBannerQuickBtn")?.addEventListener("click", openEditProfileDialog);

document.getElementById("editBannerInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/") || file.size > maxUploadKb * 1024) {
    e.target.value = "";
    return showToast(`Banner image must be under ${formatSizeLimit(maxUploadKb)}.`);
  }
  document.getElementById("editBannerFileName").textContent = file.name;
  const reader = new FileReader();
  reader.onload = (ev) => {
    pendingBannerDataUrl = ev.target.result;
    updateEditBannerPreviewUI();
  };
  reader.readAsDataURL(file);
});

document.getElementById("removeBannerBtn")?.addEventListener("click", () => {
  pendingBannerDataUrl = "";
  document.getElementById("editBannerInput").value = "";
  updateEditBannerPreviewUI();
});

document.getElementById("editAvatarInput")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
    e.target.value = "";
    return showToast("Please pick an image file under 4MB.");
  }
  const reader = new FileReader();
  reader.onload = (ev) => openCropperWithDataUrl(ev.target.result);
  reader.readAsDataURL(file);
});

document.getElementById("editProfileForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const displayName = document.getElementById("editNameInput").value.trim();
  const username = document.getElementById("editUsernameInput").value.trim();
  const bio = document.getElementById("editBioInput").value.trim();
  await updateDoc(doc(db, "users", currentUser.id), {
    displayName,
    username,
    usernameLower: username.toLowerCase(),
    bio,
    avatar: pendingAvatarDataUrl,
    banner: pendingBannerDataUrl
  });
  currentUser = {
    ...currentUser,
    displayName,
    username,
    bio,
    avatar: pendingAvatarDataUrl,
    banner: pendingBannerDataUrl
  };
  closeModal("editProfileModal", true);
  refreshAllUI();
  showToast("Profile updated!");
});

async function saveCols() {
  if (currentUser) {
    await updateDoc(doc(db, "users", currentUser.id), { collections: currentUser.collections });
  }
}

function isItemInAnyCollection(id) {
  return Boolean(currentUser?.collections?.some((c) => c.items?.some((i) => i.id === id)));
}

function openSavePicker(item) {
  if (item?.type === "Product") {
    return toggleCartItem(item);
  }
  if (!currentUser) return openAuthModal("Sign in to save items.", () => openSavePicker(item));
  pickerTargetItem = item;
  document.getElementById("savePickerItemTitle").textContent = `Save "${item.title}" to:`;
  renderSavePickerList();
  openModal("savePickerModal");
}

function renderSavePickerList() {
  const list = document.getElementById("savePickerList");
  list.innerHTML = "";
  const cols = currentUser.collections || [];
  if (!cols.length) {
    list.innerHTML = `<p class="item-sub">No collections yet. Create one below!</p>`;
  }
  cols.forEach((col) => {
    const inCol = Boolean(col.items?.some((i) => i.id === pickerTargetItem.id));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `picker-item ${inCol ? "in-col" : ""}`;
    btn.innerHTML = `<span>${escapeHtml(col.name)} (${col.items?.length || 0})</span><span>${inCol ? "✓ Saved" : "+ Add"}</span>`;
    btn.addEventListener("click", async () => {
      col.items = col.items || [];
      const idx = col.items.findIndex((i) => i.id === pickerTargetItem.id);
      if (idx > -1) col.items.splice(idx, 1);
      else col.items.unshift(pickerTargetItem);
      await saveCols();
      renderSavePickerList();
      if (activeDetailPost?.id === pickerTargetItem.id) renderPostDetailModal(activeDetailPost);
      refreshAllUI();
    });
    list.appendChild(btn);
  });
}

document.getElementById("quickCreateColForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("quickColName");
  const name = input.value.trim();
  if (!name) return;
  currentUser.collections = currentUser.collections || [];
  currentUser.collections.unshift({ id: makeId(), name, items: [] });
  await saveCols();
  input.value = "";
  renderSavePickerList();
  refreshAllUI();
  await awardXp(15, "New Collection");
});

document.getElementById("openCreateColBtn")?.addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to create a collection.");
  editingCollectionId = null;
  document.getElementById("collectionModalTitle").textContent = "Create Collection";
  document.getElementById("collectionModalName").value = "";
  openModal("collectionModal");
});

document.getElementById("collectionModalForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("collectionModalName").value.trim();
  if (!name) return;
  const isNew = !editingCollectionId;
  if (editingCollectionId) {
    const col = currentUser.collections.find((x) => x.id === editingCollectionId);
    if (col) col.name = name;
  } else {
    currentUser.collections = currentUser.collections || [];
    currentUser.collections.unshift({ id: makeId(), name, items: [] });
  }
  await saveCols();
  closeModal("collectionModal", true);
  refreshAllUI();
  if (isNew) await awardXp(15, "New Collection");
  else showToast("Collection renamed!");
});

function renderCollectionsInto(container) {
  container.innerHTML = "";
  if (!currentUser) {
    container.innerHTML = `<div class="empty-card">Sign in to manage collections.</div>`;
    return;
  }
  const cols = currentUser.collections || [];
  if (!cols.length) {
    container.innerHTML = `<div class="empty-card">No collections yet.</div>`;
    return;
  }
  cols.forEach((col) => {
    const block = document.createElement("div");
    block.className = "collection-block";
    block.innerHTML = `
      <div class="collection-block-header">
        <div class="collection-title-wrap"><i data-lucide="folder"></i><h3>${escapeHtml(col.name)}</h3></div>
        <div class="collection-actions">
          <button type="button" class="btn-icon-sm rename-btn">Rename</button>
          <button type="button" class="btn-icon-sm danger del-btn">Delete</button>
        </div>
      </div>
      <div class="cards-grid mobile-3-grid"></div>
    `;
    block.querySelector(".rename-btn").addEventListener("click", () => {
      editingCollectionId = col.id;
      document.getElementById("collectionModalTitle").textContent = "Rename Collection";
      document.getElementById("collectionModalName").value = col.name;
      openModal("collectionModal");
    });
    block.querySelector(".del-btn").addEventListener("click", async () => {
      if (!window.confirm(`Delete collection "${col.name}"?`)) return;
      currentUser.collections = currentUser.collections.filter((x) => x.id !== col.id);
      await saveCols();
      refreshAllUI();
    });
    const grid = block.querySelector(".cards-grid");
    if (!col.items?.length) {
      grid.innerHTML = `<div class="empty-card">No items saved yet.</div>`;
    } else {
      col.items.forEach((it) => grid.appendChild(buildItemCard(it)));
    }
    container.appendChild(block);
  });
}

function renderCollectionsPage() {
  const container = document.getElementById("collectionsContainer");
  if (container) renderCollectionsInto(container);
}

// Community Post Upload
document.getElementById("uploadFile")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/") || file.size > maxUploadKb * 1024) {
    e.target.value = "";
    document.getElementById("uploadFileName").textContent = `Max ${formatSizeLimit(maxUploadKb)}`;
    return showToast(`Only images under ${formatSizeLimit(maxUploadKb)} allowed.`);
  }
  document.getElementById("uploadFileName").textContent = file.name;
  const reader = new FileReader();
  reader.onload = (ev) => {
    currentFileDataUrl = ev.target.result;
    const img = document.getElementById("uploadPreviewImg");
    img.src = currentFileDataUrl;
    img.style.display = "block";
    document.getElementById("previewPlaceholder").style.display = "none";
  };
  reader.readAsDataURL(file);
});

document.getElementById("uploadForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentFileDataUrl) return showToast("Please select an image first.");
  await addDoc(collection(db, "uploads"), {
    type: "Community",
    title: document.getElementById("uploadTitle").value.trim(),
    description: document.getElementById("uploadDesc").value.trim(),
    hashtags: "",
    thumb: currentFileDataUrl,
    authorId: currentUser.id,
    author: currentUser.displayName || currentUser.username,
    isOwner: isOwnerUser(currentUser),
    likes: [],
    comments: [],
    createdAt: new Date().toISOString()
  });
  currentFileDataUrl = "";
  closeModal("uploadModal", true);
  switchSection("community");
  await awardXp(50, "Community Post");
});

// Settings Tabs, Account Actions, Theme & Language
document.querySelectorAll(".settings-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    fireTapFeedback(520);
    document.querySelectorAll(".settings-tab").forEach((x) => x.classList.toggle("active", x === tab));
    document.querySelectorAll(".settings-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${tab.dataset.settingsTab}`));
  });
});

document.getElementById("openChangeEmailBtn")?.addEventListener("click", () => currentUser ? openModal("changeEmailModal") : openAuthModal());
document.getElementById("openChangePassBtn")?.addEventListener("click", () => currentUser ? openModal("changePassModal") : openAuthModal());
document.getElementById("openDeleteModalBtn")?.addEventListener("click", () => currentUser ? openModal("deleteModal") : openAuthModal());

document.getElementById("emailForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const newEmail = document.getElementById("newEmail").value.trim().toLowerCase();
    await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
    closeModal("changeEmailModal", true);
    showToast(`Verification link sent to ${newEmail}. Click it to complete the update.`);
  } catch (err) {
    showToast(err.message);
  }
});

document.getElementById("passwordForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const pass = document.getElementById("newPassword").value;
  if (pass !== document.getElementById("confirmPassword").value) return showToast("Passwords don't match!");
  try {
    await updatePassword(auth.currentUser, pass);
    closeModal("changePassModal", true);
    showToast("Password updated!");
  } catch (err) {
    showToast(err.message);
  }
});

document.getElementById("confirmDeleteBtn")?.addEventListener("click", async () => {
  try {
    await deleteDoc(doc(db, "users", currentUser.id));
    await deleteUser(auth.currentUser);
    closeModal("deleteModal", true);
    showToast("Account deleted.");
  } catch (err) {
    showToast(err.message);
  }
});

const htmlEl = document.documentElement;
const sysToggle = document.getElementById("systemThemeToggle");
const sysPref = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  document.querySelectorAll(".theme-card").forEach((c) => c.classList.toggle("active", c.dataset.themeChoice === theme));
}

document.querySelectorAll(".theme-card").forEach((card) => {
  card.addEventListener("click", () => {
    if (sysToggle.checked) return;
    fireTapFeedback(560);
    applyTheme(card.dataset.themeChoice);
    localStorage.setItem("mh_theme", card.dataset.themeChoice);
  });
});

sysToggle?.addEventListener("change", () => {
  localStorage.setItem("mh_use_system_theme", String(sysToggle.checked));
  document.getElementById("themeOptions").classList.toggle("disabled", sysToggle.checked);
  if (sysToggle.checked) applyTheme(sysPref.matches ? "dark" : "light");
});

sysPref.addEventListener?.("change", () => {
  if (sysToggle?.checked) applyTheme(sysPref.matches ? "dark" : "light");
});

(function initTheme() {
  const useSys = localStorage.getItem("mh_use_system_theme") === "true";
  if (sysToggle) sysToggle.checked = useSys;
  document.getElementById("themeOptions")?.classList.toggle("disabled", useSys);
  applyTheme(useSys ? (sysPref.matches ? "dark" : "light") : (localStorage.getItem("mh_theme") || "dark"));
})();

document.querySelectorAll('input[name="language"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    localStorage.setItem("mh_lang", radio.value);
    document.querySelectorAll(".lang-option").forEach((lbl) => {
      lbl.classList.toggle("active", lbl.querySelector("input")?.checked);
    });
    showToast(`Language preference saved (${radio.value.toUpperCase()}).`);
  });
});

(function initLang() {
  const saved = localStorage.getItem("mh_lang") || "en";
  document.querySelectorAll('input[name="language"]').forEach((radio) => {
    radio.checked = radio.value === saved;
    radio.closest(".lang-option")?.classList.toggle("active", radio.checked);
  });
})();
