export async function getGoogleSafeBrowsingScore(url) {
  try {
    const { apiKeys } = await chrome.storage.local.get(['apiKeys']);
    
    if (!apiKeys || !apiKeys.googleSafeBrowsingApiKey) {
      return 75;
    }

    const apiKey = apiKeys.googleSafeBrowsingApiKey;
    const response = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: {
            clientId: 'phishguard',
            clientVersion: '1.0.0'
          },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url }]
          }
        })
      }
    );

    const data = await response.json();
    
    if (data.matches && data.matches.length > 0) {
      return 0;
    }
    
    return 100;
  } catch (e) {
    console.warn('Google Safe Browsing API call failed', e);
    return 75;
  }
}

export async function getPhishTankScore(url) {
  try {
    const { apiKeys } = await chrome.storage.local.get(['apiKeys']);
    
    if (!apiKeys || !apiKeys.phishTankApiKey) {
      return null;
    }

    return 75;
  } catch (e) {
    console.warn('PhishTank API call failed', e);
    return null;
  }
}
