// OAuth 2.0 for Google Tasks API
const OAUTH_CONFIG = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  scope: "https://www.googleapis.com/auth/tasks",
};

// Generate random string for state parameter
function generateRandomString(length) {
  const charset =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  return Array.from(randomValues)
    .map((v) => charset[v % charset.length])
    .join("");
}

// Get or refresh access token
async function getAccessToken() {
  const stored = await browser.storage.local.get([
    "accessToken",
    "refreshToken",
    "tokenExpiry",
  ]);

  // Check if we have a valid access token
  if (
    stored.accessToken &&
    stored.tokenExpiry &&
    Date.now() < stored.tokenExpiry
  ) {
    return stored.accessToken;
  }

  // Try to refresh if we have a refresh token
  if (stored.refreshToken) {
    try {
      return await refreshAccessToken(stored.refreshToken);
    } catch (error) {
      console.error("Failed to refresh token:", error);
      // Fall through to re-authenticate
    }
  }

  // Need to authenticate
  return await authenticate();
}

// Refresh access token using refresh token
async function refreshAccessToken(refreshToken) {
  const config = await browser.storage.local.get(["clientId", "clientSecret"]);
  if (!config.clientId) {
    throw new Error("Client ID not configured. Please run setup first.");
  }
  if (!config.clientSecret) {
    throw new Error("Client Secret not configured. Please run setup first.");
  }

  const params = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const response = await fetch(OAUTH_CONFIG.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || "Failed to refresh token");
  }

  const data = await response.json();

  // Store new access token
  await browser.storage.local.set({
    accessToken: data.access_token,
    tokenExpiry: Date.now() + data.expires_in * 1000 - 60000, // Expire 1 min early
  });

  return data.access_token;
}

// Perform OAuth authentication
async function authenticate() {
  const config = await browser.storage.local.get(["clientId", "clientSecret"]);
  if (!config.clientId) {
    throw new Error("Client ID not configured. Please go to Setup page first.");
  }
  if (!config.clientSecret) {
    throw new Error("Client Secret not configured. Please go to Setup page first.");
  }

  // Generate state for CSRF protection
  const state = generateRandomString(32);

  // Store state for later verification
  await browser.storage.local.set({ state });

  // Build authorization URL
  const redirectUri = browser.identity.getRedirectURL();
  const authUrl = new URL(OAUTH_CONFIG.authorizationEndpoint);
  authUrl.searchParams.set("client_id", config.clientId);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", OAUTH_CONFIG.scope);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("access_type", "offline"); // Request refresh token
  authUrl.searchParams.set("prompt", "consent"); // Force consent to get refresh token

  // Log the full authorization URL for debugging
  const fullAuthUrl = authUrl.toString();
  console.log("Authorization URL that will be requested:");
  console.log(fullAuthUrl);
  console.log("Redirect URI being used:", redirectUri);

  // Launch auth flow
  const responseUrl = await browser.identity.launchWebAuthFlow({
    url: fullAuthUrl,
    interactive: true,
  });

  // Parse response
  const params = new URL(responseUrl).searchParams;
  const code = params.get("code");
  const returnedState = params.get("state");

  if (returnedState !== state) {
    throw new Error("State mismatch - possible CSRF attack");
  }

  if (!code) {
    throw new Error("No authorization code received");
  }

  // Exchange code for tokens
  return await exchangeCodeForToken(
    code,
    redirectUri,
    config.clientId,
    config.clientSecret,
  );
}

// Exchange authorization code for access token
async function exchangeCodeForToken(code, redirectUri, clientId, clientSecret) {
  console.log("Token exchange parameters:");
  console.log("  redirect_uri:", redirectUri);
  console.log("  client_id:", clientId);
  console.log("  code:", code.substring(0, 20) + "...");

  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    code: code,
    redirect_uri: redirectUri,
  });

  const response = await fetch(OAUTH_CONFIG.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.json();
    console.error("Token exchange failed:", error);
    throw new Error(
      error.error_description || "Failed to exchange code for token",
    );
  }

  const data = await response.json();

  // Store tokens
  await browser.storage.local.set({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    tokenExpiry: Date.now() + data.expires_in * 1000 - 60000,
  });

  return data.access_token;
}

// Handle messages from popup
browser.runtime.onMessage.addListener(async (message, sender) => {
  if (message.type === "TEST_AUTH") {
    try {
      await authenticate();
      return { success: true };
    } catch (error) {
      console.error("Auth error:", error);
      return { success: false, error: error.message };
    }
  }

  if (message.type === "ADD_TASKS") {
    try {
      const result = await handleAddTasks(message.data);
      return result;
    } catch (error) {
      console.error("Error adding tasks:", error);
      return { success: false, error: error.message };
    }
  }

  if (message.type === "CHECK_AUTH") {
    try {
      const stored = await browser.storage.local.get([
        "accessToken",
        "tokenExpiry",
      ]);
      const isAuthenticated =
        stored.accessToken &&
        stored.tokenExpiry &&
        Date.now() < stored.tokenExpiry;
      return { authenticated: isAuthenticated };
    } catch (error) {
      return { authenticated: false };
    }
  }
});

// Handle adding tasks to Google Tasks
async function handleAddTasks(data) {
  const { courseName, assignments } = data;

  try {
    // Get access token (will authenticate if needed)
    const accessToken = await getAccessToken();

    // Get the default task list
    const listsResponse = await fetch(
      "https://tasks.googleapis.com/tasks/v1/users/@me/lists",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    if (!listsResponse.ok) {
      throw new Error(
        `Failed to fetch task lists: ${listsResponse.statusText}`,
      );
    }

    const listsData = await listsResponse.json();
    const listId = listsData.items[0].id;

    // Create tasks
    const results = [];
    for (const assignment of assignments) {
      const task = {
        title: `[${courseName}] ${assignment.name}`,
        due: new Date(assignment.dueDate).toISOString(),
        notes: `Course: ${courseName}\nDue: ${new Date(assignment.dueDate).toLocaleString()}`,
      };

      const response = await fetch(
        `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(task),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          `Failed to create task: ${errorData.error?.message || response.statusText}`,
        );
      }

      results.push(await response.json());
    }

    return {
      success: true,
      tasks: results,
    };
  } catch (error) {
    console.error("Error in handleAddTasks:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}
