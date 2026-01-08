document.addEventListener("DOMContentLoaded", function () {
  const getRedirectUrlBtn = document.getElementById("getRedirectUrl");
  const redirectResult = document.getElementById("redirectResult");
  const redirectUri = document.getElementById("redirectUri");
  const clientIdInput = document.getElementById("clientIdInput");
  const saveClientIdBtn = document.getElementById("saveClientId");
  const saveStatus = document.getElementById("saveStatus");
  const testAuthBtn = document.getElementById("testAuth");
  const authStatus = document.getElementById("authStatus");

  function showStatus(element, message, type) {
    element.textContent = message;
    element.className = `status ${type}`;
    element.style.display = "block";
  }

  // Get redirect URL
  getRedirectUrlBtn.addEventListener("click", () => {
    try {
      const url = browser.identity.getRedirectURL();
      redirectUri.textContent = url;
      redirectResult.style.display = "block";
      console.log("Redirect URL:", url);
    } catch (error) {
      alert("Error: " + error.message);
    }
  });

  // Copy redirect URL to clipboard
  const copyRedirectBtn = document.getElementById("copyRedirect");
  if (copyRedirectBtn) {
    copyRedirectBtn.addEventListener("click", () => {
      const text = redirectUri.textContent;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = copyRedirectBtn.textContent;
        copyRedirectBtn.textContent = "✓ Copied!";
        setTimeout(() => {
          copyRedirectBtn.textContent = originalText;
        }, 2000);
      }).catch(err => {
        console.error("Failed to copy:", err);
        alert("Failed to copy to clipboard");
      });
    });
  }

  // Load existing credentials if any
  const clientSecretInput = document.getElementById("clientSecretInput");
  browser.storage.local.get(["clientId", "clientSecret"]).then((result) => {
    if (result.clientId) {
      clientIdInput.value = result.clientId;
    }
    if (result.clientSecret) {
      clientSecretInput.value = result.clientSecret;
    }
  });

  // Save credentials
  saveClientIdBtn.addEventListener("click", async () => {
    const clientId = clientIdInput.value.trim();
    const clientSecret = clientSecretInput.value.trim();

    if (!clientId) {
      showStatus(saveStatus, "Please enter a Client ID", "error");
      return;
    }

    if (!clientSecret) {
      showStatus(saveStatus, "Please enter a Client Secret", "error");
      return;
    }

    try {
      await browser.storage.local.set({ clientId, clientSecret });
      showStatus(saveStatus, "Credentials saved successfully!", "success");
    } catch (error) {
      showStatus(saveStatus, "Error saving: " + error.message, "error");
    }
  });

  // Test authentication
  testAuthBtn.addEventListener("click", async () => {
    showStatus(authStatus, "Opening Google login...", "info");
    testAuthBtn.disabled = true;

    try {
      const response = await browser.runtime.sendMessage({ type: "TEST_AUTH" });
      if (response.success) {
        showStatus(
          authStatus,
          "Authentication successful! You can now use the extension.",
          "success",
        );
      } else {
        showStatus(authStatus, "Error: " + response.error, "error");
      }
    } catch (error) {
      showStatus(authStatus, "Error: " + error.message, "error");
    } finally {
      testAuthBtn.disabled = false;
    }
  });
});
