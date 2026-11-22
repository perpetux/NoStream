// Firma dei link che NoStream dà a Nuvio e alla web app (/api/download, /prepare, /play).
//
// Ogni link porta con sé l'indirizzo da cui il server deve prendere il video. Senza firma
// chiunque raggiunga la porta potrebbe scriverne uno a mano e far scaricare al server un
// indirizzo qualsiasi, anche della rete di casa. Il server firma solo gli indirizzi che
// propone lui (presi dagli addon e dai plugin) e rifiuta tutti gli altri.
//
// La chiave è casuale, generata al primo avvio e salvata nella cartella dei dati: resta
// uguale ai riavvii e agli aggiornamenti, quindi i link già dati restano validi.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const KEY_FILE = path.join(DATA, 'link-key');

let key = null;

function loadKey() {
  if (key) return key;
  try {
    const saved = fs.readFileSync(KEY_FILE, 'utf8').trim();
    if (saved.length >= 32) key = Buffer.from(saved, 'base64url');
  } catch {}
  if (!key) {
    key = crypto.randomBytes(32);
    fs.mkdirSync(DATA, { recursive: true });
    fs.writeFileSync(KEY_FILE, key.toString('base64url'), { mode: 0o600 });
  }
  return key;
}

// Firma di una lista di valori (indirizzi, header, tipo): 128 bit bastano.
function sign(parts) {
  return crypto.createHmac('sha256', loadKey()).update(JSON.stringify(parts)).digest('base64url').slice(0, 22);
}

function check(parts, sig) {
  if (typeof sig !== 'string' || sig.length !== 22) return false;
  const expected = Buffer.from(sign(parts));
  const given = Buffer.from(sig);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

// Uno stream da scaricare: conta da dove si prende (url diretto o pagina da risolvere) e
// con quali header.
function streamParts(s) {
  return ['dl', s.sourceUrl || s.url || null, s.externalUrl || null, s.headers || null];
}

function signStream(s) { return sign(streamParts(s)); }
function checkStream(payload) { return check(streamParts(payload), payload && payload.sig); }

// Link di riproduzione dell'addon Streaming: { u: url, h: header, k: tipo }.
function playParts(p) { return ['play', p.u || null, p.h || null, p.k || null]; }
function signPlay(p) { return sign(playParts(p)); }
function checkPlay(p) { return check(playParts(p), p && p.s); }

module.exports = { signStream, checkStream, signPlay, checkPlay, loadKey };
