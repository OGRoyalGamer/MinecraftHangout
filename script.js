lucide.createIcons();

// ==========================================
// GLOBAL STATE
// ==========================================
let authToken = localStorage.getItem("mh_token") || null;
let currentUser = null;
let pendingAction = null;
let currentMediaFilter = "all";
let editingCollectionId = null;
let pickerTargetItem = null;
let forgotTargetIdentifier = "";
let pendingAvatarDataUrl = null;

const sampleProducts = [
  { id: "prod-1", type: "Product", title: "Minecraft Torch Night Light", subtitle: "Official LED Wall Lamp", url: "#" },
  { id: "prod-2", type: "Product", title: "Creeper Gaming Mousepad XL", subtitle: "Waterproof Desk Mat", url: "#" },
  { id: "prod-3", type: "Product", title: "Diamond Sword Plush Toy", subtitle: "Collectible Gear", url: "#" },
];

let mediaItems = [
  { id: "png-1", type: "PNG", title: "Diamond Sword Transparent PNG", thumb: "" },
  { id: "wall-1", type: "Wallpaper", title: "Nether Portal 4K Wallpaper", thumb: "" },
  { id: "png-2", type: "PNG", title: "Creeper Face Icon PNG", thumb: "" },
];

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

async function apiFetch(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
});

// ==========================================
// BRAND REFRESH & SIDEBAR
// ==========================================
document.getElementById("hangoutRefresh").addEventListener("click", () => window.location.reload());

const menuToggleBtn = document.getElementById("menuToggleBtn");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");

function closeSidebar() {
  document.body.classList.remove("sidebar-open");
}

function toggleSidebar() {
  document.body.classList.toggle("sidebar-open");
}

menuToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleSidebar();
});

sidebarBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("click", (e) => {
  if (
    document.body.classList.contains("sidebar-open") &&
    !sidebar.contains(e.target) &&
    !menuToggleBtn.contains(e.target)
  ) {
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
authModal.addEventListener("click", (e) => {
  if (e.target === authModal) closeAuthModal();
});

document.querySelectorAll(".social-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    comingSoonText.textContent = `${btn.dataset.provider} Sign-In is coming soon! Use email & password below.`;
    comingSoonBox.classList.remove("hidden");
  });
});

document.getElementById("togglePassBtn").addEventListener("click", () => {
  passwordInput.type = passwordInput.type === "password" ? "text" : "password";
});

function showBoxMsg(el, text, type) {
  el.textContent = text;
  el.className = `status-msg ${type}`;
  el.classList.remove("hidden");
}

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

// Forgot Password View Toggle
const forgotRequestForm = document.getElementById("forgotRequestForm");
const forgotConfirmForm = document.getElementById("forgotConfirmForm");
const forgotStatusMsg = document.getElementById("forgotStatusMsg");
const resetConfirmMsg = document.getElementById("resetConfirmMsg");

document.getElementById("openForgotBtn").addEventListener("click", () => {
  authMainView.classList.add("hidden");
  forgotView.classList.remove("hidden");
  forgotRequestForm.classList.remove("hidden");
  forgotConfirmForm.classList.add("hidden");
  forgotStatusMsg.classList.add("hidden");
  resetConfirmMsg.classList.add("hidden");
  forgotRequestForm.reset();
  forgotConfirmForm.reset();
});

document.getElementById("backToSignInBtn").addEventListener("click", () => {
  forgotView.classList.add("hidden");
  authMainView.classList.remove("hidden");
});

forgotRequestForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  forgotStatusMsg.classList.add("hidden");
  forgotTargetIdentifier = document.getElementById("forgotIdentifier").value.trim();

  const { ok, data } = await apiFetch("/api/forgot-password", {
    method: "POST",
    body: JSON.stringify({ identifier: forgotTargetIdentifier }),
  });

  if (!ok) {
    showBoxMsg(forgotStatusMsg, data.message || "Account not found.", "error");
  } else {
    forgotRequestForm.classList.add("hidden");
    forgotConfirmForm.classList.remove("hidden");
    showBoxMsg(resetConfirmMsg, `Reset code: ${data.demoCode} (Enter below to reset password)`, "success");
  }
});

forgotConfirmForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = document.getElementById("resetCodeInput").value.trim();
  const newPassword = document.getElementById("resetNewPassword").value;

  const { ok, data } = await apiFetch("/api/reset-password", {
    method: "POST",
    body: JSON.stringify({ identifier: forgotTargetIdentifier, code, newPassword }),
  });

  if (!ok) {
    showBoxMsg(resetConfirmMsg, data.message || "Invalid code.", "error");
  } else {
    forgotView.classList.add("hidden");
    authMainView.classList.remove("hidden");
    showBoxMsg(statusMsg, "Password reset! You can now sign in.", "success");
  }
});

// Sign In / Sign Up Submit
document.getElementById("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  statusMsg.classList.add("hidden");

  const endpoint = authMode === "signup" ? "/api/signup" : "/api/signin";
  const payload =
    authMode === "signup"
      ? {
          username: signupUsername.value.trim(),
          email: identifierInput.value.trim(),
          password: passwordInput.value,
        }
      : {
          identifier: identifierInput.value.trim(),
          password: passwordInput.value,
        };

  submitBtn.disabled = true;
  try {
    const { ok, data } = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(payload) });

    if (!ok) {
      showBoxMsg(statusMsg, data.message || "Authentication failed.", "error");
    } else {
      authToken = data.token;
      currentUser = data.user;
      localStorage.setItem("mh_token", authToken);

      e.target.reset();
      refreshAllUI();

      const actionToRun = pendingAction;
      closeAuthModal();
      showToast(data.message);

      if (typeof actionToRun === "function") actionToRun();
    }
  } catch {
    showBoxMsg(statusMsg, "Server unreachable. Make sure server.js is running.", "error");
  } finally {
    submitBtn.disabled = false;
  }
});

// ==========================================
// AUTH UI & SESSION SYNC
// ==========================================
function updateAuthUI() {
  const signedIn = Boolean(currentUser);
  openSignInBtn.classList.toggle("hidden", signedIn);
  logoutBtn.classList.toggle("hidden", !signedIn);

  if (signedIn) {
    profileMenuBtn.classList.add("signed-in");
    profileMenuBtn.innerHTML = currentUser.avatar
      ? `<img src="${currentUser.avatar}" alt="${currentUser.username}" />`
      : currentUser.username.charAt(0).toUpperCase();
    profileMenuLabel.textContent = `Profile (${currentUser.username})`;
  } else {
    profileMenuBtn.classList.remove("signed-in");
    profileMenuBtn.innerHTML = `<i data-lucide="user"></i>`;
    profileMenuLabel.textContent = "Profile";
  }

  // Update Settings -> Manage Account info
  const emailDisplay = document.getElementById("settingsEmailDisplay");
  const providerText = document.getElementById("providerText");
  const settingsSignInBtn = document.getElementById("settingsSignInBtn");

  if (signedIn) {
    emailDisplay.textContent = currentUser.email;
    const provider = currentUser.provider || "email";
    providerText.textContent =
      provider === "google"
        ? "Google Connected"
        : provider === "microsoft"
        ? "Microsoft Connected"
        : "Email Account";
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
  renderProducts();
  renderMedia();
  renderProfilePage();
  renderCollectionsPage();
  lucide.createIcons();
}

document.getElementById("settingsSignInBtn").addEventListener("click", () => openAuthModal());
openSignInBtn.addEventListener("click", () => openAuthModal());

document.getElementById("openProfileBtn").addEventListener("click", () => {
  if (!currentUser) {
    openAuthModal("Sign in to view your profile and posts.", () => {
      renderProfilePage();
      switchSection("profile");
    });
    return;
  }
  renderProfilePage();
  switchSection("profile");
});

logoutBtn.addEventListener("click", async () => {
  if (authToken) await apiFetch("/api/logout", { method: "POST" }).catch(() => {});
  authToken = null;
  currentUser = null;
  localStorage.removeItem("mh_token");

  refreshAllUI();
  if (document.getElementById("section-profile").classList.contains("active")) {
    switchSection("home");
  }
  showToast("Logged out successfully.");
});

async function restoreSession() {
  await loadUploadsFromServer();

  if (authToken) {
    const { ok, data } = await apiFetch("/api/me");
    if (ok && data.user) {
      currentUser = data.user;
    } else {
      authToken = null;
      localStorage.removeItem("mh_token");
    }
  }
  refreshAllUI();
}

// ==========================================
// PROFILE PAGE & EDIT PROFILE
// ==========================================
function renderProfilePage() {
  const avatarLg = document.getElementById("profileAvatarLg");
  const usernameEl = document.getElementById("profileUsername");
  const bioEl = document.getElementById("profileBio");
  const postCountEl = document.getElementById("profilePostCount");
  const colCountEl = document.getElementById("profileColCount");
  const userPostsGrid = document.getElementById("userPostsGrid");

  if (!currentUser) {
    avatarLg.innerHTML = `<i data-lucide="user"></i>`;
    usernameEl.textContent = "Guest";
    bioEl.textContent = "Sign in to customize your profile.";
    postCountEl.textContent = "0 Posts";
    colCountEl.textContent = "0 Collections";
    userPostsGrid.innerHTML = `<div class="empty-card">Sign in to see your posts.</div>`;
    return;
  }

  avatarLg.innerHTML = currentUser.avatar
    ? `<img src="${currentUser.avatar}" alt="${currentUser.username}" />`
    : currentUser.username.charAt(0).toUpperCase();

  usernameEl.textContent = currentUser.username;
  bioEl.textContent = currentUser.bio || "No bio added yet.";

  const myPosts = mediaItems.filter((item) => item.authorId === currentUser.id);
  postCountEl.textContent = `${myPosts.length} ${myPosts.length === 1 ? "Post" : "Posts"}`;
  const cols = currentUser.collections || [];
  colCountEl.textContent = `${cols.length} ${cols.length === 1 ? "Collection" : "Collections"}`;

  userPostsGrid.innerHTML = "";
  if (myPosts.length === 0) {
    userPostsGrid.innerHTML = `<div class="empty-card">You haven't uploaded any posts yet. Use the Upload button in the top bar!</div>`;
  } else {
    myPosts.forEach((post) => userPostsGrid.appendChild(buildItemCard(post)));
  }
}

document.getElementById("openEditProfileBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to edit your profile.");
  pendingAvatarDataUrl = currentUser.avatar || "";
  document.getElementById("editUsernameInput").value = currentUser.username;
  document.getElementById("editBioInput").value = currentUser.bio || "";
  document.getElementById("editAvatarInput").value = "";
  openModal("editProfileModal");
});

document.getElementById("editAvatarInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    pendingAvatarDataUrl = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("editProfileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("editUsernameInput").value.trim();
  const bio = document.getElementById("editBioInput").value.trim();

  const { ok, data } = await apiFetch("/api/profile", {
    method: "PUT",
    body: JSON.stringify({ username, bio, avatar: pendingAvatarDataUrl }),
  });

  if (ok) {
    currentUser = data.user;
    closeModal("editProfileModal");
    refreshAllUI();
    showToast("Profile updated!");
  } else {
    showToast(data.message || "Could not update profile.");
  }
});

// ==========================================
// COLLECTIONS & SAVE PICKER
// ==========================================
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
    btn.innerHTML = `
      <span>${col.name} (${(col.items || []).length})</span>
      <span>${alreadyIn ? "✓ Saved" : "+ Add"}</span>
    `;
    btn.addEventListener("click", async () => {
      const { ok, data } = await apiFetch(`/api/collections/${col.id}/toggle-item`, {
        method: "POST",
        body: JSON.stringify({ item: pickerTargetItem }),
      });
      if (ok) {
        currentUser.collections = data.collections;
        renderSavePickerList();
        refreshAllUI();
        showToast(data.added ? `Added to "${col.name}"` : `Removed from "${col.name}"`);
      }
    });
    list.appendChild(btn);
  });
}

document.getElementById("quickCreateColForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("quickColName");
  const name = input.value.trim();
  if (!name) return;

  const { ok, data } = await apiFetch("/api/collections", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
  if (ok) {
    currentUser.collections = data.collections;
    input.value = "";
    renderSavePickerList();
    refreshAllUI();
  }
});

// Collections Page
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
  if (!name) return;

  const url = editingCollectionId ? `/api/collections/${editingCollectionId}` : "/api/collections";
  const method = editingCollectionId ? "PUT" : "POST";

  const { ok, data } = await apiFetch(url, { method, body: JSON.stringify({ name }) });
  if (ok) {
    currentUser.collections = data.collections;
    closeModal("collectionModal");
    refreshAllUI();
    showToast(editingCollectionId ? "Collection renamed!" : `Collection "${name}" created!`);
  } else {
    showToast(data.message || "Action failed.");
  }
});

function renderCollectionsPage() {
  const container = document.getElementById("collectionsContainer");
  container.innerHTML = "";

  if (!currentUser) {
    container.innerHTML = `<div class="empty-card">Sign in to create and manage your collections.</div>`;
    return;
  }

  const cols = currentUser.collections || [];
  if (cols.length === 0) {
    container.innerHTML = `<div class="empty-card">No collections yet. Click "Create Collection" above to start organizing!</div>`;
    return;
  }

  cols.forEach((col) => {
    const block = document.createElement("div");
    block.className = "collection-block";

    const header = document.createElement("div");
    header.className = "collection-block-header";
    header.innerHTML = `
      <div class="collection-title-wrap">
        <i data-lucide="folder"></i>
        <h3>${col.name}</h3>
      </div>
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
      const { ok, data } = await apiFetch(`/api/collections/${col.id}`, { method: "DELETE" });
      if (ok) {
        currentUser.collections = data.collections;
        refreshAllUI();
        showToast("Collection deleted.");
      }
    });

    const grid = document.createElement("div");
    grid.className = "cards-grid";

    if (!col.items || col.items.length === 0) {
      grid.innerHTML = `<div class="empty-card">No items in this collection yet. Click Save on any Product, PNG, or Wallpaper to add it here.</div>`;
    } else {
      col.items.forEach((item) => grid.appendChild(buildItemCard(item)));
    }

    block.appendChild(header);
    block.appendChild(grid);
    container.appendChild(block);
  });
}

// ==========================================
// CATALOG RENDERING
// ==========================================
function buildItemCard(item) {
  const saved = isItemInAnyCollection(item.id);
  const card = document.createElement("div");
  card.className = "item-card";

  const iconName =
    item.type === "Product" ? "shopping-bag" : item.type === "Wallpaper" ? "monitor" : "image";

  const thumbHTML = item.thumb
    ? `<img src="${item.thumb}" alt="${item.title}" />`
    : `<div class="thumb-placeholder"><i data-lucide="${iconName}"></i></div>`;

  card.innerHTML = `
    <div class="item-thumb ${item.type === "Wallpaper" ? "wallpaper-thumb" : ""}">
      ${thumbHTML}
    </div>
    <div class="item-body">
      <div class="item-top">
        <div class="item-title">${item.title}</div>
        <span class="item-badge">${item.type}</span>
      </div>
      ${item.subtitle ? `<div class="item-sub">${item.subtitle}</div>` : ""}
      <div class="item-actions">
        <button type="button" class="btn-save ${saved ? "saved" : ""}">
          <i data-lucide="${saved ? "bookmark-check" : "bookmark"}"></i>
          <span>${saved ? "Saved" : "Save"}</span>
        </button>
        ${item.url ? `<a href="${item.url}" class="btn-link-sm" target="_blank" rel="noopener">View Deal</a>` : ""}
      </div>
    </div>
  `;

  card.querySelector(".btn-save").addEventListener("click", () => openSavePicker(item));
  return card;
}

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  grid.innerHTML = "";
  sampleProducts.forEach((p) => grid.appendChild(buildItemCard(p)));
}

function renderMedia() {
  const grid = document.getElementById("pngGrid");
  grid.innerHTML = "";
  const filtered =
    currentMediaFilter === "all" ? mediaItems : mediaItems.filter((m) => m.type === currentMediaFilter);

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-card">No items found in this category yet.</div>`;
    return;
  }
  filtered.forEach((m) => grid.appendChild(buildItemCard(m)));
}

document.querySelectorAll(".filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".filter-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    currentMediaFilter = tab.dataset.mediaFilter;
    renderMedia();
    lucide.createIcons();
  });
});

// ==========================================
// UPLOAD MODAL (TOPBAR ONLY)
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
    openAuthModal(`Sign in to upload ${type} files.`, () => openUploadModal(type));
    return;
  }
  currentUploadType = type;
  document.getElementById("uploadModalTitle").textContent = `Upload ${type}`;
  uploadForm.reset();
  currentFileDataUrl = "";
  uploadPreviewImg.style.display = "none";
  uploadPreviewImg.src = "";
  previewPlaceholder.style.display = "block";
  previewPlaceholder.textContent = "File preview will appear here";
  uploadFileInput.accept = type === "Media" ? "image/*,video/*" : "image/*";
  openModal("uploadModal");
}

document.querySelectorAll("[data-upload-type]").forEach((btn) => {
  btn.addEventListener("click", () => openUploadModal(btn.dataset.uploadType));
});

uploadFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.type.startsWith("image/")) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      currentFileDataUrl = ev.target.result;
      uploadPreviewImg.src = currentFileDataUrl;
      uploadPreviewImg.style.display = "block";
      previewPlaceholder.style.display = "none";
    };
    reader.readAsDataURL(file);
  } else {
    currentFileDataUrl = "";
    uploadPreviewImg.style.display = "none";
    previewPlaceholder.style.display = "block";
    previewPlaceholder.textContent = `Selected: ${file.name}`;
  }
});

async function loadUploadsFromServer() {
  try {
    const { ok, data } = await apiFetch("/api/uploads");
    if (ok && Array.isArray(data.uploads)) {
      const serverIds = new Set(data.uploads.map((u) => u.id));
      const baseDefaults = mediaItems.filter((m) => !serverIds.has(m.id));
      mediaItems = [...data.uploads, ...baseDefaults];
    }
  } catch {
    // offline fallback
  }
}

uploadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = uploadTitleInput.value.trim();

  const { ok, data } = await apiFetch("/api/uploads", {
    method: "POST",
    body: JSON.stringify({ type: currentUploadType, title, thumb: currentFileDataUrl }),
  });

  if (ok && data.upload) {
    mediaItems.unshift(data.upload);
    closeModal("uploadModal");
    refreshAllUI();
    switchSection("pngs");
    showToast(`${currentUploadType} "${title}" uploaded!`);
  } else {
    showToast(data.message || "Upload failed.");
  }
});

// ==========================================
// SETTINGS: TABS, APPEARANCE, LANGUAGE, MANAGE ACCOUNT MODALS
// ==========================================
const settingsTabs = document.querySelectorAll(".settings-tab");
const settingsPanels = document.querySelectorAll(".settings-panel");

settingsTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.settingsTab;
    settingsTabs.forEach((t) => t.classList.toggle("active", t === tab));
    settingsPanels.forEach((p) => p.classList.toggle("active", p.id === `panel-${target}`));
  });
});

// Change Email & Change Password Modal Triggers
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
  const currentEmail = document.getElementById("currentEmail").value.trim();
  const newEmail = document.getElementById("newEmail").value.trim();

  const { ok, data } = await apiFetch("/api/account/email", {
    method: "PUT",
    body: JSON.stringify({ currentEmail, newEmail }),
  });

  if (ok) {
    currentUser.email = data.email;
    closeModal("changeEmailModal");
    refreshAllUI();
    showToast("Email updated successfully!");
  } else {
    showToast(data.message || "Failed to update email.");
  }
});

document.getElementById("passwordForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const currentPassword = document.getElementById("currentPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (newPassword !== confirmPassword) return showToast("New passwords do not match!");

  const { ok, data } = await apiFetch("/api/account/password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  if (ok) {
    closeModal("changePassModal");
    showToast("Password updated successfully!");
  } else {
    showToast(data.message || "Failed to update password.");
  }
});

// Delete Account
document.getElementById("openDeleteModalBtn").addEventListener("click", () => {
  if (!currentUser) return openAuthModal("Sign in to manage your account.");
  openModal("deleteModal");
});

document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
  const { ok, data } = await apiFetch("/api/account", { method: "DELETE" });
  closeModal("deleteModal");

  if (ok) {
    authToken = null;
    currentUser = null;
    localStorage.removeItem("mh_token");
    refreshAllUI();
    switchSection("home");
    showToast("Your account has been permanently deleted.");
  } else {
    showToast(data.message || "Could not delete account.");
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
  if (useSystem) {
    syncSystemTheme();
    showToast("Using system theme");
  } else {
    applyTheme(localStorage.getItem("mh_theme") || "dark");
  }
});

systemPref.addEventListener("change", syncSystemTheme);

(function initTheme() {
  const useSystem = localStorage.getItem("mh_use_system_theme") === "true";
  systemThemeToggle.checked = useSystem;
  themeOptionsBox.classList.toggle("disabled", useSystem);
  if (useSystem) syncSystemTheme();
  else applyTheme(localStorage.getItem("mh_theme") || "dark");
})();

// Language
document.querySelectorAll(".lang-option").forEach((option) => {
  option.querySelector("input").addEventListener("change", () => {
    document.querySelectorAll(".lang-option").forEach((opt) => opt.classList.remove("active"));
    option.classList.add("active");
    showToast(`Language set to ${option.querySelector("strong").textContent}`);
  });
});

// Init
restoreSession();
