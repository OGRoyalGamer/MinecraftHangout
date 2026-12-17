/* ==========================================================================
   MINECRAFTHANGOUT — MAIN WEBSITE SCRIPT (script.js)
   Firebase v10.12.2 Modular SDK | Vanilla JavaScript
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
  updateEmail,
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

const SL_FONT_MAP = {
  "Plus Jakarta Sans": '"Plus Jakarta Sans", sans-serif',
  "Inter": '"Inter", sans-serif',
  "Outfit": '"Outfit", sans-serif',
  "Poppins": '"Poppins", sans-serif',
  "Space Grotesk": '"Space Grotesk", sans-serif',
  "Playfair Display": '"Playfair Display", serif',
  "JetBrains Mono": '"JetBrains Mono", monospace'
};

const OWNER_BADGE_INLINE = `
  <span class="owner-badges">
    <svg class="blue-tick" viewBox="0 0 24 24" width="15" height="15" aria-label="Verified">
      <circle cx="12" cy="12" r="10" fill="#00c2ff"></circle>
      <path d="M8.5 12.5l2.2 2.2 4.8-5" stroke="#07131a" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"></path>
    </svg>
    <span class="owner-pill" style="font-size:0.6rem;padding:2px 6px;">OWNER</span>
  </span>
`;

const app = initializeApp(firebaseConfig);
try { getAnalytics(app); } catch {}
const auth = getAuth(app);
const db = getFirestore(app);
lucide.createIcons();

/* ==========================================================================
   2. GLOBAL APP STATE
   ========================================================================== */
let currentUser = null;
let authResolved = false;
let pendingAction = null;
let extraAdminEmails = [];
let maxUploadKb = 700;

// Live Firestore collections
let liveMods = [];
let liveUploads = [];
let liveProducts = [];
let livePolls = [];
let liveSocialLinks = [];

// Social Links profile defaults
let socialProfile = {
  name: "Rehan",
  bio: "Minecraft Content Creator & Web Developer from Hyderabad.",
  avatar: "",
  profileAlign: "center",     // "left" | "center" | "right"
  linksTextAlign: "left",     // "left" | "center" | "right"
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

// Active section tracking (for refresh persistence)
let activeSectionName = "home";

// Dirty-state snapshots for unsaved form confirmation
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
   3. SECURITY, FORMATTING & UTILITY HELPERS
   ========================================================================== */
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&",
    "<": "<",
    ">": ">",
    '"': "",
    "'": ""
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

function refreshIcons() {
  if (window.lucide) lucide.createIcons();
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
   4. MODAL & UNSAVED CHANGES GUARD SYSTEM
   ========================================================================== */
function getFormSnapshot(formEl) {
  if (!formEl) return "";
  const parts = [];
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
  const formId = GUARDED_FORM_MODALS[modalId];
  if (!formId) return;
  const form = document.getElementById(formId);
  if (form) formDirtySnapshots.set(modalId, getFormSnapshot(form));
}

function isModalFormDirty(modalId) {
  const formId = GUARDED_FORM_MODALS[modalId];
  if (!formId) return false;
  const form = document.getElementById(formId);
  if (!form) return false;
  const initial = formDirtySnapshots.get(modalId);
  if (initial === undefined) return false;
  return getFormSnapshot(form) !== initial;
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
  formDirtySnapshots.delete(modalIdFallback(id));
}

function modalIdFallback(id) {
  return id;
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
   5. PRIVACY-SAFE ANALYTICS TRACKING (NO FULL IP STORED)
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
  } catch { /* Firestore rules might restrict writes */ }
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
  } catch { /* Silent fallback until rules are updated */ }
}

function maybeTrackInitialVisit() {
  if (sessionStorage.getItem("mh_visit_logged")) return;
  sessionStorage.setItem("mh_visit_logged", "1");
  trackSiteMetric("visitors");
}

/* ==========================================================================
   6. LIVE ADMIN CUSTOMIZE SYNC (TAB TITLE, ICON, LABELS, UPLOAD SIZE, COLORS)
   ========================================================================== */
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

function applySiteCustomize(cfg = {}) {
  const root = document.documentElement;

  // Browser tab title
  document.title = cfg.tabTitle && cfg.tabTitle.trim() ? cfg.tabTitle.trim() : "MinecraftHangout";

  // Browser tab icon (favicon)
  const fav = document.getElementById("siteFavicon");
  const favUrl = cfg.favicon || cfg.faviconUrl || "";
  if (fav) {
    fav.href = isSafeImgSrc(favUrl) ? favUrl : "images.jpeg";
  }

  // Customizable sidebar tab names & page headings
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

  // Dynamic max upload size configured by Admin (clamped safely for Firestore DataURL storage)
  const configuredKb = Number(cfg.maxUploadKb || 700);
  maxUploadKb = Number.isFinite(configuredKb) && configuredKb >= 100
    ? Math.min(Math.round(configuredKb), 950)
    : 700;
  const maxLabelEl = document.getElementById("uploadMaxSizeLabel");
  if (maxLabelEl) maxLabelEl.textContent = formatSizeLimit(maxUploadKb);

  // Custom theme background photo
  const bgLayer = document.getElementById("customBgLayer");
  const bgOverlay = document.getElementById("customBgOverlay");
  const bgImg = cfg.bgImage || cfg.bgUrl || "";
  if (bgLayer && bgOverlay) {
    if (isSafeImgSrc(bgImg)) {
      bgLayer.style.backgroundImage = `url("${bgImg}")`;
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

  // Custom colors
  const applyVar = (varName, val) => {
    if (val && /^#[0-9a-f]{6}$/i.test(String(val).trim())) {
      root.style.setProperty(varName, String(val).trim());
      return true;
    }
    root.style.removeProperty(varName);
    return false;
  };

  if (applyVar("--accent", cfg.accentColor)) {
    root.style.setProperty("--accent-hover", darkenHex(cfg.accentColor, 14));
    root.style.setProperty("--accent-soft", hexToRgba(cfg.accentColor, 0.14));
  } else {
    root.style.removeProperty("--accent-hover");
    root.style.removeProperty("--accent-soft");
  }

  applyVar("--accent-text", cfg.buttonTextColor || cfg.accentTextColor);
  applyVar("--heading-color", cfg.headingColor);
  applyVar("--text-main", cfg.textColor || cfg.paragraphColor);
  applyVar("--text-muted", cfg.mutedTextColor);
  applyVar("--bg-surface", cfg.cardColor || cfg.surfaceColor);
  applyVar("--bg-body", cfg.bodyBgColor);
}

/* ==========================================================================
   7. REAL-TIME FIRESTORE LISTENERS
   ========================================================================== */
onSnapshot(doc(db, "site_config", "main"), (snap) => {
  if (!snap.exists()) return;
  const cfg = snap.data();

  const banner = document.getElementById("announcementBanner");
  if (cfg.bannerEnabled && cfg.bannerText) {
    document.getElementById("announcementText").textContent = cfg.bannerText;
    const link = document.getElementById("announcementLink");
    if (cfg.bannerLink && isSafeUrl(cfg.bannerLink)) {
      link.href = cfg.bannerLink;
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
  if (cfg.maintenanceMode) {
    document.getElementById("maintenanceScreenMsg").textContent = cfg.maintenanceMsg || "Back soon!";
    maint.classList.remove("hidden");
  } else {
    maint.classList.add("hidden");
  }
});

onSnapshot(doc(db, "site_config", "customize"), (snap) => {
  applySiteCustomize(snap.exists() ? snap.data() : {});
});

onSnapshot(doc(db, "site_config", "admin_access"), (snap) => {
  if (snap.exists() && Array.isArray(snap.data().emails)) {
    extraAdminEmails = snap.data().emails.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean);
  } else {
    extraAdminEmails = [];
  }
});

onSnapshot(doc(db, "site_config", "social_profile"), (snap) => {
  if (snap.exists()) socialProfile = { ...socialProfile, ...snap.data() };
  renderPublicSocialLinks();
  refreshIcons();
});

onSnapshot(query(collection(db, "social_links"), orderBy("order", "asc")), (snap) => {
  liveSocialLinks = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPublicSocialLinks();
  refreshIcons();
});

onSnapshot(query(collection(db, "mods"), orderBy("createdAt", "desc")), (snap) => {
  liveMods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderMods();
  if (activeModModalItem) {
    const updated = liveMods.find((m) => m.id === activeModModalItem.id);
    if (updated) {
      activeModModalItem = updated;
      renderModModalContent(updated);
    }
  }
  refreshIcons();
});

onSnapshot(query(collection(db, "uploads"), orderBy("createdAt", "desc")), (snap) => {
  liveUploads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPngs();
  renderCommunityPosts();
  renderProfilePage();
  if (activeDetailPost) {
    const updated = liveUploads.find((u) => u.id === activeDetailPost.id);
    if (updated) {
      activeDetailPost = updated;
      renderPostDetailModal(updated);
    }
  }
  refreshIcons();
});

onSnapshot(query(collection(db, "products"), orderBy("createdAt", "desc")), (snap) => {
  liveProducts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderProducts();
  renderProfileCart();
  if (activeProductItem) {
    const updated = liveProducts.find((p) => p.id === activeProductItem.id);
    if (updated) {
      activeProductItem = updated;
      renderProductDetailModal(updated);
    }
  }
  refreshIcons();
});

onSnapshot(query(collection(db, "polls"), orderBy("createdAt", "desc")), (snap) => {
  livePolls = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPolls();
  refreshIcons();
});

/* ==========================================================================
   8. NAVIGATION, SIDEBAR PERSISTENCE, SWIPE GESTURE & SCROLL-TO-TOP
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
  document.querySelectorAll(".page-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${target}`);
  });

  if (options.persist !== false) {
    localStorage.setItem("mh_active_section", target);
    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }
  }

  if (target === "collections") renderCollectionsPage();
  if (target === "profile") renderProfilePage();
  if (target === "sociallinks" && !options.silent && !options.isInit) trackSocialEvent("view");

  // Only auto-close drawer on mobile navigation click, NEVER on refresh restore
  if (!options.isInit && window.innerWidth <= 860) {
    setSidebarOpen(false);
  }
  if (!options.keepScroll) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  refreshIcons();
}

document.querySelectorAll(".nav-item[data-section]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace("#", "").trim().toLowerCase();
  if (VALID_SECTIONS.includes(hash) && hash !== activeSectionName) {
    switchSection(hash, { persist: false });
  }
});

// Restore saved section & sidebar state on load
setSidebarOpen(localStorage.getItem("mh_sidebar_open") === "1", false);
switchSection(getInitialSection(), { persist: true, keepScroll: true, isInit: true });

// Topbar brand refresh
document.getElementById("hangoutRefresh")?.addEventListener("click", () => window.location.reload());

// Sidebar toggle button & backdrop
document.getElementById("menuToggleBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  setSidebarOpen(!document.body.classList.contains("sidebar-open"));
});
document.getElementById("sidebarBackdrop")?.addEventListener("click", () => setSidebarOpen(false));

// Mobile Swipe-to-Open / Close Sidebar (ChatGPT style)
(function setupSwipeSidebar() {
  let startX = 0;
  let startY = 0;
  let tracking = false;
  let openedAtStart = false;

  document.addEventListener("touchstart", (e) => {
    if (window.innerWidth > 860 || e.touches.length !== 1) return;
    if (document.querySelector(".modal-backdrop.open")) return;
    if (e.target.closest("input, textarea, select, .crop-stage, .settings-nav, .edition-tabs, .mods-controls-bar")) {
      return;
    }

    const touch = e.touches[0];
    openedAtStart = document.body.classList.contains("sidebar-open");
    if (!openedAtStart && touch.clientX > 110) return;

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

// Keyboard shortcuts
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
const allDropdowns = document.querySelectorAll(".dropdown");
document.getElementById("uploadMenuBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  document.getElementById("profileDropdown")?.classList.remove("open");
  document.getElementById("uploadDropdown")?.classList.toggle("open");
});
document.getElementById("profileMenuBtn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  document.getElementById("uploadDropdown")?.classList.remove("open");
  document.getElementById("profileDropdown")?.classList.toggle("open");
});
document.addEventListener("click", () => {
  allDropdowns.forEach((d) => d.classList.remove("open"));
  document.querySelectorAll(".post-dots-wrap.open").forEach((p) => p.classList.remove("open"));
});

// Smooth fast Scroll-to-Top Arrow
const scrollTopBtn = document.getElementById("scrollTopBtn");
let scrollAnimFrame = null;

window.addEventListener("scroll", () => {
  if (!scrollTopBtn) return;
  scrollTopBtn.classList.toggle("hidden", window.scrollY < 260);
}, { passive: true });

scrollTopBtn?.addEventListener("click", (e) => {
  e.preventDefault();
  if (scrollAnimFrame) cancelAnimationFrame(scrollAnimFrame);

  const startY = window.scrollY;
  if (startY <= 0) return;

  const duration = Math.min(520, Math.max(280, startY * 0.25));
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
   9. SOCIAL LINKS SECTION (BEACONS.AI STYLE)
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
      a.target = "_blank";
      a.rel = "noopener noreferrer";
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
    const existing = await getDocs(query(collection(db, "newsletter_subscribers"), where("email", "==", email)));
    if (!existing.empty) {
      showBoxMsg(msgEl, "You are already subscribed!", "success");
      input.value = "";
      return;
    }
    await addDoc(collection(db, "newsletter_subscribers"), {
      email,
      active: true,
      subscribedAt: new Date().toISOString()
    });
    showBoxMsg(msgEl, "Subscribed! Thank you for joining.", "success");
    input.value = "";
  } catch {
    showBoxMsg(msgEl, "Could not subscribe right now.", "error");
  } finally {
    btn.disabled = false;
  }
});

/* ==========================================================================
   10. MODS SECTION (SORT FIRST + BEDROCK/JAVA + HIDDEN HASHTAG SEARCH)
   ========================================================================== */
const modsSearchInput = document.getElementById("modsSearchInput");
const modsSearchClear = document.getElementById("modsSearchClear");
const modsSortSelect = document.getElementById("modsSortSelect");

document.querySelectorAll(".edition-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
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

  const comments = mod.comments || [];
  document.getElementById("modCommentsList").innerHTML = comments.length
    ? comments.map((c) => `<div class="comment-item"><strong>${escapeHtml(c.author)} ${c.isOwner ? OWNER_BADGE_INLINE : ""}</strong> ${escapeHtml(c.text)}</div>`).join("")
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
  showToast("Comment posted!");
});

/* ==========================================================================
   11. MINECRAFT PNGS SECTION (HIDDEN HASHTAG SEARCH)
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
    showToast("Downloading PNG...");
  } catch {
    window.open(activePngPreview.thumb, "_blank", "noopener,noreferrer");
  }
});

/* ==========================================================================
   12. PRODUCTS SECTION (CUT ₹ + ACTUAL ₹ + -XX% DETAIL MODAL + CART)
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
  const saved = isItemInAnyCollection(prod.id);
  const card = document.createElement("div");
  card.className = "item-card clickable";

  const origText = formatPriceText(prod.originalPrice || prod.cutPrice || "");
  const nowText = formatPriceText(prod.price || "");
  const thumb = isSafeImgSrc(prod.thumb)
    ? `<img src="${escapeHtml(prod.thumb)}" alt="${escapeHtml(prod.title)}" loading="lazy" />`
    : `<div class="thumb-placeholder"><i data-lucide="shopping-bag"></i></div>`;

  // Compact card shows ONLY cut price + actual price (3 items appear in detail modal)
  card.innerHTML = `
    <button type="button" class="card-save-top ${saved ? "saved" : ""}" title="Save"><i data-lucide="${saved ? "bookmark-check" : "bookmark"}"></i></button>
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
    openSavePicker({ ...prod, type: "Product" });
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

  // 1. Cut Price (with ₹)
  if (rawOrig) {
    origEl.textContent = formatPriceText(rawOrig);
    origEl.classList.remove("hidden");
  } else {
    origEl.classList.add("hidden");
  }

  // 2. Actual Price (with ₹)
  nowEl.textContent = formatPriceText(rawNow) || "Check price";

  // 3. Discount Percentage (-65% style — manual from Admin or auto-calculated)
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
  refreshIcons();
}

async function toggleCartItem(prod) {
  if (!currentUser) {
    return openAuthModal("Sign in to add products to your cart.", () => toggleCartItem(prod));
  }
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
      price: prod.price || "",
      originalPrice: prod.originalPrice || prod.cutPrice || "",
      discountPercent: prod.discountPercent || prod.discount || "",
      description: prod.description || prod.subtitle || "",
      url: prod.url || ""
    });
    showToast("Added to your cart!");
  }

  currentUser.cart = cart;
  await updateDoc(doc(db, "users", currentUser.id), { cart });
  if (activeProductItem && activeProductItem.id === prod.id) {
    renderProductDetailModal(activeProductItem);
  }
  renderProfilePage();
}

document.getElementById("pdAddCartBtn")?.addEventListener("click", () => {
  if (activeProductItem) toggleCartItem(activeProductItem);
});

document.getElementById("pdBuyNowBtn")?.addEventListener("click", () => {
  if (activeProductItem) trackSiteMetric("productClicks", activeProductItem.id);
});

/* ==========================================================================
   13. COMMUNITY POSTS (HIDDEN HASHTAG SEARCH + DETAIL MODAL + 3-DOTS MENU)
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
  document.getElementById("postDetailAuthor").innerHTML = `by ${escapeHtml(post.author || "User")} ${post.isOwner ? OWNER_BADGE_INLINE : ""}`;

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
    ? comments.map((c) => `<div class="comment-item"><strong>${escapeHtml(c.author)} ${c.isOwner ? OWNER_BADGE_INLINE : ""}</strong> ${escapeHtml(c.text)}</div>`).join("")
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
  showToast("Comment posted!");
});

// Edit own Community Post (preserves Admin's hidden hashtags untouched)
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
   14. GENERIC CARD BUILDER (NO VISIBLE HASHTAGS ANYWHERE)
   ========================================================================== */
async function toggleLike(item) {
  if (!currentUser) return openAuthModal("Sign in to like.");
  const col = item.type === "Mod" ? "mods" : item.type === "Product" ? "products" : "uploads";
  const likes = Array.isArray(item.likes) ? [...item.likes] : [];
  const idx = likes.indexOf(currentUser.id);
  if (idx > -1) likes.splice(idx, 1);
  else likes.push(currentUser.id);
  try {
    await updateDoc(doc(db, col, item.id), { likes });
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
      <div class="item-sub">${isComm ? `by ${escapeHtml(item.author || "User")} ${item.isOwner ? OWNER_BADGE_INLINE : ""}` : escapeHtml(item.subtitle || "")}</div>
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
   15. POLLS SECTION
   ========================================================================== */
async function togglePollVote(poll, optNum) {
  if (!currentUser) return openAuthModal("Sign in to vote.");
  const field = optNum === 1 ? "option1Votes" : "option2Votes";
  const votes = Array.isArray(poll[field]) ? [...poll[field]] : [];
  const idx = votes.indexOf(currentUser.id);
  if (idx > -1) votes.splice(idx, 1);
  else votes.push(currentUser.id);
  try {
    await updateDoc(doc(db, "polls", poll.id), { [field]: votes });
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
   16. CIRCULAR PROFILE PHOTO CROPPER (CANVAS + TOUCH & MOUSE DRAG)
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
   17. AUTH, PROFILE, COLLECTIONS, COMMUNITY UPLOAD & SETTINGS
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
        cart: [],
        collections: [{ id: makeId(), name: "Favorites", items: [] }],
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
    const snap = await getDoc(doc(db, "users", fbUser.uid));
    currentUser = snap.exists()
      ? { cart: [], collections: [], ...snap.data() }
      : {
          id: fbUser.uid,
          displayName: fbUser.email.split("@")[0],
          username: fbUser.email.split("@")[0],
          email: fbUser.email,
          cart: [],
          collections: []
        };
  } else {
    currentUser = null;
  }
  authResolved = true;
  refreshAllUI();
  maybeTrackInitialVisit();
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

// Profile Page rendering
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
    cartGrid.innerHTML = `<div class="empty-card">Your cart is empty. Browse Products and tap "Add to Cart"!</div>`;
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
  if (!commGrid || !colsWrap) return;

  if (!currentUser) {
    document.getElementById("profileAvatarLg").innerHTML = `<i data-lucide="user"></i>`;
    document.getElementById("profileDisplayName").textContent = "Guest";
    document.getElementById("profileOwnerBadges").classList.add("hidden");
    document.getElementById("profileUsernameTag").textContent = "@guest";
    document.getElementById("profileBio").textContent = authResolved ? "Sign in to view your profile and cart." : "Loading...";
    document.getElementById("profilePostCount").textContent = "0 Posts";
    document.getElementById("profileColCount").textContent = "0 Collections";
    document.getElementById("profileCartCount").textContent = "0 In Cart";
    commGrid.innerHTML = `<div class="empty-card">Sign in to view your posts.</div>`;
    colsWrap.innerHTML = "";
    renderProfileCart();
    return;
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

  renderProfileCart();

  commGrid.innerHTML = "";
  if (!myPosts.length) {
    commGrid.innerHTML = `<div class="empty-card">No community posts yet.</div>`;
  } else {
    myPosts.forEach((p) => commGrid.appendChild(buildItemCard(p)));
  }

  renderCollectionsInto(colsWrap);
}

// Edit Profile
document.getElementById("openEditProfileBtn")?.addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to edit your profile.");
  pendingAvatarDataUrl = currentUser.avatar || "";
  document.getElementById("editNameInput").value = currentUser.displayName || currentUser.username;
  document.getElementById("editUsernameInput").value = currentUser.username;
  document.getElementById("editBioInput").value = currentUser.bio || "";
  document.getElementById("editAvatarInput").value = "";
  document.getElementById("editAvatarFileName").textContent = pendingAvatarDataUrl ? "Current photo set" : "No file selected";
  document.getElementById("editAvatarMiniPreview").innerHTML = isSafeImgSrc(pendingAvatarDataUrl)
    ? `<img src="${escapeHtml(pendingAvatarDataUrl)}" alt="Avatar" />`
    : "";
  openModal("editProfileModal");
});

document.getElementById("editAvatarInput")?.addEventListener("change", (e) => {
  const file = e.target.files[0];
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
    avatar: pendingAvatarDataUrl
  });
  currentUser = { ...currentUser, displayName, username, bio, avatar: pendingAvatarDataUrl };
  closeModal("editProfileModal", true);
  refreshAllUI();
  showToast("Profile updated!");
});

// Collections
async function saveCols() {
  if (currentUser) {
    await updateDoc(doc(db, "users", currentUser.id), { collections: currentUser.collections });
  }
}

function isItemInAnyCollection(id) {
  return Boolean(currentUser?.collections?.some((c) => c.items?.some((i) => i.id === id)));
}

function openSavePicker(item) {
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
  showToast(editingCollectionId ? "Collection renamed!" : "Collection created!");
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

// Community Post Upload (enforces dynamic maxUploadKb from Admin Customize)
document.getElementById("uploadFile")?.addEventListener("change", (e) => {
  const file = e.target.files[0];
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
  showToast("Community Post uploaded!");
});

// Settings Tabs, Account Actions, Theme & Language
document.querySelectorAll(".settings-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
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
    const newEmail = document.getElementById("newEmail").value.trim();
    await updateEmail(auth.currentUser, newEmail);
    await updateDoc(doc(db, "users", currentUser.id), { email: newEmail });
    closeModal("changeEmailModal", true);
    showToast("Email updated!");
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
