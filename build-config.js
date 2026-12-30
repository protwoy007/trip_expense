// Builds _site/config.js from environment secrets or firebase-applet-config.json.
const fs = require('fs');
const e = process.env;
const need = ['FIREBASE_API_KEY', 'FIREBASE_AUTH_DOMAIN', 'FIREBASE_PROJECT_ID', 'FIREBASE_APP_ID'];
const hasEnv = need.every(k => !!e[k]);
let cfg = null;
let recaptchaKey = e.APPCHECK_SITE_KEY || '';
if (hasEnv) {
  cfg = {
    apiKey: e.FIREBASE_API_KEY,
    authDomain: e.FIREBASE_AUTH_DOMAIN,
    projectId: e.FIREBASE_PROJECT_ID,
    firestoreDatabaseId: e.FIREBASE_DATABASE_ID || '',
    storageBucket: e.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: e.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: e.FIREBASE_APP_ID
  };
} else if (fs.existsSync('firebase-applet-config.json')) {
  const a = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8'));
  if (a && a.apiKey && a.projectId && a.appId) {
    cfg = {
      apiKey: a.apiKey,
      authDomain: a.authDomain,
      projectId: a.projectId,
      firestoreDatabaseId: a.firestoreDatabaseId || '',
      storageBucket: a.storageBucket || '',
      messagingSenderId: a.messagingSenderId || '',
      appId: a.appId
    };
    if (!recaptchaKey && a.recaptchaSiteKey) recaptchaKey = a.recaptchaSiteKey;
  }
} else {
  const missing = need.filter(k => !e[k]);
  console.warn('Missing Firebase secrets, using local backend: ' + missing.join(', '));
}
const envAdmins = (e.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const admins = envAdmins.length ? envAdmins : (cfg ? ['251-15-578@diu.edu.bd'] : []);
fs.mkdirSync('_site', {recursive: true});
fs.writeFileSync('_site/config.js',
  'window.FIREBASE_CONFIG=' + JSON.stringify(cfg) + ';\nwindow.ADMIN_EMAILS=' + JSON.stringify(admins) + ';\nwindow.APPCHECK_SITE_KEY=' + JSON.stringify(recaptchaKey) + ';\n');
console.log('config.js created');
