// NanoPass Background Service Worker
// Handles communication between popup and content scripts

const API_BASE = "https://nanopass.replit.app/api";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_CREDENTIALS_FOR_URL") {
    handleGetCredentials(message.url, sendResponse);
    return true; // keep channel open for async
  }

  if (message.type === "AUTOFILL") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: "DO_AUTOFILL",
          username: message.username,
          password: message.password,
        });
      }
    });
    sendResponse({ success: true });
    return true;
  }
});

async function handleGetCredentials(url, sendResponse) {
  try {
    const domain = extractDomain(url);
    const response = await fetch(`${API_BASE}/credentials?search=${encodeURIComponent(domain)}`, {
      credentials: "include",
    });
    if (!response.ok) {
      sendResponse({ error: "Not authenticated", credentials: [] });
      return;
    }
    const credentials = await response.json();
    sendResponse({ credentials });
  } catch (err) {
    sendResponse({ error: "Failed to fetch", credentials: [] });
  }
}

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}
