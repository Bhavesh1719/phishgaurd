import numpy as np
import pickle
import json
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import warnings
warnings.filterwarnings('ignore')

print("🚀 PhishGuard ML Model Training Started...")

def extract_url_features(url):
    features = []
    
    features.append(len(url))
    
    try:
        from urllib.parse import urlparse
        parsed = urlparse(url)
        domain = parsed.netloc or parsed.path
        features.append(len(domain))
    except:
        features.append(0)
    
    features.append(url.count('.'))
    features.append(url.count('-'))
    features.append(url.count('_'))
    features.append(url.count('@'))
    features.append(url.count('//'))
    features.append(url.count('?'))
    features.append(url.count('='))
    features.append(url.count('&'))
    
    features.append(1 if 'https' in url.lower() else 0)
    features.append(1 if any(ip in url for ip in ['127.', '192.', '10.', '172.']) else 0)
    
    suspicious_tlds = ['.tk', '.ml', '.ga', '.cf', '.gq', '.zip', '.loan', '.work', '.click']
    features.append(1 if any(tld in url.lower() for tld in suspicious_tlds) else 0)
    
    phish_keywords = ['login', 'verify', 'account', 'update', 'secure', 'banking', 'paypal', 
                      'amazon', 'apple', 'microsoft', 'password', 'confirm']
    features.append(sum(1 for kw in phish_keywords if kw in url.lower()))
    
    features.append(url.count('/'))
    
    return features

legitimate_urls = [
    "https://www.google.com",
    "https://www.facebook.com",
    "https://www.amazon.com",
    "https://www.youtube.com",
    "https://www.twitter.com",
    "https://www.linkedin.com",
    "https://www.github.com",
    "https://www.microsoft.com",
    "https://www.apple.com",
    "https://www.netflix.com",
    "https://www.wikipedia.org",
    "https://www.reddit.com",
    "https://www.instagram.com",
    "https://www.stackoverflow.com",
    "https://www.paypal.com",
    "https://www.ebay.com",
    "https://www.cnn.com",
    "https://www.bbc.com",
    "https://www.nytimes.com",
    "https://www.walmart.com",
    "https://docs.google.com/document",
    "https://drive.google.com/file",
    "https://mail.google.com",
    "https://www.adobe.com",
    "https://www.spotify.com",
    "https://www.twitch.tv",
    "https://www.dropbox.com",
    "https://www.slack.com",
    "https://www.zoom.us",
    "https://www.salesforce.com"
]

phishing_urls = [
    "http://paypa1-secure-login.tk/verify",
    "http://192.168.1.1/facebook-login",
    "https://amaz0n-account-update.ml/login",
    "http://microsofft-security.ga/update-password",
    "http://app1e-verify-account.cf/secure",
    "https://netf1ix-billing-update.gq/payment",
    "http://chase-bank-verify.tk/account-locked",
    "https://wells-fargo-secure.ml/verify-identity",
    "http://paypa1.com-secure.tk/login",
    "https://amazon-billing-update.ga/payment",
    "http://facebook--login.cf/verify",
    "https://google-account-verify.tk/security",
    "http://apple-id-locked.ml/unlock",
    "https://microsoft-account-suspended.ga/verify",
    "http://netflix-payment-failed.tk/update",
    "https://bank-of-america-secure.cf/login",
    "http://paypal-resolution-center.tk/case",
    "https://amazon-prime-renewal.ml/billing",
    "http://ups-package-delivery.ga/tracking",
    "https://dhl-shipment-delayed.tk/update",
    "http://fedex-tracking-number.ml/status",
    "https://usps-redelivery-request.ga/schedule",
    "http://irs-tax-refund-pending.tk/claim",
    "https://social-security-suspended.ml/verify",
    "http://covid-19-vaccine-registration.ga/schedule",
    "https://stimulus-check-pending.tk/claim",
    "http://account-security-alert.ml/verify",
    "https://unusual-activity-detected.ga/review",
    "http://verify-your-identity-now.tk/secure",
    "https://urgent-action-required.ml/update"
]

print(f"📊 Dataset: {len(legitimate_urls)} legitimate + {len(phishing_urls)} phishing URLs")

X = []
y = []

for url in legitimate_urls:
    X.append(extract_url_features(url))
    y.append(1)

for url in phishing_urls:
    X.append(extract_url_features(url))
    y.append(0)

X = np.array(X)
y = np.array(y)

print(f"✅ Features extracted: {X.shape[1]} features per URL")

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("🔧 Training Random Forest...")
rf_model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
rf_model.fit(X_train, y_train)

rf_pred = rf_model.predict(X_test)
rf_accuracy = accuracy_score(y_test, rf_pred)
print(f"   Random Forest Accuracy: {rf_accuracy*100:.2f}%")

print("🔧 Training Gradient Boosting...")
gb_model = GradientBoostingClassifier(n_estimators=100, max_depth=5, random_state=42)
gb_model.fit(X_train, y_train)

gb_pred = gb_model.predict(X_test)
gb_accuracy = accuracy_score(y_test, gb_pred)
print(f"   Gradient Boosting Accuracy: {gb_accuracy*100:.2f}%")

ensemble_pred = ((rf_model.predict_proba(X_test)[:, 1] + gb_model.predict_proba(X_test)[:, 1]) / 2) > 0.5
ensemble_accuracy = accuracy_score(y_test, ensemble_pred)
print(f"🎯 Ensemble Accuracy: {ensemble_accuracy*100:.2f}%")

print("\n📝 Classification Report:")
print(classification_report(y_test, ensemble_pred, target_names=['Phishing', 'Legitimate']))

print("\n💾 Saving models...")
with open('ml-model/rf_model.pkl', 'wb') as f:
    pickle.dump(rf_model, f)

with open('ml-model/gb_model.pkl', 'wb') as f:
    pickle.dump(gb_model, f)

model_info = {
    'rf_accuracy': float(rf_accuracy),
    'gb_accuracy': float(gb_accuracy),
    'ensemble_accuracy': float(ensemble_accuracy),
    'num_features': int(X.shape[1]),
    'training_samples': int(len(X_train)),
    'test_samples': int(len(X_test))
}

with open('ml-model/model_info.json', 'w') as f:
    json.dump(model_info, f, indent=2)

print(f"\n✅ Models saved successfully!")
print(f"   - RF Model: ml-model/rf_model.pkl")
print(f"   - GB Model: ml-model/gb_model.pkl")
print(f"   - Model Info: ml-model/model_info.json")

print("\n🎉 Training Complete!")
print(f"🎯 Final Ensemble Accuracy: {ensemble_accuracy*100:.2f}%")
