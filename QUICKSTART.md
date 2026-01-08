# Quick Start Guide

⚠️ **FOR PERSONAL USE ONLY** - Do not distribute with your credentials embedded.

## For Local Testing

### 1. Install Extension (1 minute)

```bash
# Open Firefox
# Go to: about:debugging
# Click "This Firefox" > "Load Temporary Add-on"
# Select manifest.json from this directory
```

### 2. Setup Google OAuth (5 minutes)

**Create OAuth Client:**

1. Go to https://console.cloud.google.com/
2. Create/select a project
3. Enable **Google Tasks API** (APIs & Services > Library)
4. Setup **OAuth consent screen** (APIs & Services > OAuth consent screen)
   - External user type
   - Add your email as a test user
5. Load the extension in Firefox (see step 1 above)
6. Get extension redirect URI:
   - Click extension icon → "⚙️ Setup OAuth"
   - Click "Get Redirect URI" (bottom section)
   - Copy the redirect URI
7. Create **OAuth 2.0 Client ID** (APIs & Services > Credentials)
   - Type: **Web application**
   - Under "Authorized redirect URIs", add the redirect URI from step 6
   - Copy both **Client ID** and **Client Secret**

**Configure Extension:**

1. Click the extension icon in Firefox
2. Click "⚙️ Setup OAuth / First Time Setup"
3. Paste your Client ID and Client Secret
4. Click "Save Credentials"
5. Click "Test Google Login"
6. Complete the Google login

### 3. Use It!

1. Click the extension icon
2. Enter course name (e.g., "CS 101")
3. Add assignments with due dates
4. Click "Add to Google Tasks"
5. Done! Check your Google Tasks

## ⚠️ Distribution Not Recommended

**This extension cannot be safely distributed with embedded credentials.**

The client secret is visible in the extension code and can be extracted by anyone. This creates a security risk as the secret allows OAuth impersonation attacks.

**For safe distribution you would need:**

- A backend server to hold the client secret (extension → your server → Google)
- OR each user creates their own OAuth client (complex setup for users)

For now, this extension works perfectly for **personal use only**.

## Troubleshooting

**"Client ID not configured"**

- Run through step 2 above

**"redirect_uri_mismatch"**

- Make sure the redirect URI in Google Cloud Console exactly matches what the extension shows

**"Access blocked"**

- Add your email to test users in OAuth consent screen
- Make sure app is published (or in testing mode with you as a test user)
