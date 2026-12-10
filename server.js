const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, "database.json");

app.use(express.json({ limit: "15mb" }));

// Serve frontend files safely
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/style.css", (req, res) => res.sendFile(path.join(__dirname, "style.css")));
app.get("/script.js", (req, res) => res.sendFile(path.join(__dirname, "script.js")));

// Database helpers
function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = { users: [], uploads: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
}

function writeDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(":");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return key === derivedKey;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    provider: user.provider || "email",
    bio: user.bio || "",
    avatar: user.avatar || "",
    collections: user.collections || [],
  };
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please sign in first." });

  const db = readDB();
  const user = db.users.find((u) => u.token === token);
  if (!user) return res.status(401).json({ message: "Session expired. Please sign in again." });

  req.db = db;
  req.user = user;
  next();
}

// ==========================================
// AUTH & FORGOT PASSWORD ROUTES
// ==========================================
app.post("/api/signup", (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ message: "Please fill in all fields." });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters." });
  }

  const db = readDB();
  const exists = db.users.find(
    (u) =>
      u.username.toLowerCase() === username.toLowerCase() ||
      u.email.toLowerCase() === email.toLowerCase()
  );
  if (exists) {
    return res.status(409).json({ message: "Username or email is already registered." });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const newUser = {
    id: crypto.randomUUID(),
    username,
    email: email.toLowerCase(),
    provider: "email",
    bio: "",
    avatar: "",
    password: hashPassword(password),
    token,
    collections: [{ id: crypto.randomUUID(), name: "Favorites", items: [] }],
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  writeDB(db);

  res.status(201).json({
    message: `Account created! Welcome, ${newUser.username}.`,
    token,
    user: sanitizeUser(newUser),
  });
});

app.post("/api/signin", (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({ message: "Please enter username/email and password." });
  }

  const db = readDB();
  const user = db.users.find(
    (u) =>
      u.username.toLowerCase() === identifier.toLowerCase() ||
      u.email.toLowerCase() === identifier.toLowerCase()
  );

  if (!user || !verifyPassword(password, user.password)) {
    return res.status(401).json({ message: "Invalid username/email or password." });
  }

  user.token = user.token || crypto.randomBytes(32).toString("hex");
  writeDB(db);

  res.json({
    message: `Welcome back, ${user.username}!`,
    token: user.token,
    user: sanitizeUser(user),
  });
});

app.post("/api/forgot-password", (req, res) => {
  const { identifier } = req.body;
  if (!identifier) return res.status(400).json({ message: "Please enter your email or username." });

  const db = readDB();
  const user = db.users.find(
    (u) =>
      u.username.toLowerCase() === identifier.toLowerCase() ||
      u.email.toLowerCase() === identifier.toLowerCase()
  );

  if (!user) {
    return res.status(404).json({ message: "Account not found." });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  user.resetCode = code;
  writeDB(db);

  res.json({ message: "Reset code generated.", demoCode: code });
});

app.post("/api/reset-password", (req, res) => {
  const { identifier, code, newPassword } = req.body;
  if (!identifier || !code || !newPassword) {
    return res.status(400).json({ message: "All fields are required." });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters." });
  }

  const db = readDB();
  const user = db.users.find(
    (u) =>
      u.username.toLowerCase() === identifier.toLowerCase() ||
      u.email.toLowerCase() === identifier.toLowerCase()
  );

  if (!user) return res.status(404).json({ message: "Account not found." });
  if (!user.resetCode || user.resetCode !== code) {
    return res.status(400).json({ message: "Invalid reset code." });
  }

  user.password = hashPassword(newPassword);
  delete user.resetCode;
  writeDB(db);

  res.json({ message: "Password updated successfully." });
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.post("/api/logout", requireAuth, (req, res) => {
  req.user.token = null;
  writeDB(req.db);
  res.json({ message: "Logged out successfully." });
});

// ==========================================
// PROFILE EDIT ROUTE
// ==========================================
app.put("/api/profile", requireAuth, (req, res) => {
  const { username, bio, avatar } = req.body;
  if (!username || !username.trim()) {
    return res.status(400).json({ message: "Username cannot be empty." });
  }

  const taken = req.db.users.find(
    (u) => u.id !== req.user.id && u.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (taken) return res.status(409).json({ message: "Username is already taken." });

  req.user.username = username.trim();
  req.user.bio = bio || "";
  if (typeof avatar === "string") req.user.avatar = avatar;
  writeDB(req.db);

  res.json({ user: sanitizeUser(req.user) });
});

// ==========================================
// COLLECTIONS ROUTES
// ==========================================
app.post("/api/collections", requireAuth, (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "Collection name is required." });

  req.user.collections = req.user.collections || [];
  req.user.collections.unshift({
    id: crypto.randomUUID(),
    name: name.trim(),
    items: [],
  });
  writeDB(req.db);
  res.status(201).json({ collections: req.user.collections });
});

app.put("/api/collections/:id", requireAuth, (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "Collection name is required." });

  const col = (req.user.collections || []).find((c) => c.id === req.params.id);
  if (!col) return res.status(404).json({ message: "Collection not found." });

  col.name = name.trim();
  writeDB(req.db);
  res.json({ collections: req.user.collections });
});

app.delete("/api/collections/:id", requireAuth, (req, res) => {
  req.user.collections = (req.user.collections || []).filter((c) => c.id !== req.params.id);
  writeDB(req.db);
  res.json({ collections: req.user.collections });
});

app.post("/api/collections/:id/toggle-item", requireAuth, (req, res) => {
  const { item } = req.body;
  const col = (req.user.collections || []).find((c) => c.id === req.params.id);
  if (!col || !item || !item.id) return res.status(400).json({ message: "Invalid request." });

  col.items = col.items || [];
  const idx = col.items.findIndex((i) => i.id === item.id);
  let added = false;
  if (idx > -1) {
    col.items.splice(idx, 1);
  } else {
    col.items.unshift(item);
    added = true;
  }

  writeDB(req.db);
  res.json({ added, collections: req.user.collections });
});

// ==========================================
// UPLOADS ROUTES
// ==========================================
app.get("/api/uploads", (req, res) => {
  const db = readDB();
  res.json({ uploads: db.uploads || [] });
});

app.post("/api/uploads", requireAuth, (req, res) => {
  const { type, title, thumb } = req.body;
  if (!title) return res.status(400).json({ message: "Title is required." });

  const newUpload = {
    id: `up-${crypto.randomUUID()}`,
    type: type || "PNG",
    title,
    thumb: thumb || "",
    authorId: req.user.id,
    author: req.user.username,
    createdAt: new Date().toISOString(),
  };

  req.db.uploads = req.db.uploads || [];
  req.db.uploads.unshift(newUpload);
  writeDB(req.db);

  res.status(201).json({ upload: newUpload });
});

// ==========================================
// MANAGE ACCOUNT ROUTES
// ==========================================
app.put("/api/account/email", requireAuth, (req, res) => {
  const { currentEmail, newEmail } = req.body;
  if (req.user.email.toLowerCase() !== (currentEmail || "").toLowerCase()) {
    return res.status(400).json({ message: "Current email does not match." });
  }
  const taken = req.db.users.find(
    (u) => u.id !== req.user.id && u.email.toLowerCase() === (newEmail || "").toLowerCase()
  );
  if (taken) return res.status(409).json({ message: "That email is already in use." });

  req.user.email = newEmail.toLowerCase();
  writeDB(req.db);
  res.json({ email: req.user.email });
});

app.put("/api/account/password", requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!verifyPassword(currentPassword, req.user.password)) {
    return res.status(400).json({ message: "Current password is incorrect." });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters." });
  }

  req.user.password = hashPassword(newPassword);
  writeDB(req.db);
  res.json({ message: "Password updated." });
});

app.delete("/api/account", requireAuth, (req, res) => {
  req.db.users = req.db.users.filter((u) => u.id !== req.user.id);
  req.db.uploads = (req.db.uploads || []).filter((up) => up.authorId !== req.user.id);
  writeDB(req.db);
  res.json({ message: "Account deleted." });
});

app.listen(PORT, () => {
  console.log(`MinecraftHangout running at http://localhost:${PORT}`);
});
