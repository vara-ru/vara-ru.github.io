const USERS_KEY = "vrazhe_net_users_v2";
const SESSION_KEY = "vrazhe_net_session_v2";

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getSessionLogin() {
  return localStorage.getItem(SESSION_KEY) || "";
}

function setSessionLogin(login) {
  if (login) localStorage.setItem(SESSION_KEY, login);
  else localStorage.removeItem(SESSION_KEY);
}

function normalizeLogin(raw) {
  return String(raw || "").trim().toLowerCase();
}

function validLogin(login) {
  return /^[a-z0-9_]{3,20}$/.test(login);
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + ":" + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function makeSalt() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
