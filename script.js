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
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// FIREBASE INIT
// ==========================================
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
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

lucide.createIcons();

// ==========================================
// GLOBAL STATE
// ==========================================
let currentUser = null;
let pendingAction = null;
let editingCollectionId = null;
let pickerTargetItem = null;
let pendingAvatarDataUrl = null;
let activePngPreview = null;

let liveMods = [];
let liveUploads = [];
let livePolls = [];

// ==========================================
// REAL-TIME FIRESTORE LISTENERS
// ==========================================
onSnapshot(query(collection(db, "mods"), orderBy("createdAt", "desc")), (snap) => {
  liveMods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderMods();
  lucide.createIcons();
});

onSnapshot(query(collection(db, "uploads"), orderBy("createdAt", "desc")), (snap) => {
  liveUploads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderPngs();
  renderCommunityPosts();
  renderProfilePage();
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

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
});

function showBoxMsg(el, text, type) {
  el.textContent = text;
  el.className = `status-msg ${type}`;
  el.classList.remove("hidden");
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ==========================================
// BRAND REFRESH & SIDEBAR
// ==========================================
document.getElementById("hangoutRefresh").addEventListener("click", () => window.location.reload());

const menuToggleBtn = document.getElementById("menuToggleBtn");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");

function closeSidebar() { document.body.classList.remove("sidebar-open"); }
function toggleSidebar() { document.body.classList.toggle("sidebar-open"); }

menuToggleBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleSidebar(); });
sidebarBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("click", (e) => {
  if (document.body.classList.contains("sidebar-open") && !sidebar.contains(e.target) && !menuToggleBtn.contains(e.target)) {
    closeSidebar();
  }
});

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
    e.preventDefault();
    toggleSidebar();
  } else if (e.key === "Escape") {
    closeSidebar();
    document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
  }
});

// ==========================================
// NAVIGATION & DROPDOWNS
// ==========================================
const navItems = document.querySelectorAll(".nav-item");
const pageSections = document.querySelectorAll(".page-section");

function switchSection(sectionId) {
  navItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.section === sectionId));
  pageSections.forEach((sec) => sec.classList.toggle("active", sec.id === `section-${sectionId}`));
  if (window.innerWidth <= 860) closeSidebar();
}

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const sec = btn.dataset.section;
    if (sec === "collections") renderCollectionsPage();
    switchSection(sec);
  });
});

const dropdowns = document.querySelectorAll(".dropdown");

document.getElementById("uploadMenuBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  document.getElementById("profileDropdown").classList.remove("open");
  document.getElementById("uploadDropdown").classList.toggle("open");
});

document.getElementById("profileMenuBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  document.getElementById("uploadDropdown").classList.remove("open");
  document.getElementById("profileDropdown").classList.toggle("open");
});

document.addEventListener("click", () => dropdowns.forEach((d) => d.classList.remove("open")));

// ==========================================
// AUTH MODAL + FORGOT PASSWORD
// ==========================================
const authModal = document.getElementById("authModal");
const authMainView = document.getElementById("authMainView");
const forgotView = document.getElementById("forgotView");
const authHeading = document.getElementById("authHeading");
const authSubtext = document.getElementById("authSubtext");
const modeTabs = document.querySelectorAll(".mode-tab");
const usernameGroup = document.getElementById("usernameGroup");
const signupUsername = document.getElementById("signupUsername");
const identifierInput = document.getElementById("identifierInput");
const passwordInput = document.getElementById("passwordInput");
const submitBtn = document.getElementById("submitBtn");
const submitBtnText = document.getElementById("submitBtnText");
const switchHint = document.getElementById("switchHint");
const statusMsg = document.getElementById("statusMsg");
const comingSoonBox = document.getElementById("comingSoonBox");
const comingSoonText = document.getElementById("comingSoonText");

const profileMenuBtn = document.getElementById("profileMenuBtn");
const profileMenuLabel = document.getElementById("profileMenuLabel");
const openSignInBtn = document.getElementById("openSignInBtn");
const logoutBtn = document.getElementById("logoutBtn");

let authMode = "signin";

function openAuthModal(reasonText = "", afterLoginCallback = null) {
  pendingAction = afterLoginCallback;
  authMainView.classList.remove("hidden");
  forgotView.classList.add("hidden");
  comingSoonBox.classList.add("hidden");
  statusMsg.classList.add("hidden");
  setAuthMode("signin");
  if (reasonText) authSubtext.textContent = reasonText;
  authModal.classList.add("open");
}

function closeAuthModal() {
  authModal.classList.remove("open");
  pendingAction = null;
}

document.getElementById("closeAuthModal").addEventListener("click", closeAuthModal);
authModal.addEventListener("click", (e) => { if (e.target === authModal) closeAuthModal(); });

document.querySelectorAll(".social-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    comingSoonText.textContent = `${btn.dataset.provider} Sign-In is coming soon! Use email & password below.`;
    comingSoonBox.classList.remove("hidden");
  });
});

document.getElementById("togglePassBtn").addEventListener("click", () => {
  passwordInput.type = passwordInput.type === "password" ? "text" : "password";
});

function setAuthMode(mode) {
  authMode = mode;
  statusMsg.classList.add("hidden");
  modeTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));

  if (mode === "signup") {
    authHeading.innerHTML = 'Sign Up For Minecraft <span>Hangout</span>';
    authSubtext.textContent = "Create your free account to save items & collections.";
    usernameGroup.classList.remove("hidden");
    signupUsername.required = true;
    identifierInput.type = "email";
    identifierInput.placeholder = "Email address";
    passwordInput.autocomplete = "new-password";
    submitBtnText.textContent = "Create Account";
    switchHint.innerHTML = 'Already have an account? <button type="button" id="quickSwitchBtn">Sign In</button>';
  } else {
    authHeading.innerHTML = 'Sign In To Minecraft <span>Hangout</span>';
    authSubtext.textContent = "Welcome back! Sign in to access your saved items.";
    usernameGroup.classList.add("hidden");
    signupUsername.required = false;
    identifierInput.type = "text";
    identifierInput.placeholder = "Username or email";
    passwordInput.autocomplete = "current-password";
    submitBtnText.textContent = "Sign In";
    switchHint.innerHTML = 'Don\'t have an account? <button type="button" id="quickSwitchBtn">Sign Up</button>';
  }

  document.getElementById("quickSwitchBtn").addEventListener("click", () => {
    setAuthMode(authMode === "signin" ? "signup" : "signin");
  });
}

modeTabs.forEach((tab) => tab.addEventListener("click", () => setAuthMode(tab.dataset.mode)));
document.getElementById("quickSwitchBtn").addEventListener("click", () => setAuthMode("signup"));

async function resolveEmail(identifier) {
  const clean = identifier.trim();
  if (clean.includes("@")) return clean.toLowerCase();
  const q = query(collection(db, "users"), where("usernameLower", "==", clean.toLowerCase()));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data().email;
}

const forgotRequestForm = document.getElementById("forgotRequestForm");
const forgotStatusMsg = document.getElementById("forgotStatusMsg");

document.getElementById("openForgotBtn").addEventListener("click", () => {
  authMainView.classList.add("hidden");
  forgotView.classList.remove("hidden");
  forgotStatusMsg.classList.add("hidden");
  forgotRequestForm.reset();
});

document.getElementById("backToSignInBtn").addEventListener("click", () => {
  forgotView.classList.add("hidden");
  authMainView.classList.remove("hidden");
});

forgotRequestForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  forgotStatusMsg.classList.add("hidden");
  const identifier = document.getElementById("forgotIdentifier").value.trim();

  try {
    const email = await resolveEmail(identifier);
    if (!email) return showBoxMsg(forgotStatusMsg, "Account not found.", "error");
    const q = query(collection(db, "users"), where("email", "==", email));
    const snap = await getDocs(q);
    if (snap.empty) return showBoxMsg(forgotStatusMsg, "Account not found.", "error");
    await sendPasswordResetEmail(auth, email);
    showBoxMsg(forgotStatusMsg, `Password reset link sent to ${email}. Check your inbox/spam!`, "success");
  } catch (err) {
    showBoxMsg(forgotStatusMsg, err.message || "Could not send reset email.", "error");
  }
});

document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  statusMsg.classList.add("hidden");
  submitBtn.disabled = true;

  try {
    if (authMode === "signup") {
      const username = signupUsername.value.trim();
      const email = identifierInput.value.trim().toLowerCase();
      const password = passwordInput.value;

      if (password.length < 6) return showBoxMsg(statusMsg, "Password must be at least 6 characters.", "error");

      const q = query(collection(db, "users"), where("usernameLower", "==", username.toLowerCase()));
      const existing = await getDocs(q);
      if (!existing.empty) return showBoxMsg(statusMsg, "Username is already taken.", "error");

      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const userData = {
        id: cred.user.uid,
        displayName: username,
        username,
        usernameLower: username.toLowerCase(),
        email,
        provider: "email",
        bio: "",
        avatar: "",
        collections: [{ id: makeId(), name: "Favorites", items: [] }],
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "users", cred.user.uid), userData);
      currentUser = userData;
      e.target.reset();

      const actionToRun = pendingAction;
      closeAuthModal();
      refreshAllUI();
      showToast(`Account created! Welcome, ${username}.`);
      if (typeof actionToRun === "function") actionToRun();
    } else {
      const identifier = identifierInput.value.trim();
      const password = passwordInput.value;
      const email = await resolveEmail(identifier);
      if (!email) return showBoxMsg(statusMsg, "Account not found.", "error");

      await signInWithEmailAndPassword(auth, email, password);
      e.target.reset();

      const actionToRun = pendingAction;
      closeAuthModal();
      showToast("Signed in successfully!");
      if (typeof actionToRun === "function") setTimeout(() => actionToRun(), 300);
    }
  } catch (err) {
    const msg =
      err.code === "auth/email-already-in-use"
        ? "This email is already registered."
        : err.code === "auth/invalid-credential" || err.code === "auth/wrong-password"
        ? "Invalid email/username or password."
        : err.message;
    showBoxMsg(statusMsg, msg, "error");
  } finally {
    submitBtn.disabled = false;
  }
});

// ==========================================
// FIREBASE SESSION LISTENER
// ==========================================
onAuthStateChanged(auth, async (fbUser) => {
  if (fbUser) {
    const snap = await getDoc(doc(db, "users", fbUser.uid));
    if (snap.exists()) {
      currentUser = snap.data();
    } else {
      const fallbackName = fbUser.email.split("@")[0];
      currentUser = {
        id: fbUser.uid,
        displayName: fallbackName,
        username: fallbackName,
        usernameLower: fallbackName.toLowerCase(),
        email: fbUser.email,
        provider: "email",
        bio: "",
        avatar: "",
        collections: [{ id: makeId(), name: "Favorites", items: [] }]
      };
      await setDoc(doc(db, "users", fbUser.uid), currentUser);
    }
  } else {
    currentUser = null;
  }
  refreshAllUI();
});

function updateAuthUI() {
  const signedIn = Boolean(currentUser);
  openSignInBtn.classList.toggle("hidden", signedIn);
  logoutBtn.classList.toggle("hidden", !signedIn);

  if (signedIn) {
    const shownName = currentUser.displayName || currentUser.username;
    profileMenuBtn.classList.add("signed-in");
    profileMenuBtn.innerHTML = currentUser.avatar
      ? `<img src="${currentUser.avatar}" alt="${shownName}" />`
      : shownName.charAt(0).toUpperCase();
    profileMenuLabel.textContent = `Profile (${shownName})`;
  } else {
    profileMenuBtn.classList.remove("signed-in");
    profileMenuBtn.innerHTML = `<i data-lucide="user"></i>`;
    profileMenuLabel.textContent = "Profile";
  }

  const emailDisplay = document.getElementById("settingsEmailDisplay");
  const providerText = document.getElementById("providerText");
  const settingsSignInBtn = document.getElementById("settingsSignInBtn");

  if (signedIn) {
    emailDisplay.textContent = currentUser.email;
    const provider = currentUser.provider || "email";
    providerText.textContent = provider === "google" ? "Google Connected" : provider === "microsoft" ? "Microsoft Connected" : "Email Account";
    settingsSignInBtn.classList.add("hidden");
  } else {
    emailDisplay.textContent = "Not signed in";
    providerText.textContent = "Guest";
    settingsSignInBtn.classList.remove("hidden");
  }
  lucide.createIcons();
}

function refreshAllUI() {
  updateAuthUI();
  renderMods();
  renderPngs();
  renderPolls();
  renderCommunityPosts();
  renderProfilePage();
  renderCollectionsPage();
  lucide.createIcons();
}

document.getElementById("settingsSignInBtn").addEventListener("click", () => openAuthModal());
openSignInBtn.addEventListener("click", () => openAuthModal());

document.getElementById("openProfileBtn").addEventListener("click", () => {
  if (!currentUser) {
    openAuthModal("Sign in to view your profile.", () => {
      renderProfilePage();
      switchSection("profile");
    });
    return;
  }
  renderProfilePage();
  switchSection("profile");
});

logoutBtn.addEventListener("click", () => openModal("logoutModal"));

document.getElementById("confirmLogoutBtn").addEventListener("click", async () => {
  closeModal("logoutModal");
  await signOut(auth);
  currentUser = null;
  refreshAllUI();
  if (document.getElementById("section-profile").classList.contains("active")) switchSection("home");
  showToast("Logged out successfully.");
});

// ==========================================
// POLLS (TEXT & IMAGE POLLS, MULTI-OPTION VOTE)
// ==========================================
async function togglePollVote(poll, optionKey) {
  if (!currentUser) {
    openAuthModal("Sign in to vote on polls.", () => togglePollVote(poll, optionKey));
    return;
  }

  const uid = currentUser.id;
  const field = optionKey === 1 ? "option1Votes" : "option2Votes";
  const currentVotes = Array.isArray(poll[field]) ? [...poll[field]] : [];
  const idx = currentVotes.indexOf(uid);

  if (idx > -1) currentVotes.splice(idx, 1);
  else currentVotes.push(uid);

  try {
    await updateDoc(doc(db, "polls", poll.id), { [field]: currentVotes });
  } catch {
    showToast("Could not record vote. Check Firestore rules.");
  }
}

function renderPolls() {
  const grid = document.getElementById("pollsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (livePolls.length === 0) {
    grid.innerHTML = `<div class="empty-card">No polls available yet.</div>`;
    return;
  }

  livePolls.forEach((poll) => {
    const v1 = Array.isArray(poll.option1Votes) ? poll.option1Votes : [];
    const v2 = Array.isArray(poll.option2Votes) ? poll.option2Votes : [];
    const totalVotes = v1.length + v2.length;
    const uniqueVoters = new Set([...v1, ...v2]).size;

    const pct1 = totalVotes > 0 ? Math.round((v1.length / totalVotes) * 100) : 0;
    const pct2 = totalVotes > 0 ? Math.round((v2.length / totalVotes) * 100) : 0;

    const voted1 = currentUser && v1.includes(currentUser.id);
    const voted2 = currentUser && v2.includes(currentUser.id);

    const card = document.createElement("div");
    card.className = "poll-card";
    card.innerHTML = `
      <div class="poll-question">${poll.question}</div>
      <div class="poll-options">
        <button type="button" class="poll-option-btn ${voted1 ? "voted" : ""}" data-opt="1">
          <div class="poll-progress-fill" style="width:${pct1}%"></div>
          <div class="poll-option-inner">
            <div class="poll-option-left">
              ${poll.option1Img ? `<img src="${poll.option1Img}" class="poll-opt-img" alt="" />` : ""}
              <span class="poll-opt-label">${poll.option1Text}</span>
            </div>
            <span class="poll-opt-pct">${pct1}%</span>
          </div>
        </button>

        <button type="button" class="poll-option-btn ${voted2 ? "voted" : ""}" data-opt="2">
          <div class="poll-progress-fill" style="width:${pct2}%"></div>
          <div class="poll-option-inner">
            <div class="poll-option-left">
              ${poll.option2Img ? `<img src="${poll.option2Img}" class="poll-opt-img" alt="" />` : ""}
              <span class="poll-opt-label">${poll.option2Text}</span>
            </div>
            <span class="poll-opt-pct">${pct2}%</span>
          </div>
        </button>
      </div>
      <div class="poll-footer">
        <span>${uniqueVoters} ${uniqueVoters === 1 ? "person" : "people"} voted (${totalVotes} total votes)</span>
        <span>${poll.pollType === "image" ? "Image Poll" : "Text Poll"}</span>
      </div>
    `;

    card.querySelector('[data-opt="1"]').addEventListener("click", () => togglePollVote(poll, 1));
    card.querySelector('[data-opt="2"]').addEventListener("click", () => togglePollVote(poll, 2));
    grid.appendChild(card);
  });
}

// ==========================================
// COMMUNITY POSTS + LIVE SEARCH WITH X CLEAR
// ==========================================
const communitySearchInput = document.getElementById("communitySearchInput");
const communitySearchClear = document.getElementById("communitySearchClear");

communitySearchInput.addEventListener("input", () => {
  communitySearchClear.classList.toggle("hidden", communitySearchInput.value.length === 0);
  renderCommunityPosts();
  lucide.createIcons();
});

communitySearchClear.addEventListener("click", () => {
  communitySearchInput.value = "";
  communitySearchClear.classList.add("hidden");
  communitySearchInput.focus();
  renderCommunityPosts();
  lucide.createIcons();
});

function renderCommunityPosts() {
  const grid = document.getElementById("communityGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const term = communitySearchInput.value.trim().toLowerCase();
  const posts = liveUploads.filter((u) => {
    if (u.type !== "Community") return false;
    if (!term) return true;
    return (u.title || "").toLowerCase().includes(term) || (u.author || "").toLowerCase().includes(term);
  });

  if (posts.length === 0) {
    grid.innerHTML = `<div class="empty-card">${term ? "No matching community posts found." : "No community posts yet. Use the Upload button at the top right to share a screenshot or photo!"}</div>`;
    return;
  }

  posts.forEach((post) => grid.appendChild(buildItemCard(post)));
}

// ==========================================
// PNG PREVIEW & DIRECT DOWNLOAD MODAL
// ==========================================
function openPngPreview(item) {
  activePngPreview = item;
  document.getElementById("pngPreviewTitle").textContent = item.title || "Minecraft PNG";
  document.getElementById("pngPreviewImg").src = item.thumb || "";
  document.getElementById("pngPreviewAuthor").textContent = `Uploaded by ${item.author || "Community"}`;
  openModal("pngPreviewModal");
}

document.getElementById("pngDownloadBtn").addEventListener("click", async () => {
  if (!activePngPreview || !activePngPreview.thumb) {
    return showToast("No image file available to download.");
  }
  const safeName = (activePngPreview.title || "minecraft-png").replace(/[^a-z0-9]/gi, "_").toLowerCase();

  try {
    if (activePngPreview.thumb.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = activePngPreview.thumb;
      a.download = `${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      const res = await fetch(activePngPreview.thumb);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
    showToast("Download started!");
  } catch {
    window.open(activePngPreview.thumb, "_blank");
  }
});

// ==========================================
// CATALOG CARDS (TOP-RIGHT SAVE + CLICKABLE PNG)
// ==========================================
function buildItemCard(item) {
  const saved = isItemInAnyCollection(item.id);
  const card = document.createElement("div");
  const isPng = item.type === "PNG";
  const isCommunity = item.type === "Community";
  card.className = `item-card ${isPng ? "clickable" : ""}`;

  const iconName = item.type === "Mod" ? "blocks" : isCommunity ? "camera" : "image";
  const thumbHTML = item.thumb
    ? `<img src="${item.thumb}" alt="${item.title}" />`
    : `<div class="thumb-placeholder"><i data-lucide="${iconName}"></i></div>`;

  card.innerHTML = `
    <button type="button" class="card-save-top ${saved ? "saved" : ""}" title="${saved ? "Saved" : "Save to Collection"}">
      <i data-lucide="${saved ? "bookmark-check" : "bookmark"}"></i>
    </button>
    <div class="item-thumb ${isCommunity ? "community-thumb" : ""}">${thumbHTML}</div>
    <div class="item-body">
      <div class="item-top">
        <div class="item-title">${item.title}</div>
        <span class="item-badge">${isCommunity ? "Post" : item.type}</span>
      </div>
      ${item.subtitle ? `<div class="item-sub">${item.subtitle}</div>` : isCommunity ? `<div class="item-sub">by ${item.author || "User"}</div>` : ""}
      ${item.url ? `<div class="item-actions"><a href="${item.url}" class="btn-link-sm" target="_blank" rel="noopener">Download</a></div>` : ""}
    </div>
  `;

  card.querySelector(".card-save-top").addEventListener("click", (e) => {
    e.stopPropagation();
    openSavePicker(item);
  });

  if (isPng) {
    card.addEventListener("click", () => openPngPreview(item));
  }

  return card;
}

function renderMods() {
  const grid = document.getElementById("modsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  if (liveMods.length === 0) return (grid.innerHTML = `<div class="empty-card">No mods published yet.</div>`);
  liveMods.forEach((m) => grid.appendChild(buildItemCard(m)));
}

function renderPngs() {
  const grid = document.getElementById("pngGrid");
  if (!grid) return;
  grid.innerHTML = "";
  const onlyPngs = liveUploads.filter((m) => m.type === "PNG");
  if (onlyPngs.length === 0) return (grid.innerHTML = `<div class="empty-card">No Minecraft PNGs uploaded yet.</div>`);
  onlyPngs.forEach((p) => grid.appendChild(buildItemCard(p)));
}

// ==========================================
// PROFILE PAGE (ONLY COMMUNITY POSTS + COLLECTIONS)
// ==========================================
function renderProfilePage() {
  const avatarLg = document.getElementById("profileAvatarLg");
  const displayNameEl = document.getElementById("profileDisplayName");
  const usernameTagEl = document.getElementById("profileUsernameTag");
  const bioEl = document.getElementById("profileBio");
  const postCountEl = document.getElementById("profilePostCount");
  const colCountEl = document.getElementById("profileColCount");
  const commGrid = document.getElementById("profileCommunityGrid");
  const colsWrap = document.getElementById("profileCollectionsWrap");

  if (!currentUser) {
    avatarLg.innerHTML = `<i data-lucide="user"></i>`;
    displayNameEl.textContent = "Guest";
    usernameTagEl.textContent = "@guest";
    bioEl.textContent = "Sign in to customize your profile.";
    postCountEl.textContent = "0 Community Posts";
    colCountEl.textContent = "0 Collections";
    commGrid.innerHTML = `<div class="empty-card">Sign in to see your community posts.</div>`;
    colsWrap.innerHTML = `<div class="empty-card">Sign in to see your collections.</div>`;
    return;
  }

  const shownName = currentUser.displayName || currentUser.username;
  avatarLg.innerHTML = currentUser.avatar ? `<img src="${currentUser.avatar}" alt="${shownName}" />` : shownName.charAt(0).toUpperCase();
  displayNameEl.textContent = shownName;
  usernameTagEl.textContent = `@${currentUser.username}`;
  bioEl.textContent = currentUser.bio || "No bio added yet.";

  const myCommunityPosts = liveUploads.filter((item) => item.type === "Community" && item.authorId === currentUser.id);
  const cols = currentUser.collections || [];

  postCountEl.textContent = `${myCommunityPosts.length} Community ${myCommunityPosts.length === 1 ? "Post" : "Posts"}`;
  colCountEl.textContent = `${cols.length} ${cols.length === 1 ? "Collection" : "Collections"}`;

  // 1. Community Posts
  commGrid.innerHTML = "";
  if (myCommunityPosts.length === 0) {
    commGrid.innerHTML = `<div class="empty-card">You haven't shared any community posts yet.</div>`;
  } else {
    myCommunityPosts.forEach((post) => commGrid.appendChild(buildItemCard(post)));
  }

  // 2. Collections
  renderCollectionsInto(colsWrap);
}

document.getElementById("openEditProfileBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to edit your profile.");
  pendingAvatarDataUrl = currentUser.avatar || "";
  document.getElementById("editNameInput").value = currentUser.displayName || currentUser.username;
  document.getElementById("editUsernameInput").value = currentUser.username;
  document.getElementById("editBioInput").value = currentUser.bio || "";
  document.getElementById("editAvatarInput").value = "";
  openModal("editProfileModal");
});

document.getElementById("editAvatarInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => { pendingAvatarDataUrl = ev.target.result; };
  reader.readAsDataURL(file);
});

document.getElementById("editProfileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const displayName = document.getElementById("editNameInput").value.trim();
  const username = document.getElementById("editUsernameInput").value.trim();
  const bio = document.getElementById("editBioInput").value.trim();

  try {
    await updateDoc(doc(db, "users", currentUser.id), {
      displayName, username, usernameLower: username.toLowerCase(), bio, avatar: pendingAvatarDataUrl || ""
    });
    currentUser = { ...currentUser, displayName, username, usernameLower: username.toLowerCase(), bio, avatar: pendingAvatarDataUrl || "" };
    closeModal("editProfileModal");
    refreshAllUI();
    showToast("Profile updated!");
  } catch {
    showToast("Could not update profile (image might be too large).");
  }
});

// ==========================================
// COLLECTIONS & SAVE PICKER
// ==========================================
async function saveCollectionsToFirestore() {
  if (!currentUser) return;
  await updateDoc(doc(db, "users", currentUser.id), { collections: currentUser.collections });
}

function isItemInAnyCollection(itemId) {
  if (!currentUser || !currentUser.collections) return false;
  return currentUser.collections.some((c) => (c.items || []).some((i) => i.id === itemId));
}

function openSavePicker(item) {
  if (!currentUser) {
    openAuthModal(`Sign in to save "${item.title}" to a collection.`, () => openSavePicker(item));
    return;
  }
  pickerTargetItem = item;
  document.getElementById("savePickerItemTitle").textContent = `Save "${item.title}" to a collection:`;
  renderSavePickerList();
  openModal("savePickerModal");
}

function renderSavePickerList() {
  const list = document.getElementById("savePickerList");
  list.innerHTML = "";
  const cols = currentUser.collections || [];

  if (cols.length === 0) {
    list.innerHTML = `<div class="empty-card" style="padding:18px;">No collections yet. Create one below!</div>`;
    return;
  }

  cols.forEach((col) => {
    const alreadyIn = (col.items || []).some((i) => i.id === pickerTargetItem.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `picker-item ${alreadyIn ? "in-col" : ""}`;
    btn.innerHTML = `<span>${col.name} (${(col.items || []).length})</span><span>${alreadyIn ? "✓ Saved" : "+ Add"}</span>`;
    btn.addEventListener("click", async () => {
      col.items = col.items || [];
      const idx = col.items.findIndex((i) => i.id === pickerTargetItem.id);
      let added = false;
      if (idx > -1) col.items.splice(idx, 1);
      else { col.items.unshift(pickerTargetItem); added = true; }
      await saveCollectionsToFirestore();
      renderSavePickerList();
      refreshAllUI();
      showToast(added ? `Added to "${col.name}"` : `Removed from "${col.name}"`);
    });
    list.appendChild(btn);
  });
}

document.getElementById("quickCreateColForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("quickColName");
  const name = input.value.trim();
  if (!name || !currentUser) return;

  currentUser.collections = currentUser.collections || [];
  currentUser.collections.unshift({ id: makeId(), name, items: [] });
  await saveCollectionsToFirestore();
  input.value = "";
  renderSavePickerList();
  refreshAllUI();
});

document.getElementById("openCreateColBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to create collections.");
  editingCollectionId = null;
  document.getElementById("collectionModalTitle").textContent = "Create Collection";
  document.getElementById("collectionModalName").value = "";
  openModal("collectionModal");
});

document.getElementById("collectionModalForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("collectionModalName").value.trim();
  if (!name || !currentUser) return;

  currentUser.collections = currentUser.collections || [];
  if (editingCollectionId) {
    const col = currentUser.collections.find((c) => c.id === editingCollectionId);
    if (col) col.name = name;
  } else {
    currentUser.collections.unshift({ id: makeId(), name, items: [] });
  }

  await saveCollectionsToFirestore();
  closeModal("collectionModal");
  refreshAllUI();
  showToast(editingCollectionId ? "Collection renamed!" : `Collection "${name}" created!`);
});

function renderCollectionsInto(container) {
  container.innerHTML = "";
  if (!currentUser) return (container.innerHTML = `<div class="empty-card">Sign in to create and manage your collections.</div>`);

  const cols = currentUser.collections || [];
  if (cols.length === 0) return (container.innerHTML = `<div class="empty-card">No collections yet.</div>`);

  cols.forEach((col) => {
    const block = document.createElement("div");
    block.className = "collection-block";

    const header = document.createElement("div");
    header.className = "collection-block-header";
    header.innerHTML = `
      <div class="collection-title-wrap"><i data-lucide="folder"></i><h3>${col.name}</h3></div>
      <div class="collection-actions">
        <button type="button" class="btn-icon-sm rename-btn"><i data-lucide="pencil"></i> Rename</button>
        <button type="button" class="btn-icon-sm danger delete-btn"><i data-lucide="trash-2"></i> Delete</button>
      </div>
    `;

    header.querySelector(".rename-btn").addEventListener("click", () => {
      editingCollectionId = col.id;
      document.getElementById("collectionModalTitle").textContent = "Rename Collection";
      document.getElementById("collectionModalName").value = col.name;
      openModal("collectionModal");
    });

    header.querySelector(".delete-btn").addEventListener("click", async () => {
      currentUser.collections = currentUser.collections.filter((c) => c.id !== col.id);
      await saveCollectionsToFirestore();
      refreshAllUI();
      showToast("Collection deleted.");
    });

    const grid = document.createElement("div");
    grid.className = "cards-grid";
    if (!col.items || col.items.length === 0) {
      grid.innerHTML = `<div class="empty-card">No items in this collection yet.</div>`;
    } else {
      col.items.forEach((item) => grid.appendChild(buildItemCard(item)));
    }

    block.appendChild(header);
    block.appendChild(grid);
    container.appendChild(block);
  });
}

function renderCollectionsPage() {
  renderCollectionsInto(document.getElementById("collectionsContainer"));
}

// ==========================================
// UPLOAD MODAL (PNG & COMMUNITY POST — IMAGES ONLY)
// ==========================================
const uploadForm = document.getElementById("uploadForm");
const uploadTitleInput = document.getElementById("uploadTitle");
const uploadFileInput = document.getElementById("uploadFile");
const uploadPreviewImg = document.getElementById("uploadPreviewImg");
const previewPlaceholder = document.getElementById("previewPlaceholder");

let currentUploadType = "PNG";
let currentFileDataUrl = "";

function openUploadModal(type) {
  if (!currentUser) {
    openAuthModal(`Sign in to upload ${type === "Community" ? "a Community Post" : "PNGs"}.`, () => openUploadModal(type));
    return;
  }
  currentUploadType = type;
  document.getElementById("uploadModalTitle").textContent = type === "Community" ? "Upload Community Post" : "Upload PNG";
  uploadForm.reset();
  currentFileDataUrl = "";
  uploadPreviewImg.style.display = "none";
  uploadPreviewImg.src = "";
  previewPlaceholder.style.display = "block";
  previewPlaceholder.textContent = "Image preview will appear here";
  openModal("uploadModal");
}

document.querySelectorAll("[data-upload-type]").forEach((btn) => {
  btn.addEventListener("click", () => openUploadModal(btn.dataset.uploadType));
});

uploadFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    uploadFileInput.value = "";
    return showToast("Only photos, screenshots, and images are allowed (no videos).");
  }
  if (file.size > 700 * 1024) {
    uploadFileInput.value = "";
    return showToast("Image too large! Please keep under 700KB.");
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    currentFileDataUrl = ev.target.result;
    uploadPreviewImg.src = currentFileDataUrl;
    uploadPreviewImg.style.display = "block";
    previewPlaceholder.style.display = "none";
  };
  reader.readAsDataURL(file);
});

uploadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !currentFileDataUrl) return showToast("Please select an image.");
  const title = uploadTitleInput.value.trim();

  try {
    await addDoc(collection(db, "uploads"), {
      type: currentUploadType,
      title,
      thumb: currentFileDataUrl,
      authorId: currentUser.id,
      author: currentUser.displayName || currentUser.username,
      createdAt: new Date().toISOString()
    });
    closeModal("uploadModal");
    switchSection(currentUploadType === "Community" ? "community" : "pngs");
    showToast(`${currentUploadType === "Community" ? "Community Post" : "PNG"} "${title}" uploaded!`);
  } catch {
    showToast("Upload failed (keep image under 700KB).");
  }
});

// ==========================================
// SETTINGS: TABS, APPEARANCE, LANGUAGE, MANAGE ACCOUNT
// ==========================================
document.querySelectorAll(".settings-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.settingsTab;
    document.querySelectorAll(".settings-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".settings-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${target}`));
  });
});

document.getElementById("openChangeEmailBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to change your email.");
  document.getElementById("emailForm").reset();
  openModal("changeEmailModal");
});

document.getElementById("openChangePassBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to change your password.");
  document.getElementById("passwordForm").reset();
  openModal("changePassModal");
});

document.getElementById("emailForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const newEmail = document.getElementById("newEmail").value.trim().toLowerCase();
  try {
    await updateEmail(auth.currentUser, newEmail);
    await updateDoc(doc(db, "users", currentUser.id), { email: newEmail });
    currentUser.email = newEmail;
    closeModal("changeEmailModal");
    refreshAllUI();
    showToast("Email updated!");
  } catch (err) {
    showToast(err.code === "auth/requires-recent-login" ? "Please sign out and sign in again to change email." : err.message);
  }
});

document.getElementById("passwordForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  if (newPassword !== confirmPassword) return showToast("New passwords do not match!");
  try {
    await updatePassword(auth.currentUser, newPassword);
    closeModal("changePassModal");
    showToast("Password updated!");
  } catch (err) {
    showToast(err.code === "auth/requires-recent-login" ? "Please sign out and sign in again to change password." : err.message);
  }
});

document.getElementById("openDeleteModalBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to manage your account.");
  openModal("deleteModal");
});

document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
  try {
    await deleteDoc(doc(db, "users", currentUser.id));
    await deleteUser(auth.currentUser);
    closeModal("deleteModal");
    currentUser = null;
    refreshAllUI();
    switchSection("home");
    showToast("Your account has been permanently deleted.");
  } catch (err) {
    closeModal("deleteModal");
    showToast(err.code === "auth/requires-recent-login" ? "Please sign out and sign in again before deleting account." : err.message);
  }
});

// Appearance
const htmlEl = document.documentElement;
const themeCards = document.querySelectorAll(".theme-card");
const themeOptionsBox = document.getElementById("themeOptions");
const systemThemeToggle = document.getElementById("systemThemeToggle");
const systemPref = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  themeCards.forEach((card) => card.classList.toggle("active", card.dataset.themeChoice === theme));
}

function syncSystemTheme() {
  if (systemThemeToggle.checked) applyTheme(systemPref.matches ? "dark" : "light");
}

themeCards.forEach((card) => {
  card.addEventListener("click", () => {
    if (systemThemeToggle.checked) return;
    const chosen = card.dataset.themeChoice;
    applyTheme(chosen);
    localStorage.setItem("mh_theme", chosen);
    showToast(`Switched to ${chosen === "dark" ? "Dark" : "Light"} Mode`);
  });
});

systemThemeToggle.addEventListener("change", () => {
  const useSystem = systemThemeToggle.checked;
  localStorage.setItem("mh_use_system_theme", String(useSystem));
  themeOptionsBox.classList.toggle("disabled", useSystem);
  if (useSystem) { syncSystemTheme(); showToast("Using system theme"); }
  else applyTheme(localStorage.getItem("mh_theme") || "dark");
});

systemPref.addEventListener("change", syncSystemTheme);

(function initTheme() {
  const useSystem = localStorage.getItem("mh_use_system_theme") === "true";
  systemThemeToggle.checked = useSystem;
  themeOptionsBox.classList.toggle("disabled", useSystem);
  if (useSystem) syncSystemTheme();
  else applyTheme(localStorage.getItem("mh_theme") || "dark");
})();

document.querySelectorAll(".lang-option").forEach((option) => {
  option.querySelector("input").addEventListener("change", () => {
    document.querySelectorAll(".lang-option").forEach((opt) => opt.classList.remove("active"));
    option.classList.add("active");
    showToast(`Language set to ${option.querySelector("strong").textContent}`);
  });
});
