# 🚀 PhishGuard Installation Guide

## Quick Start (5 Minutes)

### Step 1: Clone or Download
```bash
git clone https://github.com/yourusername/phishguard.git
cd phishguard
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Build Extension
```bash
npm run build
```

This creates a `dist/` folder with the complete extension.

### Step 4: Load in Chrome

1. **Open Chrome Extensions**
   - Navigate to `chrome://extensions/`
   - Or click Menu (⋮) → More Tools → Extensions

2. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

3. **Load the Extension**
   - Click "Load unpacked" button
   - Navigate to the `phishguard/dist/` folder
   - Select the folder and click "Select Folder"

4. **Verify Installation**
   - You should see "PhishGuard" in your extensions list
   - The extension icon (🛡️) appears in your toolbar
   - Click the icon or press **Alt+Z** to open the popup

## Testing the Extension

### 1. Visit a Safe Website
```
https://www.google.com
```
- Press Alt+Z to see popup
- Safety score should be 70-100 (green)

### 2. Test the Blocking Feature
Try visiting a test phishing URL (the extension will block it):
```
http://test-phishing.tk/fake-login
```
- You'll see the PhishGuard blocking page
- Click "Show Detection Details" to see explainable AI
- Try "Proceed Anyway" to override (with warning)

### 3. Test Hover Previews
- Hover over any link on a webpage
- See instant safety score tooltip appear

## Configuration (Optional)

### Adding API Keys for Enhanced Accuracy

1. **Open Extension Popup**
   - Click extension icon or press Alt+Z

2. **Go to Settings Tab** (if implemented)
   - Add your API keys:
     - Google Safe Browsing API
     - VirusTotal API
     - WHOIS API

3. **Save and Reload Extension**

### API Key Setup

#### Google Safe Browsing API
1. Go to https://developers.google.com/safe-browsing/v4/get-started
2. Create a project in Google Cloud Console
3. Enable Safe Browsing API
4. Create API key
5. Add to PhishGuard settings

#### VirusTotal API
1. Sign up at https://www.virustotal.com/
2. Go to your profile → API Key
3. Copy your API key
4. Add to PhishGuard settings

#### WHOIS API
1. Sign up at https://whoisxmlapi.com/ (or similar)
2. Get your API key
3. Add to PhishGuard settings

## Features to Test

### ✅ Zero-Click Protection
- Browse normally - PhishGuard automatically scans every site
- No action required from you

### ✅ Auto-Blocking
- Dangerous sites are blocked automatically
- See detailed explanation of why

### ✅ Keyboard Shortcut
- Press **Alt+Z** anywhere to open popup
- View current page safety score

### ✅ Explainable AI
- On blocked pages, click "Show Detection Details"
- See ML scores, WHOIS data, and threat indicators

### ✅ Fake Login Detection
- PhishGuard detects fake login forms
- Warns if page impersonates Gmail, PayPal, etc.

### ✅ Hover Previews
- Hover over any link to see safety score
- Color-coded: Green (safe), Yellow (suspicious), Red (dangerous)

### ✅ User Reporting
- Report suspected phishing sites
- Contribute to community protection

### ✅ Light/Dark Mode
- Toggle theme in popup
- Preference persists across sessions

## Troubleshooting

### Extension Not Appearing
- Make sure you selected the `dist/` folder, not the root
- Verify Developer mode is enabled
- Try refreshing the extensions page

### Extension Not Working
1. Check for errors:
   - Go to `chrome://extensions/`
   - Click "Details" under PhishGuard
   - Click "Inspect views: background page"
   - Check Console for errors

2. Reload extension:
   - Click the refresh icon on the PhishGuard card

3. Rebuild:
   ```bash
   npm run build
   ```
   Then reload in Chrome

### Sites Not Being Scanned
- Check extension permissions
- Ensure extension is enabled
- Try refreshing the page

### False Positives
- Use "Proceed Anyway" button
- Report via extension popup
- This helps improve the model

## Uninstalling

1. Go to `chrome://extensions/`
2. Find PhishGuard
3. Click "Remove"
4. Confirm removal

## Development Mode

For developers who want to modify the extension:

```bash
# Watch mode - auto-rebuilds on file changes
npm run dev

# Then reload extension in Chrome after each change
```

## Support

Having issues? Check:
- GitHub Issues: [link]
- README.md for detailed documentation
- Console logs for error messages

## Next Steps

✅ Extension installed and working!  
✅ Test core features  
✅ (Optional) Add API keys for 99%+ accuracy  
✅ Browse safely with PhishGuard protection!

---

**🛡️ You're now protected by PhishGuard! Happy browsing!**
