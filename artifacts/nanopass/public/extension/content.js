// NanoPass Content Script
// Detects login forms and offers autofill

(function () {
  let autofillBar = null;

  function findLoginForm() {
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    if (passwordInputs.length === 0) return null;

    for (const pwdInput of passwordInputs) {
      const form = pwdInput.closest("form");
      if (form) {
        const userInput = form.querySelector(
          'input[type="email"], input[type="text"], input[name*="user"], input[name*="email"], input[name*="login"], input[autocomplete*="username"], input[autocomplete*="email"]'
        );
        if (userInput) return { form, userInput, pwdInput };
      }
    }
    return null;
  }

  function showAutofillBar(username, password) {
    if (autofillBar) autofillBar.remove();

    autofillBar = document.createElement("div");
    autofillBar.id = "nanopass-autofill-bar";
    autofillBar.style.cssText = `
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 2147483647;
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid #1e40af;
      border-radius: 8px;
      padding: 12px 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 280px;
    `;

    const text = document.createElement("span");
    text.textContent = `NanoPass: Fill with "${username}"`;
    text.style.flex = "1";

    const fillBtn = document.createElement("button");
    fillBtn.textContent = "Autofill";
    fillBtn.style.cssText = `
      background: #1e40af;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 5px 12px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
    `;
    fillBtn.onclick = () => {
      chrome.runtime.sendMessage({
        type: "AUTOFILL",
        username,
        password,
      });
      autofillBar.remove();
    };

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "×";
    closeBtn.style.cssText = `
      background: transparent;
      color: #94a3b8;
      border: none;
      cursor: pointer;
      font-size: 18px;
      padding: 0 4px;
      line-height: 1;
    `;
    closeBtn.onclick = () => autofillBar.remove();

    autofillBar.appendChild(text);
    autofillBar.appendChild(fillBtn);
    autofillBar.appendChild(closeBtn);
    document.body.appendChild(autofillBar);

    setTimeout(() => {
      if (autofillBar) autofillBar.remove();
    }, 10000);
  }

  // Listen for autofill instructions from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "DO_AUTOFILL") {
      const loginForm = findLoginForm();
      if (loginForm) {
        loginForm.userInput.value = message.username;
        loginForm.pwdInput.value = message.password;
        loginForm.userInput.dispatchEvent(new Event("input", { bubbles: true }));
        loginForm.pwdInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  });

  // On page load, check if we have matching credentials
  function init() {
    const loginForm = findLoginForm();
    if (!loginForm) return;

    chrome.runtime.sendMessage(
      { type: "GET_CREDENTIALS_FOR_URL", url: window.location.href },
      (response) => {
        if (chrome.runtime.lastError) return;
        if (response?.credentials?.length > 0) {
          const best = response.credentials[0];
          // Fetch with password
          fetch(`/api/credentials/${best.id}`, { credentials: "include" })
            .then((r) => r.json())
            .then((cred) => {
              if (cred.password) {
                showAutofillBar(cred.username, cred.password);
              }
            })
            .catch(() => {});
        }
      }
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
