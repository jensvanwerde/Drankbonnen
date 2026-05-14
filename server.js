// ══════════════════════════════════════════════════════
//  Drankbonnen — Bancontact Pro backend
//  Start met:  node server.js
//  Vereist:    Node.js 18+  (ingebouwde fetch)
// ══════════════════════════════════════════════════════

const express = require('express');
const fs      = require('fs');
const path    = require('path');

// Laad .env handmatig (geen extra package nodig)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8')
    .split('\n')
    .filter(l => l.trim() && !l.startsWith('#'))
    .forEach(l => {
      const [k, ...v] = l.split('=');
      process.env[k.trim()] = v.join('=').trim();
    });
}

const API_KEY  = process.env.BANCONTACT_API_KEY;
const BASE_URL = process.env.BANCONTACT_BASE_URL || 'https://merchant.api.bancontact.net';
const PORT     = process.env.PORT || 3001;

if (!API_KEY || API_KEY === 'JOUW_API_KEY_HIER') {
  console.error('\n⚠️  Vul je BANCONTACT_API_KEY in in het .env bestand!\n');
}

const app = express();
app.use(express.json());

// CORS — laat de lokale HTML-pagina verbinden
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Serveer de app zelf ook via http://localhost:3001
app.use(express.static(__dirname));

// ── Betaling aanmaken ──────────────────────────────
app.post('/api/create-payment', async (req, res) => {
  const { amount, description } = req.body;   // amount in eurocent

  if (!amount || amount < 1) {
    return res.status(400).json({ error: 'Ongeldig bedrag' });
  }

  try {
    const response = await fetch(`${BASE_URL}/v3/payments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type':  'application/json',
        'Accept':        'application/json',
      },
      body: JSON.stringify({
        amount,
        currency:    'EUR',
        description: description || 'Drankbonnen',
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Bancontact fout:', data);
      const msg = data.message || data.error || 'Bancontact API fout';
      return res.status(response.status).json({ error: msg });
    }

    // Controleer dat QR code URL bestaat
    if (!data._links?.qrcode?.href) {
      return res.status(400).json({ error: 'Geen QR code in response van Bancontact' });
    }

    res.json({
      paymentId: data.paymentId,
      qrCodeUrl: data._links.qrcode.href,
      expiresAt: data.expiresAt,
    });

  } catch (err) {
    console.error('Server fout:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Betalingsstatus ophalen (polling) ──────────────
app.get('/api/payment/:id', async (req, res) => {
  try {
    const response = await fetch(`${BASE_URL}/v3/payments/${req.params.id}`, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Accept':        'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      const msg = data.message || data.error || 'Betaaling status ophalen mislukt';
      return res.status(response.status).json({ error: msg });
    }

    res.json({ status: data.status });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n✅ Drankbonnen server gestart`);
  console.log(`   Open de app op: http://localhost:${PORT}`);
  console.log(`   API: ${BASE_URL}\n`);
});
