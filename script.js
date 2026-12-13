import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  onAuthStateChanged, sendPasswordResetEmail, updateEmail, updatePassword, deleteUser
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, updateDoc, deleteDoc, collection,
  addDoc, getDocs, onSnapshot, query, where, orderBy, increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBfjZJPbDuH8Zay_kCufHherIGZQO-3h7s",
  authDomain: "minecrafthangout.firebaseapp.com",
  projectId: "minecrafthangout",
  storageBucket: "minecrafthangout.firebasestorage.app",
  messagingSenderId: "562545041004",
  appId: "1:562545041004:web:aaac70c33a5edd64530249",
  measurementId: "G-R6KRHR54SH"
};

const app = initializeApp(firebaseConfig);
getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
lucide.createIcons();

// ==========================================
// FILTER OPTIONS DATA (BEDROCK & JAVA)
// ==========================================
const BEDROCK_VERSIONS = ["1.21", "1.20", "1.19", "1.18", "1.17", "1.16"];
const JAVA_LOADERS = ["Fabric", "Forge", "NeoForge", "Quilt", "LiteLoader", "Rift"];
const JAVA_VERSIONS = ["1.21.4", "1.21.1", "1.21", "1.20.6", "1.20.4", "1.20.1", "1.19.4", "1.19.2", "1.18.2", "1.16.5", "1.12.2", "1.8.9"];
const JAVA_CATEGORIES = ["Adventure", "Cursed", "Decoration", "Economy", "Equipment", "Food", "Game Mechanics", "Library", "Magic", "Management", "Minigame", "Mobs", "Optimization", "Social", "Storage", "Technology", "Transportation", "Utility", "World Generation"];
const JAVA_ENVS = ["Client", "Server", "Both"];

// ==========================================
// GLOBAL STATE
// ==========================================
let currentUser = null;
let pendingAction = null;
let editingCollectionId = null;
let pickerTargetItem = null;
let pendingAvatarDataUrl = null;
let activePngPreview = null;
let activeModModalItem = null;
let activeCommentPost = null;

let liveMods = [];
let liveUploads = [];
let livePolls = [];

// Mods Filter State
let activeModEdition = "Bedrock";
let modSearchByEdition = { Bedrock: "", Java: "" };
let modFilters = {
  bedrockVersion: "",
  javaLoader: "",
  javaVersion: "",
  javaCategory: "",
  javaEnv: ""
};

// ==========================================
// REAL-TIME LISTENERS
// ==========================================
onSnapshot(doc(db, "site_config", "main"), (snap) => {
  if (!snap.exists()) return;
  const cfg = snap.data();
  const banner = document.getElementById("announcementBanner");
  if (cfg.bannerEnabled && cfg.bannerText) {
    document.getElementById("announcementText").textContent = cfg.bannerText;
    const linkEl = document.getElementById("announcementLink");
    if (cfg.bannerLink) { linkEl.href = cfg.bannerLink; linkEl.classList.remove("hidden"); }
    else linkEl.classList.add("hidden");
    banner.classList.remove("hidden");
    document.body.classList.add("has-banner");
  } else {
    banner.classList.add("hidden");
    document.body.classList.remove("has-banner");
  }

  const maint = document.getElementById("maintenanceScreen");
  if (cfg.maintenanceMode) {
    document.getElementById("maintenanceScreenMsg").textContent = cfg.maintenanceMsg || "We are upgrading MinecraftHangout. Back soon!";
    maint.classList.remove("hidden");
  } else {
    maint.classList.add("hidden");
  }
});

onSnapshot(query(collection(db, "mods"), orderBy("createdAt", "desc")), (snap) => {
  liveMods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderHome();
  renderMods();
  if (activeModModalItem) {
    const updated = liveMods.find((m) => m.id === activeModModalItem.id);
    if (updated) { activeModModalItem = updated; renderModModalContent(updated); }
  }
  lucide.createIcons();
});

onSnapshot(query(collection(db, "uploads"), orderBy("createdAt", "desc")), (snap) => {
  liveUploads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderHome();
  renderPngs();
  renderCommunityPosts();
  renderProfilePage();
  if (activeCommentPost) {
    const updated = liveUploads.find((u) => u.id === activeCommentPost.id);
    if (updated) { activeCommentPost = updated; renderPostCommentsList(updated); }
  }
  lucide.createIcons();
});

onSnapshot(query(collection(db, "polls"), orderBy("createdAt", "desc")), (snap) => {
  livePolls = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPolls();
  lucide.createIcons();
});

// ==========================================
// HELPERS
// ==========================================
const toastEl = document.getElementById("toast");
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}
function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }
document.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", () => closeModal(b.dataset.closeModal)));

function showBoxMsg(el, text, type) { el.textContent = text; el.className = `status-msg ${type}`; el.classList.remove("hidden"); }
function makeId() { return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`; }

function timeAgo(iso) {
  if (!iso) return "";
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ==========================================
// SIDEBAR BEHAVIOR (PC: ONLY CTRL+B / MENU BTN | MOBILE: BTN / BACKDROP)
// ==========================================
document.getElementById("hangoutRefresh").addEventListener("click", () => window.location.reload());
const menuToggleBtn = document.getElementById("menuToggleBtn");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");

function closeSidebar() { document.body.classList.remove("sidebar-open"); }
function toggleSidebar() { document.body.classList.toggle("sidebar-open"); }

menuToggleBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleSidebar(); });
sidebarBackdrop.addEventListener("click", closeSidebar); // Mobile backdrop only

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
    e.preventDefault();
    toggleSidebar();
  } else if (e.key === "Escape") {
    document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
  } else if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    e.preventDefault();
    const activeSec = document.querySelector(".page-section.active")?.id;
    if (activeSec === "section-mods") document.getElementById("modsSearchInput").focus();
    else if (activeSec === "section-pngs") document.getElementById("pngSearchInput").focus();
    else if (activeSec === "section-community") document.getElementById("communitySearchInput").focus();
  }
});

// Scroll to top button
const scrollTopBtn = document.getElementById("scrollTopBtn");
window.addEventListener("scroll", () => scrollTopBtn.classList.toggle("hidden", window.scrollY < 320));
scrollTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ==========================================
// NAVIGATION & DROPDOWNS
// ==========================================
function switchSection(sectionId) {
  document.querySelectorAll(".nav-item").forEach((btn) => btn.classList.toggle("active", btn.dataset.section === sectionId));
  document.querySelectorAll(".page-section").forEach((sec) => sec.classList.toggle("active", sec.id === `section-${sectionId}`));
  if (sectionId === "collections") renderCollectionsPage();
  if (window.innerWidth <= 860) closeSidebar();
}

document.querySelectorAll(".nav-item").forEach((btn) => btn.addEventListener("click", () => switchSection(btn.dataset.section)));
document.querySelectorAll("[data-go-sec]").forEach((btn) => btn.addEventListener("click", () => switchSection(btn.dataset.goSec)));

const dropdowns = document.querySelectorAll(".dropdown");
document.getElementById("uploadMenuBtn").addEventListener("click", (e) => { e.stopPropagation(); document.getElementById("profileDropdown").classList.remove("open"); document.getElementById("uploadDropdown").classList.toggle("open"); });
document.getElementById("profileMenuBtn").addEventListener("click", (e) => { e.stopPropagation(); document.getElementById("uploadDropdown").classList.remove("open"); document.getElementById("profileDropdown").classList.toggle("open"); });
document.addEventListener("click", () => dropdowns.forEach((d) => d.classList.remove("open")));

// ==========================================
// HOME PAGE RENDER
// ==========================================
function renderHome() {
  const pngs = liveUploads.filter((u) => u.type === "PNG");
  const posts = liveUploads.filter((u) => u.type === "Community");
  document.getElementById("homeModsCount").textContent = liveMods.length;
  document.getElementById("homePngsCount").textContent = pngs.length;
  document.getElementById("homePostsCount").textContent = posts.length;

  const fGrid = document.getElementById("homeFeaturedMods");
  fGrid.innerHTML = "";
  const featured = liveMods.filter((m) => m.featured);
  const showMods = (featured.length ? featured : liveMods).slice(0, 4);
  if (!showMods.length) fGrid.innerHTML = `<div class="empty-card">No mods published yet.</div>`;
  else showMods.forEach((m) => fGrid.appendChild(buildItemCard(m)));

  const pGrid = document.getElementById("homeLatestPngs");
  pGrid.innerHTML = "";
  const showPngs = pngs.slice(0, 4);
  if (!showPngs.length) pGrid.innerHTML = `<div class="empty-card">No PNGs uploaded yet.</div>`;
  else showPngs.forEach((p) => pGrid.appendChild(buildItemCard(p)));
}

// ==========================================
// MODS FILTERS (BEDROCK & JAVA) + SEARCH
// ==========================================
function buildFilterChips(containerId, items, filterKey) {
  const box = document.getElementById(containerId);
  box.innerHTML = "";
  items.forEach((val) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-chip ${modFilters[filterKey] === val ? "active" : ""}`;
    btn.textContent = val;
    btn.addEventListener("click", () => {
      modFilters[filterKey] = modFilters[filterKey] === val ? "" : val;
      buildAllModFilters();
      renderMods();
      lucide.createIcons();
    });
    box.appendChild(btn);
  });
}

function buildAllModFilters() {
  buildFilterChips("bedrockVersionChips", BEDROCK_VERSIONS, "bedrockVersion");
  buildFilterChips("javaLoaderChips", JAVA_LOADERS, "javaLoader");
  buildFilterChips("javaVersionChips", JAVA_VERSIONS, "javaVersion");
  buildFilterChips("javaCategoryChips", JAVA_CATEGORIES, "javaCategory");
  buildFilterChips("javaEnvChips", JAVA_ENVS, "javaEnv");
}
buildAllModFilters();

const modsSearchInput = document.getElementById("modsSearchInput");
const modsSearchClear = document.getElementById("modsSearchClear");
const modsSortSelect = document.getElementById("modsSortSelect");

document.querySelectorAll(".edition-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    activeModEdition = tab.dataset.edition;
    document.querySelectorAll(".edition-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.getElementById("bedrockFiltersBox").classList.toggle("hidden", activeModEdition !== "Bedrock");
    document.getElementById("javaFiltersBox").classList.toggle("hidden", activeModEdition !== "Java");

    modsSearchInput.value = modSearchByEdition[activeModEdition];
    modsSearchInput.placeholder = `Search ${activeModEdition} mods... (Press /)`;
    modsSearchClear.classList.toggle("hidden", !modsSearchInput.value);
    renderMods();
    lucide.createIcons();
  });
});

modsSearchInput.addEventListener("input", () => {
  modSearchByEdition[activeModEdition] = modsSearchInput.value;
  modsSearchClear.classList.toggle("hidden", !modsSearchInput.value);
  renderMods();
  lucide.createIcons();
});

modsSearchClear.addEventListener("click", () => {
  modsSearchInput.value = "";
  modSearchByEdition[activeModEdition] = "";
  modsSearchClear.classList.add("hidden");
  modsSearchInput.focus();
  renderMods();
  lucide.createIcons();
});

modsSortSelect.addEventListener("change", () => { renderMods(); lucide.createIcons(); });

document.getElementById("clearModFiltersBtn").addEventListener("click", () => {
  modFilters = { bedrockVersion: "", javaLoader: "", javaVersion: "", javaCategory: "", javaEnv: "" };
  buildAllModFilters();
  renderMods();
  lucide.createIcons();
});

function renderMods() {
  const grid = document.getElementById("modsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const term = (modSearchByEdition[activeModEdition] || "").trim().toLowerCase();
  let list = liveMods.filter((m) => {
    const ed = m.edition || "Java";
    if (ed !== activeModEdition) return false;
    if (term && !(m.title || "").toLowerCase().includes(term) && !(m.subtitle || "").toLowerCase().includes(term)) return false;

    if (activeModEdition === "Bedrock") {
      if (modFilters.bedrockVersion && !(m.version || "").includes(modFilters.bedrockVersion)) return false;
    } else {
      if (modFilters.javaLoader && (m.loader || "").toLowerCase() !== modFilters.javaLoader.toLowerCase()) return false;
      if (modFilters.javaVersion && !(m.version || "").includes(modFilters.javaVersion)) return false;
      if (modFilters.javaCategory && (m.category || "").toLowerCase() !== modFilters.javaCategory.toLowerCase()) return false;
      if (modFilters.javaEnv && (m.environment || "").toLowerCase() !== modFilters.javaEnv.toLowerCase()) return false;
    }
    return true;
  });

  const sortBy = modsSortSelect.value;
  if (sortBy === "views") list.sort((a, b) => (b.views || 0) - (a.views || 0));
  else if (sortBy === "likes") list.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
  else if (sortBy === "az") list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));

  if (!list.length) return (grid.innerHTML = `<div class="empty-card">No ${activeModEdition} mods match your search/filters.</div>`);
  list.forEach((m) => grid.appendChild(buildItemCard(m)));
}

// ==========================================
// MOD DETAIL MODAL (MODRINTH + CURSEFORGE + COMMENTS)
// ==========================================
async function openModModal(mod) {
  activeModModalItem = mod;
  renderModModalContent(mod);
  openModal("modDetailModal");
  lucide.createIcons();
  try { await updateDoc(doc(db, "mods", mod.id), { views: increment(1) }); } catch {}
}

function renderModModalContent(mod) {
  document.getElementById("modModalTitle").textContent = mod.title || "Mod";
  document.getElementById("modModalImg").src = mod.thumb || "";
  document.getElementById("modModalDesc").textContent = mod.subtitle || "No description provided.";
  document.getElementById("modModalViews").textContent = `${mod.views || 0} views`;
  document.getElementById("modModalLikes").textContent = `${(mod.likes || []).length} likes`;

  const tags = [mod.edition || "Java", mod.version, mod.loader, mod.category, mod.environment].filter(Boolean);
  document.getElementById("modModalTags").innerHTML = tags.map((t) => `<span class="item-badge">${t}</span>`).join("");

  const btnModrinth = document.getElementById("btnModrinth");
  const btnCurseforge = document.getElementById("btnCurseforge");
  const mrUrl = mod.modrinthUrl || mod.url || "";
  const cfUrl = mod.curseforgeUrl || "";

  btnModrinth.href = mrUrl || "#";
  btnModrinth.classList.toggle("hidden", !mrUrl);
  btnCurseforge.href = cfUrl || "#";
  btnCurseforge.classList.toggle("hidden", !cfUrl);

  const list = document.getElementById("modCommentsList");
  const comments = mod.comments || [];
  list.innerHTML = comments.length
    ? comments.map((c) => `<div class="comment-item"><strong>${c.author}</strong>${c.text}</div>`).join("")
    : `<p class="item-sub">No comments yet. Be the first!</p>`;
}

document.getElementById("shareModBtn").addEventListener("click", () => {
  navigator.clipboard?.writeText(window.location.href);
  showToast("Link copied to clipboard!");
});

document.getElementById("modCommentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return openAuthModal("Sign in to comment.");
  if (currentUser.banned) return showToast("Your account is restricted from commenting.");
  const input = document.getElementById("modCommentInput");
  const text = input.value.trim();
  if (!text || !activeModModalItem) return;

  const updated = [...(activeModModalItem.comments || []), { author: currentUser.displayName || currentUser.username, text, createdAt: new Date().toISOString() }];
  await updateDoc(doc(db, "mods", activeModModalItem.id), { comments: updated });
  input.value = "";
  showToast("Comment posted!");
});

// ==========================================
// LIKES & COMMUNITY COMMENTS
// ==========================================
async function toggleLike(item) {
  if (!currentUser) return openAuthModal("Sign in to like items.");
  const colName = item.type === "Mod" ? "mods" : "uploads";
  const likes = Array.isArray(item.likes) ? [...item.likes] : [];
  const idx = likes.indexOf(currentUser.id);
  if (idx > -1) likes.splice(idx, 1);
  else likes.push(currentUser.id);
  try { await updateDoc(doc(db, colName, item.id), { likes }); } catch {}
}

function openPostComments(post) {
  activeCommentPost = post;
  document.getElementById("postCommentsTitle").textContent = `Comments — ${post.title}`;
  renderPostCommentsList(post);
  openModal("postCommentsModal");
}

function renderPostCommentsList(post) {
  const list = document.getElementById("postCommentsList");
  const comments = post.comments || [];
  list.innerHTML = comments.length
    ? comments.map((c) => `<div class="comment-item"><strong>${c.author}</strong>${c.text}</div>`).join("")
    : `<p class="item-sub">No comments yet.</p>`;
}

document.getElementById("postCommentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return openAuthModal("Sign in to comment.");
  if (currentUser.banned) return showToast("Your account is restricted from commenting.");
  const input = document.getElementById("postCommentInput");
  const text = input.value.trim();
  if (!text || !activeCommentPost) return;

  const updated = [...(activeCommentPost.comments || []), { author: currentUser.displayName || currentUser.username, text, createdAt: new Date().toISOString() }];
  await updateDoc(doc(db, "uploads", activeCommentPost.id), { comments: updated });
  input.value = "";
  showToast("Comment posted!");
});

// ==========================================
// BUILD ITEM CARD (MOD / PNG / COMMUNITY)
// ==========================================
function buildItemCard(item) {
  const saved = isItemInAnyCollection(item.id);
  const isMod = item.type === "Mod";
  const isPng = item.type === "PNG";
  const isCommunity = item.type === "Community";
  const liked = currentUser && (item.likes || []).includes(currentUser.id);

  const card = document.createElement("div");
  card.className = `item-card ${isPng || isMod ? "clickable" : ""}`;

  const iconName = isMod ? "blocks" : isCommunity ? "camera" : "image";
  const thumbHTML = item.thumb ? `<img src="${item.thumb}" alt="${item.title}" />` : `<div class="thumb-placeholder"><i data-lucide="${iconName}"></i></div>`;

  card.innerHTML = `
    ${item.featured ? `<span class="featured-ribbon">Featured</span>` : ""}
    <button type="button" class="card-save-top ${saved ? "saved" : ""}" title="Save to Collection">
      <i data-lucide="${saved ? "bookmark-check" : "bookmark"}"></i>
    </button>
    <div class="item-thumb ${isCommunity ? "community-thumb" : ""}">${thumbHTML}</div>
    <div class="item-body">
      <div class="item-top">
        <div class="item-title">${item.title}</div>
        <span class="item-badge">${isMod ? (item.edition || "Java") : isCommunity ? "Post" : "PNG"}</span>
      </div>
      <div class="item-sub">${item.subtitle || `by ${item.author || "User"} ${item.createdAt ? "• " + timeAgo(item.createdAt) : ""}`}</div>
      <div class="card-social-bar">
        <button type="button" class="social-action-btn like-btn ${liked ? "liked" : ""}">
          <i data-lucide="heart"></i><span>${(item.likes || []).length}</span>
        </button>
        ${isCommunity ? `<button type="button" class="social-action-btn comment-btn"><i data-lucide="message-circle"></i><span>${(item.comments || []).length}</span></button>` : isMod ? `<span>${item.views || 0} views</span>` : `<span>Click to Download</span>`}
      </div>
    </div>
  `;

  card.querySelector(".card-save-top").addEventListener("click", (e) => { e.stopPropagation(); openSavePicker(item); });
  card.querySelector(".like-btn").addEventListener("click", (e) => { e.stopPropagation(); toggleLike(item); });

  const cBtn = card.querySelector(".comment-btn");
  if (cBtn) cBtn.addEventListener("click", (e) => { e.stopPropagation(); openPostComments(item); });

  if (isMod) card.addEventListener("click", () => openModModal(item));
  if (isPng) card.addEventListener("click", () => openPngPreview(item));
  return card;
}

// ==========================================
// PNGS + SEARCH + DOWNLOAD
// ==========================================
const pngSearchInput = document.getElementById("pngSearchInput");
const pngSearchClear = document.getElementById("pngSearchClear");
pngSearchInput.addEventListener("input", () => { pngSearchClear.classList.toggle("hidden", !pngSearchInput.value); renderPngs(); lucide.createIcons(); });
pngSearchClear.addEventListener("click", () => { pngSearchInput.value = ""; pngSearchClear.classList.add("hidden"); renderPngs(); lucide.createIcons(); });

function renderPngs() {
  const grid = document.getElementById("pngGrid");
  if (!grid) return;
  grid.innerHTML = "";
  const term = pngSearchInput.value.trim().toLowerCase();
  const list = liveUploads.filter((m) => m.type === "PNG" && (!term || (m.title || "").toLowerCase().includes(term) || (m.author || "").toLowerCase().includes(term)));
  if (!list.length) return (grid.innerHTML = `<div class="empty-card">No Minecraft PNGs found.</div>`);
  list.forEach((p) => grid.appendChild(buildItemCard(p)));
}

function openPngPreview(item) {
  activePngPreview = item;
  document.getElementById("pngPreviewTitle").textContent = item.title || "Minecraft PNG";
  document.getElementById("pngPreviewImg").src = item.thumb || "";
  document.getElementById("pngPreviewAuthor").textContent = `Uploaded by ${item.author || "Community"}`;
  openModal("pngPreviewModal");
}

document.getElementById("sharePngBtn").addEventListener("click", () => { navigator.clipboard?.writeText(window.location.href); showToast("Link copied!"); });
document.getElementById("pngDownloadBtn").addEventListener("click", async () => {
  if (!activePngPreview?.thumb) return showToast("No image to download.");
  const name = (activePngPreview.title || "minecraft-png").replace(/[^a-z0-9]/gi, "_").toLowerCase();
  try {
    const a = document.createElement("a");
    if (activePngPreview.thumb.startsWith("data:")) { a.href = activePngPreview.thumb; }
    else { const blob = await (await fetch(activePngPreview.thumb)).blob(); a.href = URL.createObjectURL(blob); }
    a.download = `${name}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    showToast("Download started!");
  } catch { window.open(activePngPreview.thumb, "_blank"); }
});

// ==========================================
// COMMUNITY POSTS + SEARCH
// ==========================================
const communitySearchInput = document.getElementById("communitySearchInput");
const communitySearchClear = document.getElementById("communitySearchClear");
communitySearchInput.addEventListener("input", () => { communitySearchClear.classList.toggle("hidden", !communitySearchInput.value); renderCommunityPosts(); lucide.createIcons(); });
communitySearchClear.addEventListener("click", () => { communitySearchInput.value = ""; communitySearchClear.classList.add("hidden"); renderCommunityPosts(); lucide.createIcons(); });

function renderCommunityPosts() {
  const grid = document.getElementById("communityGrid");
  if (!grid) return;
  grid.innerHTML = "";
  const term = communitySearchInput.value.trim().toLowerCase();
  const list = liveUploads.filter((u) => u.type === "Community" && (!term || (u.title || "").toLowerCase().includes(term) || (u.author || "").toLowerCase().includes(term)));
  if (!list.length) return (grid.innerHTML = `<div class="empty-card">No community posts found.</div>`);
  list.forEach((p) => grid.appendChild(buildItemCard(p)));
}

// ==========================================
// POLLS
// ==========================================
async function togglePollVote(poll, opt) {
  if (!currentUser) return openAuthModal("Sign in to vote on polls.", () => togglePollVote(poll, opt));
  const field = opt === 1 ? "option1Votes" : "option2Votes";
  const votes = Array.isArray(poll[field]) ? [...poll[field]] : [];
  const idx = votes.indexOf(currentUser.id);
  if (idx > -1) votes.splice(idx, 1); else votes.push(currentUser.id);
  try { await updateDoc(doc(db, "polls", poll.id), { [field]: votes }); } catch {}
}

function renderPolls() {
  const grid = document.getElementById("pollsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  if (!livePolls.length) return (grid.innerHTML = `<div class="empty-card">No polls available yet.</div>`);

  livePolls.forEach((poll) => {
    const v1 = poll.option1Votes || [], v2 = poll.option2Votes || [];
    const total = v1.length + v2.length;
    const unique = new Set([...v1, ...v2]).size;
    const pct1 = total ? Math.round((v1.length / total) * 100) : 0;
    const pct2 = total ? Math.round((v2.length / total) * 100) : 0;

    const card = document.createElement("div");
    card.className = "poll-card";
    card.innerHTML = `
      <div class="poll-question">${poll.question}</div>
      <div class="poll-options">
        <button type="button" class="poll-option-btn ${currentUser && v1.includes(currentUser.id) ? "voted" : ""}" data-opt="1">
          <div class="poll-progress-fill" style="width:${pct1}%"></div>
          <div class="poll-option-inner"><div class="poll-option-left">${poll.option1Img ? `<img src="${poll.option1Img}" class="poll-opt-img"/>` : ""}<span>${poll.option1Text}</span></div><span class="poll-opt-pct">${pct1}%</span></div>
        </button>
        <button type="button" class="poll-option-btn ${currentUser && v2.includes(currentUser.id) ? "voted" : ""}" data-opt="2">
          <div class="poll-progress-fill" style="width:${pct2}%"></div>
          <div class="poll-option-inner"><div class="poll-option-left">${poll.option2Img ? `<img src="${poll.option2Img}" class="poll-opt-img"/>` : ""}<span>${poll.option2Text}</span></div><span class="poll-opt-pct">${pct2}%</span></div>
        </button>
      </div>
      <div class="poll-footer"><span>${unique} voted (${total} total)</span><span>${poll.pollType === "image" ? "Image Poll" : "Text Poll"}</span></div>
    `;
    card.querySelector('[data-opt="1"]').addEventListener("click", () => togglePollVote(poll, 1));
    card.querySelector('[data-opt="2"]').addEventListener("click", () => togglePollVote(poll, 2));
    grid.appendChild(card);
  });
}

// ==========================================
// AUTH, PROFILE, COLLECTIONS, UPLOAD, SETTINGS
// ==========================================
const authModal = document.getElementById("authModal");
const authMainView = document.getElementById("authMainView");
const forgotView = document.getElementById("forgotView");
const statusMsg = document.getElementById("statusMsg");
let authMode = "signin";

function openAuthModal(reason = "", cb = null) {
  pendingAction = cb;
  authMainView.classList.remove("hidden"); forgotView.classList.add("hidden");
  document.getElementById("comingSoonBox").classList.add("hidden"); statusMsg.classList.add("hidden");
  setAuthMode("signin");
  if (reason) document.getElementById("authSubtext").textContent = reason;
  authModal.classList.add("open");
}
function closeAuthModal() { authModal.classList.remove("open"); pendingAction = null; }
document.getElementById("closeAuthModal").addEventListener("click", closeAuthModal);
document.querySelectorAll(".social-btn").forEach((b) => b.addEventListener("click", () => {
  document.getElementById("comingSoonText").textContent = `${b.dataset.provider} Sign-In coming soon!`;
  document.getElementById("comingSoonBox").classList.remove("hidden");
}));
document.getElementById("togglePassBtn").addEventListener("click", () => {
  const p = document.getElementById("passwordInput"); p.type = p.type === "password" ? "text" : "password";
});

function setAuthMode(mode) {
  authMode = mode; statusMsg.classList.add("hidden");
  document.querySelectorAll(".mode-tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
  document.getElementById("usernameGroup").classList.toggle("hidden", mode !== "signup");
  document.getElementById("signupUsername").required = mode === "signup";
  document.getElementById("submitBtnText").textContent = mode === "signup" ? "Create Account" : "Sign In";
}
document.querySelectorAll(".mode-tab").forEach((t) => t.addEventListener("click", () => setAuthMode(t.dataset.mode)));
document.getElementById("quickSwitchBtn").addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
document.getElementById("openForgotBtn").addEventListener("click", () => { authMainView.classList.add("hidden"); forgotView.classList.remove("hidden"); });
document.getElementById("backToSignInBtn").addEventListener("click", () => { forgotView.classList.add("hidden"); authMainView.classList.remove("hidden"); });

async function resolveEmail(id) {
  const c = id.trim();
  if (c.includes("@")) return c.toLowerCase();
  const snap = await getDocs(query(collection(db, "users"), where("usernameLower", "==", c.toLowerCase())));
  return snap.empty ? null : snap.docs[0].data().email;
}

document.getElementById("forgotRequestForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msgEl = document.getElementById("forgotStatusMsg");
  try {
    const email = await resolveEmail(document.getElementById("forgotIdentifier").value);
    if (!email) return showBoxMsg(msgEl, "Account not found.", "error");
    await sendPasswordResetEmail(auth, email);
    showBoxMsg(msgEl, `Reset link sent to ${email}!`, "success");
  } catch (err) { showBoxMsg(msgEl, err.message, "error"); }
});

document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    if (authMode === "signup") {
      const username = document.getElementById("signupUsername").value.trim();
      const email = document.getElementById("identifierInput").value.trim().toLowerCase();
      const password = document.getElementById("passwordInput").value;
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const userData = { id: cred.user.uid, displayName: username, username, usernameLower: username.toLowerCase(), email, provider: "email", bio: "", avatar: "", collections: [{ id: makeId(), name: "Favorites", items: [] }], createdAt: new Date().toISOString() };
      await setDoc(doc(db, "users", cred.user.uid), userData);
      currentUser = userData;
    } else {
      const email = await resolveEmail(document.getElementById("identifierInput").value);
      if (!email) return showBoxMsg(statusMsg, "Account not found.", "error");
      await signInWithEmailAndPassword(auth, email, document.getElementById("passwordInput").value);
    }
    e.target.reset();
    const cb = pendingAction; closeAuthModal(); showToast("Signed in!");
    if (typeof cb === "function") setTimeout(cb, 250);
  } catch (err) { showBoxMsg(statusMsg, err.message, "error"); }
});

onAuthStateChanged(auth, async (fbUser) => {
  if (fbUser) {
    const snap = await getDoc(doc(db, "users", fbUser.uid));
    currentUser = snap.exists() ? snap.data() : { id: fbUser.uid, displayName: fbUser.email.split("@")[0], username: fbUser.email.split("@")[0], email: fbUser.email, collections: [] };
  } else currentUser = null;
  refreshAllUI();
});

function refreshAllUI() {
  const signedIn = Boolean(currentUser);
  document.getElementById("openSignInBtn").classList.toggle("hidden", signedIn);
  document.getElementById("logoutBtn").classList.toggle("hidden", !signedIn);
  const pBtn = document.getElementById("profileMenuBtn");
  if (signedIn) {
    const n = currentUser.displayName || currentUser.username;
    pBtn.classList.add("signed-in");
    pBtn.innerHTML = currentUser.avatar ? `<img src="${currentUser.avatar}"/>` : n.charAt(0).toUpperCase();
    document.getElementById("profileMenuLabel").textContent = `Profile (${n})`;
    document.getElementById("settingsEmailDisplay").textContent = currentUser.email;
    document.getElementById("settingsSignInBtn").classList.add("hidden");
  } else {
    pBtn.classList.remove("signed-in"); pBtn.innerHTML = `<i data-lucide="user"></i>`;
    document.getElementById("profileMenuLabel").textContent = "Profile";
    document.getElementById("settingsEmailDisplay").textContent = "Not signed in";
    document.getElementById("settingsSignInBtn").classList.remove("hidden");
  }
  renderHome(); renderMods(); renderPngs(); renderPolls(); renderCommunityPosts(); renderProfilePage(); renderCollectionsPage();
  lucide.createIcons();
}

document.getElementById("openSignInBtn").addEventListener("click", () => openAuthModal());
document.getElementById("settingsSignInBtn").addEventListener("click", () => openAuthModal());
document.getElementById("openProfileBtn").addEventListener("click", () => currentUser ? switchSection("profile") : openAuthModal("Sign in to view profile.", () => switchSection("profile")));
document.getElementById("logoutBtn").addEventListener("click", () => openModal("logoutModal"));
document.getElementById("confirmLogoutBtn").addEventListener("click", async () => { closeModal("logoutModal"); await signOut(auth); showToast("Logged out."); });

// Profile
function renderProfilePage() {
  const commGrid = document.getElementById("profileCommunityGrid");
  const colsWrap = document.getElementById("profileCollectionsWrap");
  if (!currentUser) { commGrid.innerHTML = `<div class="empty-card">Sign in to view.</div>`; colsWrap.innerHTML = ""; return; }
  const n = currentUser.displayName || currentUser.username;
  document.getElementById("profileAvatarLg").innerHTML = currentUser.avatar ? `<img src="${currentUser.avatar}"/>` : n.charAt(0).toUpperCase();
  document.getElementById("profileDisplayName").textContent = n;
  document.getElementById("profileUsernameTag").textContent = `@${currentUser.username}`;
  document.getElementById("profileBio").textContent = currentUser.bio || "No bio added yet.";
  const myPosts = liveUploads.filter((u) => u.type === "Community" && u.authorId === currentUser.id);
  document.getElementById("profilePostCount").textContent = `${myPosts.length} Community Posts`;
  document.getElementById("profileColCount").textContent = `${(currentUser.collections || []).length} Collections`;
  commGrid.innerHTML = "";
  if (!myPosts.length) commGrid.innerHTML = `<div class="empty-card">No community posts yet.</div>`;
  else myPosts.forEach((p) => commGrid.appendChild(buildItemCard(p)));
  renderCollectionsInto(colsWrap);
}

document.getElementById("openEditProfileBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal();
  pendingAvatarDataUrl = currentUser.avatar || "";
  document.getElementById("editNameInput").value = currentUser.displayName || currentUser.username;
  document.getElementById("editUsernameInput").value = currentUser.username;
  document.getElementById("editBioInput").value = currentUser.bio || "";
  openModal("editProfileModal");
});
document.getElementById("editAvatarInput").addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader(); r.onload = (ev) => { pendingAvatarDataUrl = ev.target.result; }; r.readAsDataURL(f);
});
document.getElementById("editProfileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const displayName = document.getElementById("editNameInput").value.trim();
  const username = document.getElementById("editUsernameInput").value.trim();
  const bio = document.getElementById("editBioInput").value.trim();
  await updateDoc(doc(db, "users", currentUser.id), { displayName, username, usernameLower: username.toLowerCase(), bio, avatar: pendingAvatarDataUrl });
  currentUser = { ...currentUser, displayName, username, bio, avatar: pendingAvatarDataUrl };
  closeModal("editProfileModal"); refreshAllUI(); showToast("Profile updated!");
});

// Collections
async function saveCols() { if (currentUser) await updateDoc(doc(db, "users", currentUser.id), { collections: currentUser.collections }); }
function isItemInAnyCollection(id) { return Boolean(currentUser?.collections?.some((c) => c.items?.some((i) => i.id === id))); }
function openSavePicker(item) {
  if (!currentUser) return openAuthModal("Sign in to save.", () => openSavePicker(item));
  pickerTargetItem = item;
  document.getElementById("savePickerItemTitle").textContent = `Save "${item.title}" to:`;
  renderSavePickerList(); openModal("savePickerModal");
}
function renderSavePickerList() {
  const list = document.getElementById("savePickerList"); list.innerHTML = "";
  (currentUser.collections || []).forEach((col) => {
    const inCol = col.items?.some((i) => i.id === pickerTargetItem.id);
    const b = document.createElement("button"); b.type = "button"; b.className = `picker-item ${inCol ? "in-col" : ""}`;
    b.innerHTML = `<span>${col.name} (${col.items?.length || 0})</span><span>${inCol ? "✓ Saved" : "+ Add"}</span>`;
    b.addEventListener("click", async () => {
      col.items = col.items || [];
      const idx = col.items.findIndex((i) => i.id === pickerTargetItem.id);
      if (idx > -1) col.items.splice(idx, 1); else col.items.unshift(pickerTargetItem);
      await saveCols(); renderSavePickerList(); refreshAllUI();
    });
    list.appendChild(b);
  });
}
document.getElementById("quickCreateColForm").addEventListener("submit", async (e) => {
  e.preventDefault(); const i = document.getElementById("quickColName");
  currentUser.collections = currentUser.collections || [];
  currentUser.collections.unshift({ id: makeId(), name: i.value.trim(), items: [] });
  await saveCols(); i.value = ""; renderSavePickerList(); refreshAllUI();
});
document.getElementById("openCreateColBtn").addEventListener("click", () => { if (!currentUser) return openAuthModal(); editingCollectionId = null; document.getElementById("collectionModalName").value = ""; openModal("collectionModal"); });
document.getElementById("collectionModalForm").addEventListener("submit", async (e) => {
  e.preventDefault(); const name = document.getElementById("collectionModalName").value.trim();
  if (editingCollectionId) { const c = currentUser.collections.find((x) => x.id === editingCollectionId); if (c) c.name = name; }
  else { currentUser.collections = currentUser.collections || []; currentUser.collections.unshift({ id: makeId(), name, items: [] }); }
  await saveCols(); closeModal("collectionModal"); refreshAllUI();
});
function renderCollectionsInto(container) {
  container.innerHTML = "";
  if (!currentUser) return (container.innerHTML = `<div class="empty-card">Sign in to manage collections.</div>`);
  const cols = currentUser.collections || [];
  if (!cols.length) return (container.innerHTML = `<div class="empty-card">No collections yet.</div>`);
  cols.forEach((col) => {
    const block = document.createElement("div"); block.className = "collection-block";
    block.innerHTML = `<div class="collection-block-header"><div class="collection-title-wrap"><i data-lucide="folder"></i><h3>${col.name}</h3></div><div class="collection-actions"><button class="btn-icon-sm rename-btn">Rename</button><button class="btn-icon-sm danger del-btn">Delete</button></div></div><div class="cards-grid"></div>`;
    block.querySelector(".rename-btn").addEventListener("click", () => { editingCollectionId = col.id; document.getElementById("collectionModalName").value = col.name; openModal("collectionModal"); });
    block.querySelector(".del-btn").addEventListener("click", async () => { currentUser.collections = currentUser.collections.filter((x) => x.id !== col.id); await saveCols(); refreshAllUI(); });
    const g = block.querySelector(".cards-grid");
    if (!col.items?.length) g.innerHTML = `<div class="empty-card">No items saved yet.</div>`;
    else col.items.forEach((it) => g.appendChild(buildItemCard(it)));
    container.appendChild(block);
  });
}
function renderCollectionsPage() { renderCollectionsInto(document.getElementById("collectionsContainer")); }

// Upload
let currentUploadType = "PNG", currentFileDataUrl = "";
document.querySelectorAll("[data-upload-type]").forEach((b) => b.addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to upload.");
  if (currentUser.banned) return showToast("Your account is restricted from uploading.");
  currentUploadType = b.dataset.uploadType;
  document.getElementById("uploadModalTitle").textContent = currentUploadType === "Community" ? "Upload Community Post" : "Upload PNG";
  document.getElementById("uploadForm").reset(); currentFileDataUrl = "";
  document.getElementById("uploadPreviewImg").style.display = "none";
  openModal("uploadModal");
}));
document.getElementById("uploadFile").addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (!f.type.startsWith("image/") || f.size > 700 * 1024) { e.target.value = ""; return showToast("Only images under 700KB allowed."); }
  const r = new FileReader(); r.onload = (ev) => { currentFileDataUrl = ev.target.result; const img = document.getElementById("uploadPreviewImg"); img.src = currentFileDataUrl; img.style.display = "block"; document.getElementById("previewPlaceholder").style.display = "none"; }; r.readAsDataURL(f);
});
document.getElementById("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentFileDataUrl) return showToast("Select an image first.");
  await addDoc(collection(db, "uploads"), { type: currentUploadType, title: document.getElementById("uploadTitle").value.trim(), thumb: currentFileDataUrl, authorId: currentUser.id, author: currentUser.displayName || currentUser.username, likes: [], comments: [], createdAt: new Date().toISOString() });
  closeModal("uploadModal"); switchSection(currentUploadType === "Community" ? "community" : "pngs"); showToast("Uploaded!");
});

// Settings & Theme
document.querySelectorAll(".settings-tab").forEach((t) => t.addEventListener("click", () => {
  document.querySelectorAll(".settings-tab").forEach((x) => x.classList.toggle("active", x === t));
  document.querySelectorAll(".settings-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${t.dataset.settingsTab}`));
}));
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
