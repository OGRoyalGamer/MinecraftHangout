import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, updateEmail, updatePassword, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, updateDoc, deleteDoc, collection, addDoc, getDocs, onSnapshot, query, where, orderBy, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBfjZJPbDuH8Zay_kCufHherIGZQO-3h7s",
  authDomain: "minecrafthangout.firebaseapp.com",
  projectId: "minecrafthangout",
  storageBucket: "minecrafthangout.firebasestorage.app",
  messagingSenderId: "562545041004",
  appId: "1:562545041004:web:aaac70c33a5edd64530249",
  measurementId: "G-R6KRHR54SH"
};

const OWNER_EMAILS = ["rehan18122006@gmail.com", "mirzarehanbaig18122006@gmail.com"];
const OWNER_BADGE_INLINE = `<span class="owner-badges"><svg class="blue-tick" viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="12" r="10" fill="#00c2ff"/><path d="M8.5 12.5l2.2 2.2 4.8-5" stroke="#07131a" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="owner-pill" style="font-size:0.6rem;padding:2px 6px;">OWNER</span></span>`;

const app = initializeApp(firebaseConfig);
getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
lucide.createIcons();

let currentUser = null, pendingAction = null, editingCollectionId = null, pickerTargetItem = null, pendingAvatarDataUrl = null;
let activePngPreview = null, activeModModalItem = null, activeCommentPost = null;
let editingPostId = null, deletingPostId = null;
let currentFileDataUrl = "";

let liveMods = [], liveUploads = [], liveProducts = [], livePolls = [];
let socialProfile = { name: "Rehan", bio: "Minecraft Content Creator & Web Developer from Hyderabad. Mods, PNGs, Royal SMP & Gaming!", avatar: "", showVerified: true, newsletterEnabled: true, ignoreAdminTraffic: true, socials: {} };
let liveSocialLinks = [];

let activeModEdition = "Bedrock", modSearchByEdition = { Bedrock: "", Java: "" };

function isOwnerUser(u) { return Boolean(u && OWNER_EMAILS.includes((u.email || "").toLowerCase())); }
function todayUTC() { return new Date().toISOString().slice(0, 10); }

// ==========================================
// MODAL CLOSE + UNSAVED INPUT CONFIRMATION GUARD
// ==========================================
const modalInitialSnapshots = new Map();
let pendingCloseModalId = null;

function getModalSnapshot(modalEl) {
  const fields = modalEl.querySelectorAll("form input, form textarea, form select");
  return Array.from(fields).map((el, idx) => {
    const key = el.id || el.name || `field_${idx}`;
    if (el.type === "file") return `${key}:files=${el.files ? el.files.length : 0}`;
    if (el.type === "checkbox" || el.type === "radio") return `${key}:checked=${el.checked}`;
    return `${key}:val=${el.value}`;
  }).join("|");
}

function captureModalSnapshot(id) {
  const el = document.getElementById(id);
  if (!el) return;
  modalInitialSnapshots.set(id, getModalSnapshot(el));
}

function isModalFormDirty(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  const forms = el.querySelectorAll("form");
  if (!forms.length) return false;

  const initial = modalInitialSnapshots.get(id) ?? "";
  const current = getModalSnapshot(el);
  if (current !== initial) return true;

  for (const f of el.querySelectorAll("form input, form textarea")) {
    if (f.type === "file" && f.files?.length > 0) return true;
    if (f.type !== "hidden" && f.type !== "file" && f.value.length > 0 && initial === "") return true;
  }
  return false;
}

function forceCloseModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  modalInitialSnapshots.delete(id);
  el.querySelectorAll("form").forEach((f) => f.reset());
  if (id === "authModal") pendingAction = null;
  if (id === "uploadModal") {
    currentFileDataUrl = "";
    const fn = document.getElementById("uploadFileName");
    const img = document.getElementById("uploadPreviewImg");
    const ph = document.getElementById("previewPlaceholder");
    if (fn) fn.textContent = "No image chosen";
    if (img) img.style.display = "none";
    if (ph) ph.style.display = "block";
  }
}

function requestCloseModal(id) {
  if (id === "discardConfirmModal") {
    document.getElementById("discardConfirmModal")?.classList.remove("open");
    pendingCloseModalId = null;
    return;
  }
  if (isModalFormDirty(id)) {
    pendingCloseModalId = id;
    document.getElementById("discardConfirmModal").classList.add("open");
    lucide.createIcons();
    return;
  }
  forceCloseModal(id);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("open");
  captureModalSnapshot(id);
  lucide.createIcons();
}

function closeModal(id) {
  forceCloseModal(id);
}

document.querySelectorAll("[data-close-modal]").forEach((b) => {
  b.addEventListener("click", () => requestCloseModal(b.dataset.closeModal));
});

document.getElementById("discardKeepEditingBtn")?.addEventListener("click", () => requestCloseModal("discardConfirmModal"));
document.getElementById("discardKeepEditingX")?.addEventListener("click", () => requestCloseModal("discardConfirmModal"));
document.getElementById("discardConfirmCloseBtn")?.addEventListener("click", () => {
  const target = pendingCloseModalId;
  document.getElementById("discardConfirmModal")?.classList.remove("open");
  pendingCloseModalId = null;
  if (target) forceCloseModal(target);
});

// ==========================================
// PRIVACY-SAFE COUNTRY/STATE TRACKING (NO IP)
// ==========================================
let cachedGeo = null;
async function getGeoLocationSafe() {
  if (cachedGeo) return cachedGeo;
  try {
    const res = await fetch("https://ipapi.co/json/");
    const data = await res.json();
    cachedGeo = {
      country: (data.country_name || "Unknown").replace(/[.$/[\]#]/g, "_"),
      state: (data.region || "Unknown").replace(/[.$/[\]#]/g, "_")
    };
  } catch {
    cachedGeo = { country: "Unknown", state: "Unknown" };
  }
  return cachedGeo;
}

async function trackSocialEvent(type, linkId = null) {
  if (socialProfile.ignoreAdminTraffic && isOwnerUser(currentUser)) return;
  if (/bot|crawl|spider|headless/i.test(navigator.userAgent)) return;

  const geo = await getGeoLocationSafe();
  const day = todayUTC();
  const dailyRef = doc(db, "social_daily_stats", day);
  const totalsRef = doc(db, "site_config", "social_totals");

  try {
    const dailyUpdate = {
      date: day,
      [type === "view" ? "views" : "clicks"]: increment(1),
      [`countries.${geo.country}.${type === "view" ? "views" : "clicks"}`]: increment(1),
      [`states.${geo.country} - ${geo.state}.${type === "view" ? "views" : "clicks"}`]: increment(1)
    };
    if (type === "click" && linkId) {
      dailyUpdate[`linkClicks.${linkId}`] = increment(1);
      await updateDoc(doc(db, "social_links", linkId), { clicks: increment(1) });
    }
    await setDoc(dailyRef, dailyUpdate, { merge: true });
    await setDoc(totalsRef, {
      [type === "view" ? "views" : "clicks"]: increment(1),
      [`countries.${geo.country}.${type === "view" ? "views" : "clicks"}`]: increment(1),
      [`states.${geo.country} - ${geo.state}.${type === "view" ? "views" : "clicks"}`]: increment(1)
    }, { merge: true });
  } catch {}
}

// ==========================================
// REAL-TIME FIRESTORE LISTENERS
// ==========================================
onSnapshot(doc(db, "site_config", "main"), (snap) => {
  if (!snap.exists()) return;
  const cfg = snap.data();
  const banner = document.getElementById("announcementBanner");
  if (cfg.bannerEnabled && cfg.bannerText) {
    document.getElementById("announcementText").textContent = cfg.bannerText;
    const link = document.getElementById("announcementLink");
    if (cfg.bannerLink) { link.href = cfg.bannerLink; link.classList.remove("hidden"); } else link.classList.add("hidden");
    banner.classList.remove("hidden"); document.body.classList.add("has-banner");
  } else { banner.classList.add("hidden"); document.body.classList.remove("has-banner"); }
  const maint = document.getElementById("maintenanceScreen");
  if (cfg.maintenanceMode) { document.getElementById("maintenanceScreenMsg").textContent = cfg.maintenanceMsg || "Back soon!"; maint.classList.remove("hidden"); }
  else maint.classList.add("hidden");
});

onSnapshot(doc(db, "site_config", "social_profile"), (snap) => {
  if (snap.exists()) socialProfile = { ...socialProfile, ...snap.data() };
  renderPublicSocialLinks();
  lucide.createIcons();
});

onSnapshot(query(collection(db, "social_links"), orderBy("order", "asc")), (snap) => {
  liveSocialLinks = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPublicSocialLinks();
  lucide.createIcons();
});

onSnapshot(query(collection(db, "mods"), orderBy("createdAt", "desc")), (s) => {
  liveMods = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderMods();
  if (activeModModalItem) { const u = liveMods.find((m) => m.id === activeModModalItem.id); if (u) { activeModModalItem = u; renderModModalContent(u); } }
  lucide.createIcons();
});

onSnapshot(query(collection(db, "uploads"), orderBy("createdAt", "desc")), (s) => {
  liveUploads = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPngs(); renderCommunityPosts(); renderProfilePage();
  if (activeCommentPost) { const u = liveUploads.find((x) => x.id === activeCommentPost.id); if (u) { activeCommentPost = u; renderPostCommentsList(u); } }
  lucide.createIcons();
});

onSnapshot(query(collection(db, "products"), orderBy("createdAt", "desc")), (s) => {
  liveProducts = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderProducts(); lucide.createIcons();
});

onSnapshot(query(collection(db, "polls"), orderBy("createdAt", "desc")), (s) => {
  livePolls = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPolls(); lucide.createIcons();
});

// ==========================================
// RENDER PUBLIC SOCIAL LINKS PAGE
// ==========================================
function isLinkScheduledNow(link) {
  const now = todayUTC();
  if (link.startDate && now < link.startDate) return false;
  if (link.endDate && now > link.endDate) return false;
  return true;
}

function renderPublicSocialLinks() {
  const name = socialProfile.name || "Rehan";
  const avEl = document.getElementById("slProfileAvatar");
  if (avEl) avEl.innerHTML = socialProfile.avatar ? `<img src="${socialProfile.avatar}" alt="${name}"/>` : `<span>${name.charAt(0).toUpperCase()}</span>`;
  const nameEl = document.getElementById("slProfileName");
  if (nameEl) nameEl.textContent = name;
  const bioEl = document.getElementById("slProfileBio");
  if (bioEl) bioEl.textContent = socialProfile.bio || "";
  const badgeEl = document.getElementById("slVerifiedBadge");
  if (badgeEl) badgeEl.classList.toggle("hidden", socialProfile.showVerified === false);

  const nlCard = document.getElementById("slNewsletterCard");
  if (nlCard) nlCard.classList.toggle("hidden", socialProfile.newsletterEnabled === false);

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
    row.innerHTML = iconDefs.filter((d) => s[d.key]).map((d) => {
      const href = d.isMail && !s[d.key].startsWith("mailto:") ? `mailto:${s[d.key]}` : s[d.key];
      return `<a href="${href}" target="_blank" rel="noopener" class="sl-social-icon" title="${d.label}"><i data-lucide="${d.icon}"></i></a>`;
    }).join("");
  }

  const container = document.getElementById("slLinksContainer");
  if (!container) return;
  container.innerHTML = "";

  const activeLinks = liveSocialLinks.filter((l) => l.visible !== false && isLinkScheduledNow(l));
  if (!activeLinks.length) {
    container.innerHTML = `<div class="empty-card">No links published yet.</div>`;
    return;
  }

  activeLinks.forEach((link) => {
    const a = document.createElement("a");
    a.className = "sl-link-card";
    const isInternal = (link.url || "").startsWith("#");
    a.href = link.url || "#";
    if (!isInternal) { a.target = "_blank"; a.rel = "noopener"; }

    const iconHTML = link.customIconUrl
      ? `<img src="${link.customIconUrl}" alt="" />`
      : `<i data-lucide="${link.icon || "link"}"></i>`;

    a.innerHTML = `
      <div class="sl-link-icon">${iconHTML}</div>
      <div class="sl-link-text">
        <strong>${link.title}</strong>
        ${link.description ? `<span>${link.description}</span>` : ""}
      </div>
      <i data-lucide="chevron-right" class="sl-link-arrow"></i>
    `;

    a.addEventListener("click", (e) => {
      trackSocialEvent("click", link.id);
      if (isInternal) { e.preventDefault(); switchSection(link.url.replace("#", "")); }
    });
    container.appendChild(a);
  });
}

document.getElementById("openPrivacyModalBtn").addEventListener("click", () => openModal("privacyModal"));
document.getElementById("slNewsletterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("slNewsletterEmail"), msgEl = document.getElementById("slNewsletterMsg"), btn = document.getElementById("slNewsletterBtn");
  const email = input.value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showBoxMsg(msgEl, "Please enter a valid email address.", "error");

  btn.disabled = true;
  try {
    const existing = await getDocs(query(collection(db, "newsletter_subscribers"), where("email", "==", email)));
    if (!existing.empty) { showBoxMsg(msgEl, "You are already subscribed!", "success"); input.value = ""; return; }
    await addDoc(collection(db, "newsletter_subscribers"), { email, active: true, subscribedAt: new Date().toISOString() });
    showBoxMsg(msgEl, "Subscribed! Thank you for joining.", "success");
    input.value = "";
  } catch { showBoxMsg(msgEl, "Could not subscribe right now.", "error"); }
  finally { btn.disabled = false; }
});

// ==========================================
// HELPERS & NAVIGATION
// ==========================================
const toastEl = document.getElementById("toast"); let toastTimer;
function showToast(m) { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000); }
function showBoxMsg(el, t, type) { el.textContent = t; el.className = `status-msg ${type}`; el.classList.remove("hidden"); }
function makeId() { return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}`; }

document.getElementById("hangoutRefresh").addEventListener("click", () => window.location.reload());
document.getElementById("menuToggleBtn").addEventListener("click", (e) => { e.stopPropagation(); document.body.classList.toggle("sidebar-open"); });
document.getElementById("sidebarBackdrop").addEventListener("click", () => document.body.classList.remove("sidebar-open"));
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
    e.preventDefault();
    document.body.classList.toggle("sidebar-open");
  } else if (e.key === "Escape") {
    if (document.getElementById("discardConfirmModal")?.classList.contains("open")) {
      return requestCloseModal("discardConfirmModal");
    }
    const openModals = Array.from(document.querySelectorAll(".modal-backdrop.open"));
    if (openModals.length) {
      requestCloseModal(openModals[openModals.length - 1].id);
    }
  }
});

function switchSection(sec) {
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.section === sec));
  document.querySelectorAll(".page-section").forEach((s) => s.classList.toggle("active", s.id === `section-${sec}`));
  if (sec === "collections") renderCollectionsPage();
  if (sec === "sociallinks") trackSocialEvent("view");
  if (window.innerWidth <= 860) document.body.classList.remove("sidebar-open");
}
document.querySelectorAll(".nav-item").forEach((b) => b.addEventListener("click", () => switchSection(b.dataset.section)));

const dropdowns = document.querySelectorAll(".dropdown");
document.getElementById("uploadMenuBtn").addEventListener("click", (e) => { e.stopPropagation(); document.getElementById("profileDropdown").classList.remove("open"); document.getElementById("uploadDropdown").classList.toggle("open"); });
document.getElementById("profileMenuBtn").addEventListener("click", (e) => { e.stopPropagation(); document.getElementById("uploadDropdown").classList.remove("open"); document.getElementById("profileDropdown").classList.toggle("open"); });
document.addEventListener("click", () => {
  dropdowns.forEach((d) => d.classList.remove("open"));
  document.querySelectorAll(".post-dots-wrap.open").forEach((p) => p.classList.remove("open"));
});

document.getElementById("navUploadCommunityBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to upload a Community Post.");
  if (currentUser.banned) return showToast("Your account is restricted.");
  document.getElementById("uploadForm").reset();
  currentFileDataUrl = "";
  document.getElementById("uploadFileName").textContent = "No image chosen";
  document.getElementById("uploadPreviewImg").style.display = "none";
  document.getElementById("previewPlaceholder").style.display = "block";
  openModal("uploadModal");
});
document.getElementById("navCreateCollectionBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to create a collection.");
  editingCollectionId = null; document.getElementById("collectionModalName").value = ""; openModal("collectionModal");
});

// ==========================================
// MODS (BEDROCK & JAVA ONLY + SEARCH)
// ==========================================
const modsSearchInput = document.getElementById("modsSearchInput"), modsSearchClear = document.getElementById("modsSearchClear");
document.querySelectorAll(".edition-tab").forEach((tab) => tab.addEventListener("click", () => {
  activeModEdition = tab.dataset.edition;
  document.querySelectorAll(".edition-tab").forEach((t) => t.classList.toggle("active", t === tab));
  modsSearchInput.value = modSearchByEdition[activeModEdition];
  modsSearchInput.placeholder = `Search ${activeModEdition} mods...`;
  modsSearchClear.classList.toggle("hidden", !modsSearchInput.value);
  renderMods(); lucide.createIcons();
}));
modsSearchInput.addEventListener("input", () => { modSearchByEdition[activeModEdition] = modsSearchInput.value; modsSearchClear.classList.toggle("hidden", !modsSearchInput.value); renderMods(); lucide.createIcons(); });
modsSearchClear.addEventListener("click", () => { modsSearchInput.value = ""; modSearchByEdition[activeModEdition] = ""; modsSearchClear.classList.add("hidden"); renderMods(); lucide.createIcons(); });

function renderMods() {
  const g = document.getElementById("modsGrid"); if (!g) return; g.innerHTML = "";
  const term = (modSearchByEdition[activeModEdition] || "").trim().toLowerCase();
  const list = liveMods.filter((m) => {
    if ((m.edition || "Java") !== activeModEdition) return false;
    if (!term) return true;
    return (m.title || "").toLowerCase().includes(term) || (m.subtitle || "").toLowerCase().includes(term) || (m.hashtags || "").toLowerCase().includes(term);
  });
  if (!list.length) return (g.innerHTML = `<div class="empty-card">No ${activeModEdition} mods found.</div>`);
  list.forEach((m) => g.appendChild(buildItemCard(m)));
}

async function openModModal(mod) {
  activeModModalItem = mod; renderModModalContent(mod); openModal("modDetailModal"); lucide.createIcons();
  try { await updateDoc(doc(db, "mods", mod.id), { views: increment(1) }); } catch {}
}
function renderModModalContent(mod) {
  document.getElementById("modModalTitle").textContent = mod.title || "Mod";
  document.getElementById("modModalImg").src = mod.thumb || "";
  document.getElementById("modModalDesc").textContent = mod.subtitle || "No description.";
  document.getElementById("modModalViews").textContent = `${mod.views || 0} views`;
  document.getElementById("modModalLikes").textContent = `${(mod.likes || []).length} likes`;
  document.getElementById("modModalTags").innerHTML = [mod.edition || "Java", mod.version, mod.loader, mod.category, mod.environment].filter(Boolean).map((t) => `<span class="item-badge">${t}</span>`).join("");
  const mr = document.getElementById("btnModrinth"), cf = document.getElementById("btnCurseforge");
  const mrUrl = mod.modrinthUrl || mod.url || "", cfUrl = mod.curseforgeUrl || "";
  mr.href = mrUrl || "#"; mr.classList.toggle("hidden", !mrUrl);
  cf.href = cfUrl || "#"; cf.classList.toggle("hidden", !cfUrl);
  document.getElementById("modCommentsList").innerHTML = (mod.comments || []).length
    ? mod.comments.map((c) => `<div class="comment-item"><strong>${c.author} ${c.isOwner ? OWNER_BADGE_INLINE : ""}</strong> ${c.text}</div>`).join("")
    : `<p class="item-sub">No comments yet.</p>`;
}
document.getElementById("shareModBtn").addEventListener("click", () => { navigator.clipboard?.writeText(window.location.href); showToast("Link copied!"); });
document.getElementById("modCommentForm").addEventListener("submit", async (e) => {
  e.preventDefault(); if (!currentUser) return openAuthModal("Sign in to comment.");
  if (currentUser.banned) return showToast("Restricted.");
  const inp = document.getElementById("modCommentInput"), text = inp.value.trim();
  if (!text || !activeModModalItem) return;
  await updateDoc(doc(db, "mods", activeModModalItem.id), { comments: [...(activeModModalItem.comments || []), { author: currentUser.displayName || currentUser.username, isOwner: isOwnerUser(currentUser), text, createdAt: new Date().toISOString() }] });
  inp.value = "";
  captureModalSnapshot("modDetailModal");
  showToast("Comment posted!");
});

// ==========================================
// PNGS (HIDDEN HASHTAGS SEARCH) & PRODUCTS
// ==========================================
const pngSearchInput = document.getElementById("pngSearchInput"), pngSearchClear = document.getElementById("pngSearchClear");
pngSearchInput.addEventListener("input", () => { pngSearchClear.classList.toggle("hidden", !pngSearchInput.value); renderPngs(); lucide.createIcons(); });
pngSearchClear.addEventListener("click", () => { pngSearchInput.value = ""; pngSearchClear.classList.add("hidden"); renderPngs(); lucide.createIcons(); });

function renderPngs() {
  const g = document.getElementById("pngGrid"); if (!g) return; g.innerHTML = "";
  const t = pngSearchInput.value.trim().toLowerCase().replace(/^#/, "");
  const list = liveUploads.filter((m) => {
    if (m.type !== "PNG") return false;
    if (!t) return true;
    return (m.title || "").toLowerCase().includes(t) || (m.hashtags || "").toLowerCase().includes(t);
  });
  if (!list.length) return (g.innerHTML = `<div class="empty-card">No Minecraft PNGs found.</div>`);
  list.forEach((p) => g.appendChild(buildItemCard(p)));
}

const prodSearchInput = document.getElementById("productsSearchInput"), prodSearchClear = document.getElementById("productsSearchClear");
prodSearchInput.addEventListener("input", () => { prodSearchClear.classList.toggle("hidden", !prodSearchInput.value); renderProducts(); lucide.createIcons(); });
prodSearchClear.addEventListener("click", () => { prodSearchInput.value = ""; prodSearchClear.classList.add("hidden"); renderProducts(); lucide.createIcons(); });

function renderProducts() {
  const g = document.getElementById("productsGrid"); if (!g) return; g.innerHTML = "";
  const t = prodSearchInput.value.trim().toLowerCase();
  const list = liveProducts.filter((p) => !t || (p.title || "").toLowerCase().includes(t) || (p.price || "").toLowerCase().includes(t));
  if (!list.length) return (g.innerHTML = `<div class="empty-card">No products found.</div>`);
  list.forEach((p) => g.appendChild(buildItemCard(p)));
}

function openPngPreview(item) {
  activePngPreview = item;
  document.getElementById("pngPreviewTitle").textContent = item.title || "Minecraft PNG";
  document.getElementById("pngPreviewImg").src = item.thumb || "";
  document.getElementById("pngPreviewAuthor").textContent = `Uploaded by ${item.author || "Admin"}`;
  openModal("pngPreviewModal");
}
document.getElementById("sharePngBtn").addEventListener("click", () => { navigator.clipboard?.writeText(window.location.href); showToast("Link copied!"); });
document.getElementById("pngDownloadBtn").addEventListener("click", async () => {
  if (!activePngPreview?.thumb) return showToast("No image.");
  const a = document.createElement("a");
  a.href = activePngPreview.thumb.startsWith("data:") ? activePngPreview.thumb : URL.createObjectURL(await (await fetch(activePngPreview.thumb)).blob());
  a.download = `${(activePngPreview.title || "png").replace(/[^a-z0-9]/gi, "_")}.png`;
  document.body.appendChild(a); a.click(); a.remove(); showToast("Downloading...");
});

// ==========================================
// COMMUNITY POSTS (3-DOTS EDIT / DELETE + SEARCH)
// ==========================================
const commSearch = document.getElementById("communitySearchInput"), commClear = document.getElementById("communitySearchClear");
commSearch.addEventListener("input", () => { commClear.classList.toggle("hidden", !commSearch.value); renderCommunityPosts(); lucide.createIcons(); });
commClear.addEventListener("click", () => { commSearch.value = ""; commClear.classList.add("hidden"); renderCommunityPosts(); lucide.createIcons(); });

function renderCommunityPosts() {
  const g = document.getElementById("communityGrid"); if (!g) return; g.innerHTML = "";
  const t = commSearch.value.trim().toLowerCase();
  const list = liveUploads.filter((u) => {
    if (u.type !== "Community") return false;
    if (!t) return true;
    return (u.title || "").toLowerCase().includes(t) || (u.description || "").toLowerCase().includes(t) || (u.hashtags || "").toLowerCase().includes(t) || (u.author || "").toLowerCase().includes(t);
  });
  if (!list.length) return (g.innerHTML = `<div class="empty-card">No community posts found.</div>`);
  list.forEach((p) => g.appendChild(buildItemCard(p)));
}

document.getElementById("editPostForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!editingPostId || !currentUser) return;
  try {
    await updateDoc(doc(db, "uploads", editingPostId), {
      title: document.getElementById("editPostTitle").value.trim(),
      description: document.getElementById("editPostDesc").value.trim(),
      hashtags: document.getElementById("editPostHashtags").value.trim()
    });
    closeModal("editPostModal");
    showToast("Post updated!");
  } catch {
    showToast("Could not update post.");
  }
});

document.getElementById("confirmDeletePostBtn").addEventListener("click", async () => {
  if (!deletingPostId || !currentUser) return;
  try {
    await deleteDoc(doc(db, "uploads", deletingPostId));
    closeModal("deletePostModal");
    deletingPostId = null;
    showToast("Post deleted permanently.");
  } catch {
    showToast("Could not delete post.");
  }
});

function openPostComments(post) { activeCommentPost = post; document.getElementById("postCommentsTitle").textContent = `Comments — ${post.title}`; renderPostCommentsList(post); openModal("postCommentsModal"); }
function renderPostCommentsList(post) {
  document.getElementById("postCommentsList").innerHTML = (post.comments || []).length
    ? post.comments.map((c) => `<div class="comment-item"><strong>${c.author} ${c.isOwner ? OWNER_BADGE_INLINE : ""}</strong> ${c.text}</div>`).join("")
    : `<p class="item-sub">No comments yet.</p>`;
}
document.getElementById("postCommentForm").addEventListener("submit", async (e) => {
  e.preventDefault(); if (!currentUser) return openAuthModal("Sign in to comment.");
  if (currentUser.banned) return showToast("Restricted.");
  const inp = document.getElementById("postCommentInput"), text = inp.value.trim();
  if (!text || !activeCommentPost) return;
  await updateDoc(doc(db, "uploads", activeCommentPost.id), { comments: [...(activeCommentPost.comments || []), { author: currentUser.displayName || currentUser.username, isOwner: isOwnerUser(currentUser), text, createdAt: new Date().toISOString() }] });
  inp.value = "";
  captureModalSnapshot("postCommentsModal");
  showToast("Comment posted!");
});

async function toggleLike(item) {
  if (!currentUser) return openAuthModal("Sign in to like.");
  const col = item.type === "Mod" ? "mods" : item.type === "Product" ? "products" : "uploads";
  const likes = Array.isArray(item.likes) ? [...item.likes] : [];
  const i = likes.indexOf(currentUser.id);
  if (i > -1) likes.splice(i, 1); else likes.push(currentUser.id);
  try { await updateDoc(doc(db, col, item.id), { likes }); } catch {}
}

// ==========================================
// BUILD ITEM CARD
// ==========================================
function buildItemCard(item) {
  const saved = isItemInAnyCollection(item.id);
  const isMod = item.type === "Mod", isPng = item.type === "PNG", isComm = item.type === "Community", isProd = item.type === "Product";
  const liked = currentUser && (item.likes || []).includes(currentUser.id);
  const isMyPost = isComm && currentUser && item.authorId === currentUser.id;

  const card = document.createElement("div");
  card.className = `item-card ${isPng || isMod ? "clickable" : ""}`;
  const icon = isMod ? "blocks" : isProd ? "shopping-bag" : isComm ? "camera" : "image";
  const thumb = item.thumb ? `<img src="${item.thumb}" alt="${item.title}"/>` : `<div class="thumb-placeholder"><i data-lucide="${icon}"></i></div>`;

  const topLeftControls = isMyPost
    ? `<div class="post-dots-wrap">
         <button type="button" class="post-dots-btn" title="Post options"><i data-lucide="more-vertical"></i></button>
         <div class="post-dots-menu">
           <button type="button" class="dropdown-item edit-post-btn"><i data-lucide="pencil"></i><span>Edit</span></button>
           <button type="button" class="dropdown-item danger del-post-btn"><i data-lucide="trash-2"></i><span>Delete</span></button>
         </div>
       </div>`
    : (item.featured ? `<span class="featured-ribbon">Featured</span>` : "");

  card.innerHTML = `
    ${topLeftControls}
    <button type="button" class="card-save-top ${saved ? "saved" : ""}" title="Save"><i data-lucide="${saved ? "bookmark-check" : "bookmark"}"></i></button>
    <div class="item-thumb ${isComm ? "community-thumb" : ""}">${thumb}</div>
    <div class="item-body">
      <div class="item-top">
        <div class="item-title">${item.title}</div>
        ${isMod ? `<span class="item-badge">${item.edition || "Java"}</span>` : ""}
      </div>
      ${isComm && item.description ? `<div class="post-desc-text">${item.description}</div>` : ""}
      ${isComm && item.hashtags ? `<div class="post-hashtags-text">${item.hashtags}</div>` : ""}
      <div class="item-sub">${isProd ? (item.price || item.subtitle || "") : isComm ? `by ${item.author || "User"} ${item.isOwner ? OWNER_BADGE_INLINE : ""}` : (item.subtitle || "")}</div>
      <div class="card-social-bar">
        <button type="button" class="social-action-btn like-btn ${liked ? "liked" : ""}"><i data-lucide="heart"></i><span>${(item.likes || []).length}</span></button>
        ${isProd && item.url ? `<a href="${item.url}" target="_blank" rel="noopener" class="btn-link-sm">Buy →</a>` : isComm ? `<button type="button" class="social-action-btn comment-btn"><i data-lucide="message-circle"></i><span>${(item.comments || []).length}</span></button>` : isMod ? `<span>${item.views || 0} views</span>` : `<span>Download</span>`}
      </div>
    </div>
  `;

  if (isMyPost) {
    const dotsWrap = card.querySelector(".post-dots-wrap");
    card.querySelector(".post-dots-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".post-dots-wrap.open").forEach((p) => { if (p !== dotsWrap) p.classList.remove("open"); });
      dotsWrap.classList.toggle("open");
    });
    card.querySelector(".edit-post-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      dotsWrap.classList.remove("open");
      editingPostId = item.id;
      document.getElementById("editPostTitle").value = item.title || "";
      document.getElementById("editPostDesc").value = item.description || "";
      document.getElementById("editPostHashtags").value = item.hashtags || "";
      openModal("editPostModal");
    });
    card.querySelector(".del-post-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      dotsWrap.classList.remove("open");
      deletingPostId = item.id;
      openModal("deletePostModal");
    });
  }

  card.querySelector(".card-save-top").addEventListener("click", (e) => { e.stopPropagation(); openSavePicker(item); });
  card.querySelector(".like-btn").addEventListener("click", (e) => { e.stopPropagation(); toggleLike(item); });
  const cBtn = card.querySelector(".comment-btn"); if (cBtn) cBtn.addEventListener("click", (e) => { e.stopPropagation(); openPostComments(item); });
  if (isMod) card.addEventListener("click", () => openModModal(item));
  if (isPng) card.addEventListener("click", () => openPngPreview(item));
  return card;
}

// ==========================================
// POLLS, AUTH, PROFILE, COLLECTIONS, UPLOAD, SETTINGS
// ==========================================
async function togglePollVote(poll, opt) {
  if (!currentUser) return openAuthModal("Sign in to vote.");
  const f = opt === 1 ? "option1Votes" : "option2Votes";
  const v = Array.isArray(poll[f]) ? [...poll[f]] : [];
  const i = v.indexOf(currentUser.id);
  if (i > -1) v.splice(i, 1); else v.push(currentUser.id);
  try { await updateDoc(doc(db, "polls", poll.id), { [f]: v }); } catch {}
}
function renderPolls() {
  const g = document.getElementById("pollsGrid"); if (!g) return; g.innerHTML = "";
  if (!livePolls.length) return (g.innerHTML = `<div class="empty-card">No polls yet.</div>`);
  livePolls.forEach((p) => {
    const v1 = p.option1Votes || [], v2 = p.option2Votes || [], tot = v1.length + v2.length, uniq = new Set([...v1, ...v2]).size;
    const p1 = tot ? Math.round((v1.length / tot) * 100) : 0, p2 = tot ? Math.round((v2.length / tot) * 100) : 0;
    const c = document.createElement("div"); c.className = "poll-card";
    c.innerHTML = `<div class="poll-question">${p.question}</div><div class="poll-options"><button class="poll-option-btn ${currentUser && v1.includes(currentUser.id) ? "voted" : ""}" data-o="1"><div class="poll-progress-fill" style="width:${p1}%"></div><div class="poll-option-inner"><div class="poll-option-left">${p.option1Img ? `<img src="${p.option1Img}" class="poll-opt-img"/>` : ""}<span>${p.option1Text}</span></div><span class="poll-opt-pct">${p1}%</span></div></button><button class="poll-option-btn ${currentUser && v2.includes(currentUser.id) ? "voted" : ""}" data-o="2"><div class="poll-progress-fill" style="width:${p2}%"></div><div class="poll-option-inner"><div class="poll-option-left">${p.option2Img ? `<img src="${p.option2Img}" class="poll-opt-img"/>` : ""}<span>${p.option2Text}</span></div><span class="poll-opt-pct">${p2}%</span></div></button></div><div class="poll-footer"><span>${uniq} voted (${tot} total)</span><span>${p.pollType === "image" ? "Image Poll" : "Text Poll"}</span></div>`;
    c.querySelector('[data-o="1"]').addEventListener("click", () => togglePollVote(p, 1));
    c.querySelector('[data-o="2"]').addEventListener("click", () => togglePollVote(p, 2));
    g.appendChild(c);
  });
}

const authMainView = document.getElementById("authMainView"), forgotView = document.getElementById("forgotView"), statusMsg = document.getElementById("statusMsg");
let authMode = "signin";
function openAuthModal(r = "", cb = null) {
  pendingAction = cb;
  authMainView.classList.remove("hidden");
  forgotView.classList.add("hidden");
  document.getElementById("comingSoonBox").classList.add("hidden");
  statusMsg.classList.add("hidden");
  setAuthMode("signin");
  if (r) document.getElementById("authSubtext").textContent = r;
  openModal("authModal");
}
function closeAuthModal() { forceCloseModal("authModal"); }
document.querySelectorAll(".social-btn").forEach((b) => b.addEventListener("click", () => { document.getElementById("comingSoonText").textContent = `${b.dataset.provider} Sign-In coming soon!`; document.getElementById("comingSoonBox").classList.remove("hidden"); }));
document.getElementById("togglePassBtn").addEventListener("click", () => { const p = document.getElementById("passwordInput"); p.type = p.type === "password" ? "text" : "password"; });
function setAuthMode(m) { authMode = m; statusMsg.classList.add("hidden"); document.querySelectorAll(".mode-tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === m)); document.getElementById("usernameGroup").classList.toggle("hidden", m !== "signup"); document.getElementById("signupUsername").required = m === "signup"; document.getElementById("submitBtnText").textContent = m === "signup" ? "Create Account" : "Sign In"; }
document.querySelectorAll(".mode-tab").forEach((t) => t.addEventListener("click", () => setAuthMode(t.dataset.mode)));
document.getElementById("quickSwitchBtn").addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
document.getElementById("openForgotBtn").addEventListener("click", () => { authMainView.classList.add("hidden"); forgotView.classList.remove("hidden"); });
document.getElementById("backToSignInBtn").addEventListener("click", () => { forgotView.classList.add("hidden"); authMainView.classList.remove("hidden"); });

async function resolveEmail(id) {
  const c = id.trim(); if (c.includes("@")) return c.toLowerCase();
  const s = await getDocs(query(collection(db, "users"), where("usernameLower", "==", c.toLowerCase())));
  return s.empty ? null : s.docs[0].data().email;
}
document.getElementById("forgotRequestForm").addEventListener("submit", async (e) => {
  e.preventDefault(); const m = document.getElementById("forgotStatusMsg");
  try { const em = await resolveEmail(document.getElementById("forgotIdentifier").value); if (!em) return showBoxMsg(m, "Account not found.", "error"); await sendPasswordResetEmail(auth, em); showBoxMsg(m, `Reset link sent to ${em}!`, "success"); } catch (err) { showBoxMsg(m, err.message, "error"); }
});
document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    if (authMode === "signup") {
      const u = document.getElementById("signupUsername").value.trim(), em = document.getElementById("identifierInput").value.trim().toLowerCase(), p = document.getElementById("passwordInput").value;
      const cred = await createUserWithEmailAndPassword(auth, em, p);
      const ud = { id: cred.user.uid, displayName: u, username: u, usernameLower: u.toLowerCase(), email: em, provider: "email", bio: "", avatar: "", collections: [{ id: makeId(), name: "Favorites", items: [] }], createdAt: new Date().toISOString() };
      await setDoc(doc(db, "users", cred.user.uid), ud); currentUser = ud;
    } else {
      const em = await resolveEmail(document.getElementById("identifierInput").value);
      if (!em) return showBoxMsg(statusMsg, "Account not found.", "error");
      await signInWithEmailAndPassword(auth, em, document.getElementById("passwordInput").value);
    }
    e.target.reset(); const cb = pendingAction; closeAuthModal(); showToast("Signed in!"); if (typeof cb === "function") setTimeout(cb, 250);
  } catch (err) { showBoxMsg(statusMsg, err.message, "error"); }
});

onAuthStateChanged(auth, async (fbUser) => {
  if (fbUser) { const s = await getDoc(doc(db, "users", fbUser.uid)); currentUser = s.exists() ? s.data() : { id: fbUser.uid, displayName: fbUser.email.split("@")[0], username: fbUser.email.split("@")[0], email: fbUser.email, collections: [] }; }
  else currentUser = null;
  refreshAllUI();
});

function refreshAllUI() {
  const si = Boolean(currentUser);
  document.getElementById("openSignInBtn").classList.toggle("hidden", si);
  document.getElementById("logoutBtn").classList.toggle("hidden", !si);
  const pBtn = document.getElementById("profileMenuBtn");
  if (si) {
    const n = currentUser.displayName || currentUser.username;
    pBtn.classList.add("signed-in"); pBtn.innerHTML = currentUser.avatar ? `<img src="${currentUser.avatar}"/>` : n.charAt(0).toUpperCase();
    document.getElementById("settingsEmailDisplay").textContent = currentUser.email;
    document.getElementById("settingsSignInBtn").classList.add("hidden");
  } else {
    pBtn.classList.remove("signed-in"); pBtn.innerHTML = `<i data-lucide="user"></i>`;
    document.getElementById("settingsEmailDisplay").textContent = "Not signed in";
    document.getElementById("settingsSignInBtn").classList.remove("hidden");
  }
  renderMods(); renderPngs(); renderProducts(); renderPolls(); renderCommunityPosts(); renderProfilePage(); renderCollectionsPage(); lucide.createIcons();
}

document.getElementById("openSignInBtn").addEventListener("click", () => openAuthModal());
document.getElementById("settingsSignInBtn").addEventListener("click", () => openAuthModal());
document.getElementById("openProfileBtn").addEventListener("click", () => currentUser ? switchSection("profile") : openAuthModal("Sign in to view profile.", () => switchSection("profile")));
document.getElementById("logoutBtn").addEventListener("click", () => openModal("logoutModal"));
document.getElementById("confirmLogoutBtn").addEventListener("click", async () => { closeModal("logoutModal"); await signOut(auth); showToast("Logged out."); });

function renderProfilePage() {
  const cg = document.getElementById("profileCommunityGrid"), cw = document.getElementById("profileCollectionsWrap");
  if (!currentUser) { cg.innerHTML = `<div class="empty-card">Sign in to view.</div>`; cw.innerHTML = ""; return; }
  const n = currentUser.displayName || currentUser.username;
  document.getElementById("profileAvatarLg").innerHTML = currentUser.avatar ? `<img src="${currentUser.avatar}"/>` : n.charAt(0).toUpperCase();
  document.getElementById("profileDisplayName").textContent = n;
  document.getElementById("profileOwnerBadges").classList.toggle("hidden", !isOwnerUser(currentUser));
  document.getElementById("profileUsernameTag").textContent = `@${currentUser.username}`;
  document.getElementById("profileBio").textContent = currentUser.bio || "No bio added yet.";
  const mp = liveUploads.filter((u) => u.type === "Community" && u.authorId === currentUser.id);
  document.getElementById("profilePostCount").textContent = `${mp.length} Community Posts`;
  document.getElementById("profileColCount").textContent = `${(currentUser.collections || []).length} Collections`;
  cg.innerHTML = ""; if (!mp.length) cg.innerHTML = `<div class="empty-card">No community posts yet.</div>`; else mp.forEach((p) => cg.appendChild(buildItemCard(p)));
  renderCollectionsInto(cw);
}

document.getElementById("openEditProfileBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal();
  pendingAvatarDataUrl = currentUser.avatar || "";
  document.getElementById("editNameInput").value = currentUser.displayName || currentUser.username;
  document.getElementById("editUsernameInput").value = currentUser.username;
  document.getElementById("editBioInput").value = currentUser.bio || "";
  document.getElementById("editAvatarFileName").textContent = "No file selected";
  openModal("editProfileModal");
});
document.getElementById("editAvatarInput").addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  document.getElementById("editAvatarFileName").textContent = f.name;
  const r = new FileReader(); r.onload = (ev) => { pendingAvatarDataUrl = ev.target.result; }; r.readAsDataURL(f);
});
document.getElementById("editProfileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const displayName = document.getElementById("editNameInput").value.trim(), username = document.getElementById("editUsernameInput").value.trim(), bio = document.getElementById("editBioInput").value.trim();
  await updateDoc(doc(db, "users", currentUser.id), { displayName, username, usernameLower: username.toLowerCase(), bio, avatar: pendingAvatarDataUrl });
  currentUser = { ...currentUser, displayName, username, bio, avatar: pendingAvatarDataUrl };
  closeModal("editProfileModal"); refreshAllUI(); showToast("Profile updated!");
});

async function saveCols() { if (currentUser) await updateDoc(doc(db, "users", currentUser.id), { collections: currentUser.collections }); }
function isItemInAnyCollection(id) { return Boolean(currentUser?.collections?.some((c) => c.items?.some((i) => i.id === id))); }
function openSavePicker(item) { if (!currentUser) return openAuthModal("Sign in to save.", () => openSavePicker(item)); pickerTargetItem = item; document.getElementById("savePickerItemTitle").textContent = `Save "${item.title}" to:`; renderSavePickerList(); openModal("savePickerModal"); }
function renderSavePickerList() {
  const list = document.getElementById("savePickerList"); list.innerHTML = "";
  (currentUser.collections || []).forEach((col) => {
    const ic = col.items?.some((i) => i.id === pickerTargetItem.id);
    const b = document.createElement("button"); b.type = "button"; b.className = `picker-item ${ic ? "in-col" : ""}`;
    b.innerHTML = `<span>${col.name} (${col.items?.length || 0})</span><span>${ic ? "✓ Saved" : "+ Add"}</span>`;
    b.addEventListener("click", async () => { col.items = col.items || []; const idx = col.items.findIndex((i) => i.id === pickerTargetItem.id); if (idx > -1) col.items.splice(idx, 1); else col.items.unshift(pickerTargetItem); await saveCols(); renderSavePickerList(); refreshAllUI(); });
    list.appendChild(b);
  });
}
document.getElementById("quickCreateColForm").addEventListener("submit", async (e) => { e.preventDefault(); const i = document.getElementById("quickColName"); currentUser.collections = currentUser.collections || []; currentUser.collections.unshift({ id: makeId(), name: i.value.trim(), items: [] }); await saveCols(); i.value = ""; captureModalSnapshot("savePickerModal"); renderSavePickerList(); refreshAllUI(); });
document.getElementById("openCreateColBtn").addEventListener("click", () => { if (!currentUser) return openAuthModal(); editingCollectionId = null; document.getElementById("collectionModalName").value = ""; openModal("collectionModal"); });
document.getElementById("collectionModalForm").addEventListener("submit", async (e) => { e.preventDefault(); const name = document.getElementById("collectionModalName").value.trim(); if (editingCollectionId) { const c = currentUser.collections.find((x) => x.id === editingCollectionId); if (c) c.name = name; } else { currentUser.collections = currentUser.collections || []; currentUser.collections.unshift({ id: makeId(), name, items: [] }); } await saveCols(); closeModal("collectionModal"); refreshAllUI(); });
function renderCollectionsInto(container) {
  container.innerHTML = ""; if (!currentUser) return (container.innerHTML = `<div class="empty-card">Sign in to manage collections.</div>`);
  const cols = currentUser.collections || []; if (!cols.length) return (container.innerHTML = `<div class="empty-card">No collections yet.</div>`);
  cols.forEach((col) => {
    const b = document.createElement("div"); b.className = "collection-block";
    b.innerHTML = `<div class="collection-block-header"><div class="collection-title-wrap"><i data-lucide="folder"></i><h3>${col.name}</h3></div><div class="collection-actions"><button class="btn-icon-sm rename-btn">Rename</button><button class="btn-icon-sm danger del-btn">Delete</button></div></div><div class="cards-grid"></div>`;
    b.querySelector(".rename-btn").addEventListener("click", () => { editingCollectionId = col.id; document.getElementById("collectionModalName").value = col.name; openModal("collectionModal"); });
    b.querySelector(".del-btn").addEventListener("click", async () => { currentUser.collections = currentUser.collections.filter((x) => x.id !== col.id); await saveCols(); refreshAllUI(); });
    const g = b.querySelector(".cards-grid"); if (!col.items?.length) g.innerHTML = `<div class="empty-card">No items saved yet.</div>`; else col.items.forEach((it) => g.appendChild(buildItemCard(it)));
    container.appendChild(b);
  });
}
function renderCollectionsPage() { renderCollectionsInto(document.getElementById("collectionsContainer")); }

document.getElementById("uploadFile").addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (!f.type.startsWith("image/") || f.size > 700 * 1024) { e.target.value = ""; return showToast("Only images under 700KB allowed."); }
  document.getElementById("uploadFileName").textContent = f.name;
  const r = new FileReader(); r.onload = (ev) => { currentFileDataUrl = ev.target.result; const img = document.getElementById("uploadPreviewImg"); img.src = currentFileDataUrl; img.style.display = "block"; document.getElementById("previewPlaceholder").style.display = "none"; }; r.readAsDataURL(f);
});
document.getElementById("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault(); if (!currentFileDataUrl) return showToast("Select an image first.");
  await addDoc(collection(db, "uploads"), {
    type: "Community",
    title: document.getElementById("uploadTitle").value.trim(),
    description: document.getElementById("uploadDesc").value.trim(),
    hashtags: document.getElementById("uploadHashtags").value.trim(),
    thumb: currentFileDataUrl,
    authorId: currentUser.id,
    author: currentUser.displayName || currentUser.username,
    isOwner: isOwnerUser(currentUser),
    likes: [],
    comments: [],
    createdAt: new Date().toISOString()
  });
  closeModal("uploadModal"); switchSection("community"); showToast("Community Post uploaded!");
});

document.querySelectorAll(".settings-tab").forEach((t) => t.addEventListener("click", () => { document.querySelectorAll(".settings-tab").forEach((x) => x.classList.toggle("active", x === t)); document.querySelectorAll(".settings-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${t.dataset.settingsTab}`)); }));
document.getElementById("openChangeEmailBtn").addEventListener("click", () => currentUser ? openModal("changeEmailModal") : openAuthModal());
document.getElementById("openChangePassBtn").addEventListener("click", () => currentUser ? openModal("changePassModal") : openAuthModal());
document.getElementById("openDeleteModalBtn").addEventListener("click", () => currentUser ? openModal("deleteModal") : openAuthModal());
document.getElementById("emailForm").addEventListener("submit", async (e) => { e.preventDefault(); try { const em = document.getElementById("newEmail").value.trim(); await updateEmail(auth.currentUser, em); await updateDoc(doc(db, "users", currentUser.id), { email: em }); closeModal("changeEmailModal"); showToast("Email updated!"); } catch (err) { showToast(err.message); } });
document.getElementById("passwordForm").addEventListener("submit", async (e) => { e.preventDefault(); const p = document.getElementById("newPassword").value; if (p !== document.getElementById("confirmPassword").value) return showToast("Passwords don't match!"); try { await updatePassword(auth.currentUser, p); closeModal("changePassModal"); showToast("Password updated!"); } catch (err) { showToast(err.message); } });
document.getElementById("confirmDeleteBtn").addEventListener("click", async () => { try { await deleteDoc(doc(db, "users", currentUser.id)); await deleteUser(auth.currentUser); closeModal("deleteModal"); showToast("Account deleted."); } catch (err) { showToast(err.message); } });

const htmlEl = document.documentElement, sysToggle = document.getElementById("systemThemeToggle"), sysPref = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme(t) { htmlEl.setAttribute("data-theme", t); document.querySelectorAll(".theme-card").forEach((c) => c.classList.toggle("active", c.dataset.themeChoice === t)); }
document.querySelectorAll(".theme-card").forEach((c) => c.addEventListener("click", () => { if (sysToggle.checked) return; applyTheme(c.dataset.themeChoice); localStorage.setItem("mh_theme", c.dataset.themeChoice); }));
sysToggle.addEventListener("change", () => { localStorage.setItem("mh_use_system_theme", String(sysToggle.checked)); document.getElementById("themeOptions").classList.toggle("disabled", sysToggle.checked); if (sysToggle.checked) applyTheme(sysPref.matches ? "dark" : "light"); });
(function () { const u = localStorage.getItem("mh_use_system_theme") === "true"; sysToggle.checked = u; document.getElementById("themeOptions").classList.toggle("disabled", u); applyTheme(u ? (sysPref.matches ? "dark" : "light") : (localStorage.getItem("mh_theme") || "dark")); })();
