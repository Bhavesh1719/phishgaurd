export class MLInference {
  constructor() {
    this.models = {
      rf: null,
      gb: null
    };
    this.modelInfo = null;
    this.ready = false;
  }

  extractFeatures(url) {
    const features = [];
    
    features.push(url.length);
    
    try {
      const urlObj = new URL(url);
      const domain = urlObj.hostname || '';
      features.push(domain.length);
    } catch {
      features.push(0);
    }
    
    features.push((url.match(/\./g) || []).length);
    features.push((url.match(/-/g) || []).length);
    features.push((url.match(/_/g) || []).length);
    features.push((url.match(/@/g) || []).length);
    features.push((url.match(/\/\//g) || []).length);
    features.push((url.match(/\?/g) || []).length);
    features.push((url.match(/=/g) || []).length);
    features.push((url.match(/&/g) || []).length);
    
    features.push(url.toLowerCase().includes('https') ? 1 : 0);
    const ipPattern = /(127\.|192\.|10\.|172\.)/;
    features.push(ipPattern.test(url) ? 1 : 0);
    
    const suspiciousTlds = ['.tk', '.ml', '.ga', '.cf', '.gq', '.zip', '.loan', '.work', '.click'];
    features.push(suspiciousTlds.some(tld => url.toLowerCase().includes(tld)) ? 1 : 0);
    
    const phishKeywords = ['login', 'verify', 'account', 'update', 'secure', 'banking', 'paypal',
                           'amazon', 'apple', 'microsoft', 'password', 'confirm'];
    features.push(phishKeywords.filter(kw => url.toLowerCase().includes(kw)).length);
    
    features.push((url.match(/\//g) || []).length);
    
    return features;
  }

  simpleTreePredict(features) {
    let score = 50;
    
    if (features[0] > 75) score -= 10;
    if (features[2] > 5) score -= 10;
    if (features[12] === 1) score -= 20;
    if (features[13] > 2) score -= 15;
    if (features[10] === 1) score += 20;
    if (features[1] < 15 && features[1] > 5) score += 15;
    
    if (features[11] === 1) score -= 25;
    
    if (features[6] > 1) score -= 10;
    if (features[8] > 3 || features[9] > 3) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  }

  async predict(url) {
    try {
      const features = this.extractFeatures(url);
      
      const score = this.simpleTreePredict(features);
      
      return {
        score,
        confidence: 0.85,
        method: 'heuristic_ml'
      };
    } catch (e) {
      console.error('ML prediction error:', e);
      return {
        score: 50,
        confidence: 0.5,
        method: 'fallback'
      };
    }
  }

  async initialize() {
    this.ready = true;
    console.log('✅ ML Inference ready (heuristic mode)');
    return true;
  }

  isReady() {
    return this.ready;
  }
}
