// Tessel · prova del service worker · GUARDIANO BUONO TESTARDO
// Come il guardiano buono, ma a ogni apertura del notaio resta sveglio apposta
// fino a 10 minuti e manda un battito ogni 15 secondi: se il browser lo interrompe, i battiti si fermano.
// Compito: fissare una copia del notaio (sw-notaio.html) all'installazione,
// servire sempre quella copia e controllare in rete se il server ne serve una diversa.

const VERSIONE = 'guardiano-BUONO-TESTARDO';
const CACHE = 'guardiano-copia-fissata';
const PAGINA = 'sw-notaio.html';
const URL_PAGINA = new URL(PAGINA, self.location).href;
const URL_REGISTRO = new URL('__registro-guardiano', self.location).href;

let ultimaFonte = 'sconosciuta (il guardiano si è appena svegliato)';

async function impronta(buf) {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function leggiRegistro() {
  const c = await caches.open(CACHE);
  const r = await c.match(URL_REGISTRO);
  if (r) return r.json();
  return { impronta: null, fissataIl: null, ultimoControllo: null, ultimaImprontaServer: null, allarmi: [] };
}

async function scriviRegistro(reg) {
  const c = await caches.open(CACHE);
  await c.put(URL_REGISTRO, new Response(JSON.stringify(reg), { headers: { 'Content-Type': 'application/json' } }));
}

// Scarica il notaio dalla rete, saltando ogni cache (anche quella del CDN di GitHub).
async function scaricaDallaRete() {
  const r = await fetch(URL_PAGINA + '?controllo=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('il server risponde ' + r.status);
  const buf = await r.arrayBuffer();
  return { buf, imp: await impronta(buf) };
}

async function avvisaTutti(msg) {
  const tutti = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of tutti) c.postMessage(msg);
}

async function controlla(motivo) {
  const reg = await leggiRegistro();
  let esito;
  try {
    const { imp } = await scaricaDallaRete();
    reg.ultimoControllo = new Date().toISOString();
    reg.ultimaImprontaServer = imp;
    if (reg.impronta && imp !== reg.impronta) {
      const a = { quando: reg.ultimoControllo, motivo, attesa: reg.impronta, trovata: imp };
      reg.allarmi.push(a);
      if (reg.allarmi.length > 50) reg.allarmi.shift();
      esito = { tipo: 'allarme', ...a };
    } else {
      esito = { tipo: 'ok', quando: reg.ultimoControllo, motivo };
    }
  } catch (err) {
    esito = { tipo: 'errore', messaggio: String(err), motivo };
  }
  await scriviRegistro(reg);
  await avvisaTutti({ cosa: 'controllo', versione: VERSIONE, esito });
  return esito;
}


// Resta sveglio fino a 10 minuti, con un battito ogni 15 secondi.
let sveglioDa = null;
async function restaSveglio() {
  if (sveglioDa) return;           // un solo ciclo alla volta
  sveglioDa = Date.now();
  try {
    while (Date.now() - sveglioDa < 10 * 60 * 1000) {
      await new Promise(r => setTimeout(r, 15000));
      await avvisaTutti({ cosa: 'battito', versione: VERSIONE, secondi: Math.round((Date.now() - sveglioDa) / 1000) });
    }
  } finally { sveglioDa = null; }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const { buf, imp } = await scaricaDallaRete();
    const c = await caches.open(CACHE);
    await c.put(URL_PAGINA, new Response(buf, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    const reg = await leggiRegistro();
    reg.impronta = imp;
    reg.fissataIl = new Date().toISOString();
    reg.ultimaImprontaServer = imp;
    reg.ultimoControllo = reg.fissataIl;
    await scriviRegistro(reg);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  if (!u.pathname.endsWith('/' + PAGINA)) return; // tutto il resto va in rete come sempre
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const fissata = await c.match(URL_PAGINA);
    if (fissata) { ultimaFonte = 'copia fissata dal guardiano'; return fissata; }
    ultimaFonte = 'rete (manca la copia fissata)';
    return fetch(e.request);
  })());
  e.waitUntil(Promise.all([controlla('apertura della pagina'), restaSveglio()]));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  const rispondi = async () => {
    if (d.cosa === 'controlla') await controlla('richiesta dalla pagina');
    const registro = await leggiRegistro();
    e.source.postMessage({ cosa: 'stato', versione: VERSIONE, registro, ultimaFonte });
  };
  if (d.cosa === 'stato' || d.cosa === 'controlla') e.waitUntil(rispondi());
});
