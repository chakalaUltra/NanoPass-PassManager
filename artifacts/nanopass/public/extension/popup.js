// NanoPass Extension Popup

const API_BASE = "https://nanopass.replit.app/api";
let allCredentials = [];

function showCopied() {
  const msg = document.getElementById("copied-msg");
  msg.style.display = "block";
  setTimeout(() => (msg.style.display = "none"), 1500);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showCopied();
  } catch {}
}

function strengthClass(s) {
  if (s === "weak") return "strength-weak";
  if (s === "fair") return "strength-fair";
  if (s === "good") return "strength-good";
  return "strength-strong";
}

function renderCredentials(creds) {
  const list = creds.map((c) => {
    const strengthBadge = c.passwordStrength
      ? `<span class="item-strength ${strengthClass(c.passwordStrength)}">${c.passwordStrength}</span>`
      : "";
    return `
      <div class="item" data-id="${c.id}">
        <div class="item-name">${escHtml(c.siteName)}</div>
        <div class="item-user">${escHtml(c.username)}</div>
        ${strengthBadge}
        <div class="item-actions">
          <button class="btn btn-primary" data-action="autofill" data-id="${c.id}" data-user="${escHtml(c.username)}">Autofill</button>
          <button class="btn btn-secondary" data-action="copy-user" data-user="${escHtml(c.username)}">Copy User</button>
          <button class="btn btn-secondary" data-action="copy-pass" data-id="${c.id}">Copy Pass</button>
        </div>
      </div>
    `;
  }).join("");

  return list || '<div class="empty">No credentials found for this site.</div>';
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function fetchPassword(id) {
  const res = await fetch(`${API_BASE}/credentials/${id}`, { credentials: "include" });
  if (!res.ok) return null;
  const data = await res.json();
  return data.password ?? null;
}

async function init() {
  const vaultLink = document.getElementById("open-vault");
  vaultLink.href = "https://nanopass.replit.app/vault";

  // Get current tab URL
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const currentUrl = tab?.url ?? "";

  // Check auth
  try {
    const meRes = await fetch(`${API_BASE}/auth/me`, { credentials: "include" });
    if (!meRes.ok) {
      showNotLoggedIn();
      return;
    }
    const me = await meRes.json();
    document.getElementById("subtitle").textContent = me.username;

    // Fetch credentials
    const domain = extractDomain(currentUrl);
    const credsRes = await fetch(
      `${API_BASE}/credentials?search=${encodeURIComponent(domain)}`,
      { credentials: "include" }
    );
    allCredentials = await credsRes.json();

    document.getElementById("cred-count").textContent =
      allCredentials.length > 0 ? `${allCredentials.length} match${allCredentials.length !== 1 ? "es" : ""}` : "";

    const searchInput = document.createElement("div");
    searchInput.className = "search";
    searchInput.innerHTML = `<input type="text" placeholder="Search..." id="search-input" />`;

    const listEl = document.createElement("div");
    listEl.className = "list";
    listEl.id = "cred-list";
    listEl.innerHTML = renderCredentials(allCredentials);

    const content = document.getElementById("content");
    content.appendChild(searchInput);
    content.appendChild(listEl);

    document.getElementById("search-input").addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase();
      const filtered = allCredentials.filter(
        (c) =>
          c.siteName.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q)
      );
      document.getElementById("cred-list").innerHTML = renderCredentials(filtered);
    });

    // Action delegation
    document.getElementById("cred-list").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = Number(btn.dataset.id);

      if (action === "copy-user") {
        copyToClipboard(btn.dataset.user);
      } else if (action === "copy-pass") {
        const pwd = await fetchPassword(id);
        if (pwd) copyToClipboard(pwd);
      } else if (action === "autofill") {
        const pwd = await fetchPassword(id);
        if (pwd) {
          chrome.runtime.sendMessage({
            type: "AUTOFILL",
            username: btn.dataset.user,
            password: pwd,
          });
          window.close();
        }
      }
    });
  } catch (err) {
    showNotLoggedIn();
  }
}

function showNotLoggedIn() {
  document.getElementById("subtitle").textContent = "Not signed in";
  const content = document.getElementById("content");
  content.innerHTML = `
    <div class="not-logged">
      <p>Sign in to NanoPass to use autofill.</p>
      <button class="btn-block" id="go-login">Open NanoPass</button>
    </div>
  `;
  document.getElementById("go-login").onclick = () => {
    chrome.tabs.create({ url: "https://nanopass.replit.app/" });
  };
}

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return "";
  }
}

document.addEventListener("DOMContentLoaded", init);
