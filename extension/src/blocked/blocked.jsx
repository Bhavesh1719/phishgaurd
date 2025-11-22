import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import './blocked.css';

function BlockedPage() {
  const [blockedUrl, setBlockedUrl] = useState('');
  const [safetyScore, setSafetyScore] = useState(0);
  const [analysis, setAnalysis] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const url = params.get('url');
    const score = params.get('score');
    
    if (url) setBlockedUrl(decodeURIComponent(url));
    if (score) setSafetyScore(parseInt(score));

    if (url) {
      chrome.runtime.sendMessage({ 
        action: 'checkUrl', 
        url: decodeURIComponent(url) 
      }, (result) => {
        if (result) setAnalysis(result);
      });
    }
  }, []);

  const proceedAnyway = () => {
    if (confirm('⚠️ WARNING: This site has been flagged as potentially dangerous. Are you absolutely sure you want to proceed?')) {
      chrome.runtime.sendMessage({
        action: 'proceedAnyway',
        url: blockedUrl
      }, () => {
        window.location.href = blockedUrl;
      });
    }
  };

  const goBack = () => {
    window.history.back();
  };

  const reportPhishing = () => {
    chrome.runtime.sendMessage({
      action: 'reportPhishing',
      url: blockedUrl,
      report: { reason: 'Confirmed phishing', timestamp: Date.now() }
    }, () => {
      alert('✅ Thank you for reporting! Your feedback helps protect others.');
    });
  };

  return (
    <div className="blocked-container">
      <div className="background-pattern"></div>
      
      <div className="blocked-content">
        <div className="warning-icon">
          <div className="icon-pulse">🛡️</div>
        </div>

        <h1 className="blocked-title">Site Blocked by PhishGuard</h1>
        <p className="blocked-subtitle">
          This website has been identified as potentially dangerous
        </p>

        <div className="score-display">
          <div className="score-circle" style={{
            background: `conic-gradient(#ef4444 ${safetyScore * 3.6}deg, rgba(255,255,255,0.1) 0deg)`
          }}>
            <div className="score-inner">
              <div className="score-value">{safetyScore}</div>
              <div className="score-label">Safety Score</div>
            </div>
          </div>
        </div>

        <div className="blocked-url">
          <div className="url-label">Blocked URL:</div>
          <div className="url-value">{blockedUrl}</div>
        </div>

        {analysis && (
          <>
            <button 
              className="details-toggle"
              onClick={() => setShowDetails(!showDetails)}
            >
              {showDetails ? '🔼' : '🔽'} {showDetails ? 'Hide' : 'Show'} Detection Details
            </button>

            {showDetails && (
              <div className="explainable-ai">
                <h2>🧠 Why This Site Was Blocked</h2>
                
                <div className="ai-scores">
                  <div className="score-item">
                    <div className="score-item-label">ML Model</div>
                    <div className="score-item-value">{analysis.mlScore}/100</div>
                  </div>
                  <div className="score-item">
                    <div className="score-item-label">WHOIS Check</div>
                    <div className="score-item-value">{analysis.whoisScore}/100</div>
                  </div>
                  <div className="score-item">
                    <div className="score-item-label">VirusTotal</div>
                    <div className="score-item-value">{analysis.vtScore}/100</div>
                  </div>
                </div>

                {analysis.reasons && analysis.reasons.length > 0 && (
                  <div className="detection-reasons">
                    <h3>🔍 Detection Signals</h3>
                    {analysis.reasons.map((reason, idx) => (
                      <div key={idx} className={`reason-card ${reason.type}`}>
                        <span className="reason-icon">{reason.icon}</span>
                        <span className="reason-text">{reason.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {analysis.features && (
                  <div className="technical-details">
                    <h3>⚙️ Technical Analysis</h3>
                    <div className="feature-grid">
                      <div className="feature-item">
                        <span className="feature-label">URL Length:</span>
                        <span className="feature-value">{analysis.features.urlLength} chars</span>
                      </div>
                      <div className="feature-item">
                        <span className="feature-label">Subdomains:</span>
                        <span className="feature-value">{analysis.features.subdomainCount}</span>
                      </div>
                      <div className="feature-item">
                        <span className="feature-label">HTTPS:</span>
                        <span className="feature-value">{analysis.features.hasHttps ? '✅ Yes' : '❌ No'}</span>
                      </div>
                      <div className="feature-item">
                        <span className="feature-label">Special Chars:</span>
                        <span className="feature-value">{analysis.features.specialCharCount}</span>
                      </div>
                    </div>
                  </div>
                )}

                {analysis.typoCheck && analysis.typoCheck.isTyposquatting && (
                  <div className="typosquatting-alert">
                    <h3>🎭 Typosquatting Detected!</h3>
                    <p>
                      This domain appears to be impersonating <strong>{analysis.typoCheck.brand}</strong>.
                      The legitimate domain is <strong>{analysis.typoCheck.brand}.com</strong>.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        <div className="action-buttons">
          <button className="btn-primary" onClick={goBack}>
            ← Go Back to Safety
          </button>
          <button className="btn-secondary" onClick={reportPhishing}>
            🚩 Report This Site
          </button>
          <button className="btn-danger" onClick={proceedAnyway}>
            ⚠️ Proceed Anyway (Not Recommended)
          </button>
        </div>

        <div className="safety-tips">
          <h3>🛡️ Stay Safe Online</h3>
          <ul>
            <li>Never enter passwords on suspicious websites</li>
            <li>Always verify the URL matches the intended website</li>
            <li>Look for HTTPS and valid certificates</li>
            <li>Be cautious of urgent requests for personal information</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<BlockedPage />);
