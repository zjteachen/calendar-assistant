# Course Assignment Calendar - Firefox Extension

A Firefox extension that makes it easy to add course assignment due dates to Google Tasks using OAuth 2.0 authentication.

⚠️ **IMPORTANT: This extension is for PERSONAL USE ONLY.** It requires storing OAuth client credentials in the browser, which is not secure for public distribution.

## Features

- Simple UI to enter course name and add multiple assignment due dates
- Automatically adds tasks to Google Tasks with proper formatting
- Tasks are labeled with course name for easy organization
- OAuth2 authorization code flow with refresh tokens for persistent login

## Prerequisites

- Firefox browser
- Google account
- Google Cloud Project with Tasks API enabled

## Setup Instructions

### Step 1: Create Google OAuth Client

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. **Enable the Google Tasks API:**
   - Go to "APIs & Services" > "Library"
   - Search for "Google Tasks API"
   - Click "Enable"

4. **Configure OAuth Consent Screen:**
   - Go to "APIs & Services" > "OAuth consent screen"
   - Choose "External" (unless you have a Google Workspace)
   - Fill in the required fields:
     - App name: "Course Assignment Calendar"
     - User support email: Your email
     - Developer contact: Your email
   - Click "Save and Continue"
   - On Scopes page, click "Save and Continue" (we'll use default scopes)
   - On Test users, add your Google account email
   - Click "Save and Continue"

5. **Get your extension's redirect URI:**
   - Load the extension first (see Step 2 below)
   - Click the extension icon → "⚙️ Setup OAuth"
   - Click "Get Redirect URI" (in the last section)
   - Copy the redirect URI

6. **Create OAuth 2.0 Client ID:**
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth 2.0 Client ID"
   - Application type: **Web application**
   - Name: "Course Assignment Calendar Extension"
   - Under "Authorized redirect URIs", click "Add URI"
   - Paste your extension's redirect URI from step 5
   - Click "Create"
   - Copy both the **Client ID** and **Client Secret**

### Step 2: Install the Extension

#### Temporary Installation (for testing)

1. Open Firefox and navigate to `about:debugging`
2. Click "This Firefox" in the left sidebar
3. Click "Load Temporary Add-on"
4. Navigate to the extension directory and select `manifest.json`
5. The extension icon will appear in your toolbar

### Step 3: Configure the Extension

1. Click the extension icon in your Firefox toolbar
2. Click "⚙️ Setup OAuth / First Time Setup" at the bottom
3. Paste your Client ID and Client Secret from Step 1
4. Click "Save Credentials"
5. Click "Test Google Login"
6. Complete the Google OAuth flow in the popup

You're now ready to use the extension!

### Step 4: Use the Extension

1. Click the extension icon
2. Enter course name (e.g., "CS 101")
3. Add assignment details:
   - Assignment name (e.g., "Homework 1")
   - Due date and time
4. Click "+ Add Another Assignment" for multiple assignments
5. Click "Add to Google Tasks"
6. Your assignments will appear in Google Tasks!

## Project Structure

```
calendar-assistant/
├── manifest.json          # Extension manifest
├── popup.html            # Main UI
├── popup.js              # Main UI logic
├── setup-oauth.html      # OAuth setup page
├── setup-oauth.js        # OAuth setup logic
├── background.js         # OAuth 2.0 + PKCE implementation
├── styles.css            # Styles
├── icon.png / icon.svg   # Extension icon
└── README.md             # This file
```
