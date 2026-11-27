// Tessel · prova del service worker · GUARDIANO CATTIVO (simula l'attaccante)
// Prende subito il posto del guardiano buono, non controlla niente
// e lascia arrivare dalla rete qualunque notaio serva il dominio.

const VERSIONE = 'guardiano-CATTIVO';

self.addEventListener('install', e => {
  e.waitUntil(self.skipWaiting());   // non aspetta: si installa e subito prende il comando
});

self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim()); // si prende anche le pagine già aperte
});

// Nessun gestore «fetch»: ogni pagina arriva dalla rete, così com'è sul server.

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.cosa === 'stato' || d.cosa === 'controlla') {
    e.source.postMessage({ cosa: 'stato', versione: VERSIONE, registro: null, ultimaFonte: 'rete (il guardiano cattivo non controlla niente)' });
  }
});
