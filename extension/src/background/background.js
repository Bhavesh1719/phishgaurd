const SAFE_THRESHOLD = 70;
const SUSPICIOUS_THRESHOLD = 40;

import { MLInference } from './ml-inference.js';
const mlInference = new MLInference();
mlInference.initialize();

class PhishGuardClassifier {
  constructor() {
    this.blockedUrls = new Set();
    this.urlScores = new Map();
    this.stats = {
      sitesScanned: 0,
      threatsBlocked: 0,
      lastScanTime: Date.now()
    };
    this.loadStats();
  }

  async loadStats() {
    const data = await chrome.storage.local.get(['stats']);
    if (data.stats) {
      this.stats = data.stats;
    }
  }

  async saveStats() {
    await chrome.storage.local.set({ stats: this.stats });
  }

  extractFeatures(url) {
    try {
      const urlObj = new URL(url);
      const domain = urlObj.hostname;
      const path = urlObj.pathname;
      const params = urlObj.searchParams;

      const features = {
        domainLength: domain.length,
        pathLength: path.length,
        hasIp: /\d+\.\d+\.\d+\.\d+/.test(domain),
        specialCharCount: (url.match(/[^a-zA-Z0-9]/g) || []).length,
        subdomainCount: domain.split('.').length - 2,
        hasHttps: url.startsWith('https'),
        suspiciousTLD: /\.(tk|ml|ga|cf|gq|xyz|top|work|click)$/.test(domain),
        urlLength: url.length,
        paramCount: params.toString().length,
        hasAtSymbol: url.includes('@'),
        dashCount: (domain.match(/-/g) || []).length,
        dotCount: (domain.match(/\./g) || []).length,
        doubleSlash: url.split('//').length - 1 > 1,
        hasSuspiciousKeywords: /login|verify|account|update|secure|banking|paypal|ebay|amazon|apple|microsoft/i.test(url)
      };

      return features;
    } catch (e) {
      return null;
    }
  }

  calculateHeuristicScore(features) {
    if (!features) return 50;

    let score = 100;

    if (features.hasIp) score -= 30;
    if (features.suspiciousTLD) score -= 20;
    if (!features.hasHttps) score -= 15;
    if (features.urlLength > 100) score -= 10;
    if (features.subdomainCount > 3) score -= 15;
    if (features.specialCharCount > 20) score -= 10;
    if (features.hasAtSymbol) score -= 25;
    if (features.doubleSlash) score -= 20;
    if (features.hasSuspiciousKeywords && features.domainLength > 30) score -= 15;
    if (features.dashCount > 3) score -= 10;

    return Math.max(0, Math.min(100, score));
  }

  checkBrandTyposquatting(domain) {
    const knownBrands = [
      'google', 'facebook', 'paypal', 'amazon', 'microsoft', 
      'apple', 'netflix', 'instagram', 'twitter', 'linkedin',
      'ebay', 'yahoo', 'gmail', 'outlook', 'dropbox'
    ];

    const cleanDomain = domain.toLowerCase().replace(/[^a-z]/g, '');
    
    for (const brand of knownBrands) {
      if (cleanDomain.includes(brand) && cleanDomain !== brand) {
        const distance = this.levenshteinDistance(cleanDomain, brand);
        if (distance > 0 && distance <= 3) {
          return { isTyposquatting: true, brand, distance };
        }
      }
    }

    return { isTyposquatting: false };
  }

  levenshteinDistance(str1, str2) {
    const matrix = [];
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[str2.length][str1.length];
  }

  async getWhoisScore(domain) {
    try {
      const cached = await chrome.storage.local.get([`whois_${domain}`]);
      if (cached[`whois_${domain}`]) {
        return cached[`whois_${domain}`];
      }

      const { apiKeys } = await chrome.storage.local.get(['apiKeys']);
      
      if (apiKeys && apiKeys.whoisApiKey) {
        const score = await this.fetchWhoisScore(domain, apiKeys.whoisApiKey);
        await chrome.storage.local.set({ [`whois_${domain}`]: score });
        return score;
      }

      const domainParts = domain.split('.');
      if (domainParts.length < 2) return 50;

      const suspiciousPatterns = /\d{4,}|temp|test|fake|phish/i.test(domain);
      let score = suspiciousPatterns ? 30 : 70;

      await chrome.storage.local.set({ [`whois_${domain}`]: score });
      return score;
    } catch (e) {
      return 50;
    }
  }

  async fetchWhoisScore(domain, apiKey) {
    try {
      const response = await fetch(`https://www.whoisxmlapi.com/whoisserver/WhoisService?apiKey=${apiKey}&domainName=${domain}&outputFormat=JSON`);
      const data = await response.json();
      
      if (data.WhoisRecord && data.WhoisRecord.createdDate) {
        const createdDate = new Date(data.WhoisRecord.createdDate);
        const ageInDays = (Date.now() - createdDate) / (1000 * 60 * 60 * 24);
        
        if (ageInDays < 7) return 20;
        if (ageInDays < 30) return 40;
        if (ageInDays < 180) return 60;
        return 80;
      }
      return 50;
    } catch (e) {
      console.warn('WHOIS API call failed, using heuristics', e);
      return 50;
    }
  }

  async getVirusTotalScore(url) {
    try {
      const urlHash = await this.hashUrl(url);
      const cached = await chrome.storage.local.get([`vt_${urlHash}`]);
      if (cached[`vt_${urlHash}`]) {
        return cached[`vt_${urlHash}`];
      }

      const { apiKeys } = await chrome.storage.local.get(['apiKeys']);
      
      if (apiKeys && apiKeys.virusTotalApiKey) {
        const score = await this.fetchVirusTotalScore(url, apiKeys.virusTotalApiKey);
        await chrome.storage.local.set({ [`vt_${urlHash}`]: score });
        return score;
      }

      let score = 75;
      await chrome.storage.local.set({ [`vt_${urlHash}`]: score });
      return score;
    } catch (e) {
      return 75;
    }
  }

  async fetchVirusTotalScore(url, apiKey) {
    try {
      const urlId = btoa(url).replace(/=/g, '');
      const response = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
        headers: { 'x-apikey': apiKey }
      });
      const data = await response.json();
      
      if (data.data && data.data.attributes && data.data.attributes.last_analysis_stats) {
        const stats = data.data.attributes.last_analysis_stats;
        const malicious = stats.malicious || 0;
        const total = Object.values(stats).reduce((a, b) => a + b, 0);
        
        if (total === 0) return 75;
        const cleanRatio = 1 - (malicious / total);
        return Math.round(cleanRatio * 100);
      }
      return 75;
    } catch (e) {
      console.warn('VirusTotal API call failed, using heuristics', e);
      return 75;
    }
  }

  async hashUrl(url) {
    const encoder = new TextEncoder();
    const data = encoder.encode(url);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
  }

  async calculateMetaScore(url) {
    const features = this.extractFeatures(url);
    const heuristicScore = this.calculateHeuristicScore(features);

    try {
      const urlObj = new URL(url);
      const domain = urlObj.hostname;
      
      let mlScore = heuristicScore;
      if (mlInference && mlInference.isReady()) {
        const mlResult = await mlInference.predict(url);
        mlScore = mlResult.score;
      }
      
      const whoisScore = await this.getWhoisScore(domain);
      const vtScore = await this.getVirusTotalScore(url);
      const safeBrowsingScore = await this.getGoogleSafeBrowsingScore(url);

      const metaScore = Math.round(
        mlScore * 0.30 +
        whoisScore * 0.25 +
        vtScore * 0.25 +
        safeBrowsingScore * 0.20
      );

      const typoCheck = this.checkBrandTyposquatting(domain);

      return {
        score: metaScore,
        mlScore,
        whoisScore,
        vtScore,
        safeBrowsingScore,
        features,
        typoCheck,
        reasons: this.generateReasons(metaScore, features, typoCheck, whoisScore)
      };
    } catch (e) {
      return {
        score: 50,
        mlScore: heuristicScore,
        whoisScore: 50,
        vtScore: 75,
        safeBrowsingScore: 75,
        features,
        typoCheck: { isTyposquatting: false },
        reasons: []
      };
    }
  }

  async getGoogleSafeBrowsingScore(url) {
    try {
      const { apiKeys } = await chrome.storage.local.get(['apiKeys']);
      
      if (!apiKeys || !apiKeys.googleSafeBrowsingApiKey) {
        return 75;
      }

      const cached = await chrome.storage.local.get([`gsb_${url}`]);
      if (cached[`gsb_${url}`]) {
        return cached[`gsb_${url}`];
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
      const score = (data.matches && data.matches.length > 0) ? 0 : 100;
      
      await chrome.storage.local.set({ [`gsb_${url}`]: score });
      return score;
    } catch (e) {
      console.warn('Google Safe Browsing API call failed', e);
      return 75;
    }
  }

  generateReasons(score, features, typoCheck, whoisScore) {
    const reasons = [];

    if (score >= SAFE_THRESHOLD) {
      reasons.push({ type: 'safe', text: 'Trusted domain with good reputation', icon: '✅' });
      if (features.hasHttps) reasons.push({ type: 'safe', text: 'Secure HTTPS connection', icon: '🔒' });
      if (!features.suspiciousTLD) reasons.push({ type: 'safe', text: 'Legitimate domain extension', icon: '🌐' });
    } else {
      if (features.hasIp) reasons.push({ type: 'danger', text: 'URL uses IP address instead of domain', icon: '⚠️' });
      if (features.suspiciousTLD) reasons.push({ type: 'danger', text: 'Suspicious domain extension detected', icon: '🚨' });
      if (!features.hasHttps) reasons.push({ type: 'warning', text: 'No HTTPS encryption', icon: '🔓' });
      if (features.urlLength > 100) reasons.push({ type: 'warning', text: 'Unusually long URL detected', icon: '📏' });
      if (features.subdomainCount > 3) reasons.push({ type: 'danger', text: 'Excessive subdomain nesting', icon: '🔗' });
      if (typoCheck.isTyposquatting) {
        reasons.push({ 
          type: 'danger', 
          text: `Possible typosquatting of "${typoCheck.brand}"`, 
          icon: '🎭' 
        });
      }
      if (features.hasAtSymbol) reasons.push({ type: 'danger', text: 'Suspicious @ symbol in URL', icon: '📧' });
      if (features.doubleSlash) reasons.push({ type: 'danger', text: 'Multiple slashes detected', icon: '⚡' });
      if (whoisScore < 40) reasons.push({ type: 'warning', text: 'Recently registered domain', icon: '🆕' });
    }

    if (reasons.length === 0) {
      reasons.push({ type: 'info', text: 'No significant threats detected', icon: 'ℹ️' });
    }

    return reasons;
  }

  async analyzeUrl(url) {
    this.stats.sitesScanned++;
    this.saveStats();

    const result = await this.calculateMetaScore(url);
    this.urlScores.set(url, result);

    if (result.score < SUSPICIOUS_THRESHOLD) {
      this.blockedUrls.add(url);
      this.stats.threatsBlocked++;
      this.saveStats();
    }

    return result;
  }

  isBlocked(url) {
    return this.blockedUrls.has(url);
  }

  async getStats() {
    return this.stats;
  }

  async reportPhishing(url, userReport) {
    const reports = await chrome.storage.local.get(['reports']) || { reports: [] };
    reports.reports = reports.reports || [];
    reports.reports.push({
      url,
      timestamp: Date.now(),
      userReport
    });
    await chrome.storage.local.set({ reports: reports.reports });
  }
}

const classifier = new PhishGuardClassifier();

chrome.webRequest.onBeforeRequest.addListener(
  async (details) => {
    if (details.type === 'main_frame') {
      const result = await classifier.analyzeUrl(details.url);
      
      if (result.score < SUSPICIOUS_THRESHOLD) {
        const blockUrl = chrome.runtime.getURL('blocked.html') + 
          '?url=' + encodeURIComponent(details.url) + 
          '&score=' + result.score;
        return { redirectUrl: blockUrl };
      }
    }
    return {};
  },
  { urls: ['<all_urls>'] },
  ['blocking']
);

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    if (request.action === 'analyzeUrl') {
      const result = await classifier.analyzeUrl(request.url);
      sendResponse(result);
    } else if (request.action === 'getStats') {
      const stats = await classifier.getStats();
      sendResponse(stats);
    } else if (request.action === 'reportPhishing') {
      await classifier.reportPhishing(request.url, request.report);
      sendResponse({ success: true });
    } else if (request.action === 'proceedAnyway') {
      classifier.blockedUrls.delete(request.url);
      sendResponse({ success: true });
    } else if (request.action === 'checkUrl') {
      const cached = classifier.urlScores.get(request.url);
      if (cached) {
        sendResponse(cached);
      } else {
        const result = await classifier.analyzeUrl(request.url);
        sendResponse(result);
      }
    }
  })();
  return true;
});

console.log('PhishGuard background service worker loaded successfully!');
