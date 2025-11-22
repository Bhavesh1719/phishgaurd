class PhishGuardContentScanner {
  constructor() {
    this.suspiciousUrls = [];
    this.fakeLoginDetected = false;
    this.init();
  }

  init() {
    this.scanPage();
    this.detectFakeLogins();
    this.detectRedirects();
    this.addHoverPreviews();
    this.observePageChanges();
  }

  scanPage() {
    const links = document.querySelectorAll('a[href]');
    links.forEach(link => {
      const href = link.href;
      if (this.isSuspiciousUrl(href)) {
        this.suspiciousUrls.push(href);
        this.highlightSuspiciousLink(link);
      }
    });

    if (this.suspiciousUrls.length > 0) {
      this.showWarningBanner();
    }
  }

  isSuspiciousUrl(url) {
    try {
      const urlObj = new URL(url);
      const domain = urlObj.hostname;
      
      return /\d+\.\d+\.\d+\.\d+/.test(domain) ||
             /\.(tk|ml|ga|cf|gq)$/.test(domain) ||
             url.includes('@') ||
             (url.match(/\//g) || []).length > 10;
    } catch (e) {
      return false;
    }
  }

  highlightSuspiciousLink(link) {
    link.style.borderBottom = '2px solid #ff6b6b';
    link.title = '⚠️ PhishGuard: Suspicious link detected';
  }

  detectFakeLogins() {
    const forms = document.querySelectorAll('form');
    const brandKeywords = ['google', 'gmail', 'paypal', 'amazon', 'facebook', 'microsoft', 'apple', 'netflix', 'instagram'];
    
    forms.forEach(form => {
      const inputs = form.querySelectorAll('input[type="password"]');
      if (inputs.length > 0) {
        const pageText = document.body.innerText.toLowerCase();
        const domain = window.location.hostname.toLowerCase();
        
        brandKeywords.forEach(brand => {
          if (pageText.includes(brand) && !domain.includes(brand)) {
            this.fakeLoginDetected = true;
            this.showFakeLoginWarning(brand, form);
          }
        });
      }
    });
  }

  showFakeLoginWarning(brand, form) {
    const warning = document.createElement('div');
    warning.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
      color: white;
      padding: 15px;
      text-align: center;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      backdrop-filter: blur(10px);
    `;
    warning.innerHTML = `
      <div style="max-width: 800px; margin: 0 auto;">
        <strong style="font-size: 18px;">🚨 PhishGuard Alert: Fake ${brand.charAt(0).toUpperCase() + brand.slice(1)} Login Detected!</strong>
        <p style="margin: 10px 0 0 0; font-size: 14px;">This page appears to be impersonating ${brand}. Do NOT enter your credentials!</p>
      </div>
    `;
    document.body.insertBefore(warning, document.body.firstChild);
    
    form.style.border = '3px solid #ff6b6b';
    form.style.filter = 'blur(2px)';
  }

  detectRedirects() {
    const metaRefresh = document.querySelector('meta[http-equiv="refresh"]');
    if (metaRefresh) {
      const content = metaRefresh.getAttribute('content');
      if (content && parseInt(content.split(';')[0]) < 3) {
        console.warn('PhishGuard: Suspicious redirect detected');
      }
    }

    const originalWindowLocation = window.location.href;
    const observer = new MutationObserver(() => {
      if (window.location.href !== originalWindowLocation) {
        chrome.runtime.sendMessage({
          action: 'analyzeUrl',
          url: window.location.href
        });
      }
    });
  }

  addHoverPreviews() {
    document.addEventListener('mouseover', async (e) => {
      if (e.target.tagName === 'A' && e.target.href) {
        const existingTooltip = document.getElementById('phishguard-tooltip');
        if (existingTooltip) existingTooltip.remove();

        const tooltip = document.createElement('div');
        tooltip.id = 'phishguard-tooltip';
        tooltip.style.cssText = `
          position: absolute;
          background: rgba(30, 41, 59, 0.95);
          backdrop-filter: blur(10px);
          color: white;
          padding: 8px 12px;
          border-radius: 8px;
          font-size: 12px;
          z-index: 999998;
          pointer-events: none;
          box-shadow: 0 4px 20px rgba(0,0,0,0.3);
          border: 1px solid rgba(255,255,255,0.1);
        `;
        tooltip.textContent = '🔍 Analyzing...';
        document.body.appendChild(tooltip);

        const rect = e.target.getBoundingClientRect();
        tooltip.style.left = `${rect.left + window.scrollX}px`;
        tooltip.style.top = `${rect.bottom + window.scrollY + 5}px`;

        chrome.runtime.sendMessage({
          action: 'checkUrl',
          url: e.target.href
        }, (result) => {
          if (result && tooltip.parentNode) {
            const scoreColor = result.score >= 70 ? '#4ade80' : result.score >= 40 ? '#fbbf24' : '#ef4444';
            tooltip.innerHTML = `
              <div style="display: flex; align-items: center; gap: 8px;">
                <div style="width: 8px; height: 8px; border-radius: 50%; background: ${scoreColor};"></div>
                <span><strong>Safety:</strong> ${result.score}/100</span>
              </div>
            `;
          }
        });

        e.target.addEventListener('mouseout', () => {
          tooltip.remove();
        }, { once: true });
      }
    });
  }

  showWarningBanner() {
    const banner = document.createElement('div');
    banner.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: rgba(251, 191, 36, 0.95);
      backdrop-filter: blur(10px);
      color: #000;
      padding: 15px 20px;
      border-radius: 12px;
      z-index: 999997;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
      max-width: 300px;
      animation: slideIn 0.3s ease-out;
    `;
    banner.innerHTML = `
      <div style="display: flex; align-items: start; gap: 12px;">
        <span style="font-size: 24px;">⚠️</span>
        <div>
          <strong style="display: block; margin-bottom: 5px;">Suspicious URLs Detected</strong>
          <p style="margin: 0; font-size: 13px;">${this.suspiciousUrls.length} suspicious link(s) found on this page.</p>
        </div>
      </div>
    `;
    
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(banner);

    setTimeout(() => banner.remove(), 8000);
  }

  observePageChanges() {
    const observer = new MutationObserver(() => {
      this.scanPage();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new PhishGuardContentScanner());
} else {
  new PhishGuardContentScanner();
}
