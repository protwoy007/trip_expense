const fs = require('fs');
const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;
const DEFAULT_ADMIN_EMAILS = ['251-15-578@diu.edu.bd'];

const PUBLIC_FILES = {
  '/index.html': 'index.html',
  '/icon.svg': 'icon.svg',
  '/manifest.webmanifest': 'manifest.webmanifest',
  '/sw.js': 'sw.js'
};

function readAppletConfig() {
  try {
    const raw = fs.readFileSync(path.join(ROOT, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.apiKey && parsed.projectId && parsed.appId) {
      return parsed;
    }
  } catch {
    // No provisioned firebase-applet-config.json; fall back to env vars or local demo mode.
  }
  return null;
}

app.get('/config.js', (_req, res) => {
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
  } else {
    const appletCfg = readAppletConfig();
    if (appletCfg) {
      cfg = {
        apiKey: appletCfg.apiKey,
        authDomain: appletCfg.authDomain,
        projectId: appletCfg.projectId,
        firestoreDatabaseId: appletCfg.firestoreDatabaseId || '',
        storageBucket: appletCfg.storageBucket || '',
        messagingSenderId: appletCfg.messagingSenderId || '',
        appId: appletCfg.appId
      };
      if (!recaptchaKey && appletCfg.recaptchaSiteKey) {
        recaptchaKey = appletCfg.recaptchaSiteKey;
      }
    }
  }

  const envAdmins = (e.ADMIN_EMAILS || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
  const admins = envAdmins.length ? envAdmins : DEFAULT_ADMIN_EMAILS;

  const body =
    'window.FIREBASE_CONFIG=' + JSON.stringify(cfg) + ';\n' +
    'window.ADMIN_EMAILS=' + JSON.stringify(admins) + ';\n' +
    'window.APPCHECK_SITE_KEY=' + JSON.stringify(recaptchaKey) + ';\n';

  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(body);
});

Object.entries(PUBLIC_FILES).forEach(([route, file]) => {
  app.get(route, (_req, res) => {
    res.sendFile(path.join(ROOT, file));
  });
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Trip Ledger listening on http://${HOST}:${PORT}`);
});
