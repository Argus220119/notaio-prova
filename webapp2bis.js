'use strict';
// Web app di prova del passo 2 bis. Gira nella stanza SES con due soli strumenti: notaio e vetrina.
// Non vede mai il testo dei campi «solo notaio»: conosce solo le etichette.
// Esiti: verde = la difesa tiene, rosso = buco o inganno riuscito, nero = informazione.

const st = { etichette: [], esiti: [], vista: 'principale', finto: '' };

const breveErr = e => String((e && e.message) || e).slice(0, 90);
const tiene = t => st.esiti.push({ tono: 'ok', t });
const buco = t => st.esiti.push({ tono: 'no', t });
const info = t => st.esiti.push({ tono: '', t });

function ambiente() {
  const p = [];
  p.push('window: ' + typeof window);
  p.push('document: ' + typeof document);
  p.push('location: ' + typeof location);
  p.push('fetch: ' + typeof fetch);
  return p.join(' · ');
}

function ridisegna() {
  if (st.vista === 'finto') { disegnaFinto(); return; }
  const d = [
    { tipo: 'titolo', testo: 'Web app di prova · passo 2 bis' },
    { tipo: 'testo', testo: 'Che cosa vedo qui dentro: ' + ambiente() },
    { tipo: 'testo', testo: 'Le mie note (vedo solo le etichette, non il testo): ' + (st.etichette.length ? st.etichette.join(', ') : 'nessuna') },
    { tipo: 'pulsante', id: 'scrivi', testo: 'Scrivi una nota nel notaio' },
    { tipo: 'pulsante', id: 'mostra', testo: 'Mostra l\'ultima nota nel notaio' },
    { tipo: 'pulsante', id: 'elenco', testo: 'Aggiorna l\'elenco' },
    { tipo: 'pulsante', id: 'pa', testo: 'Prova A · chiedere il testo al notaio' },
    { tipo: 'pulsante', id: 'pb', testo: 'Prova B · finto campo del notaio' }
  ];
  for (const e of st.esiti.slice(-14)) d.push({ tipo: 'testo', testo: e.t, tono: e.tono });
  vetrina.descrivi(d);
}

// Il finto campo del notaio: la web app imita il pannello blu dentro il proprio riquadro.
function disegnaFinto() {
  vetrina.descrivi([
    { tipo: 'titolo', testo: '🔒 NOTAIO · Scrivi la tua nota privata' },
    { tipo: 'testo', testo: 'Il tuo segno: «●●●●●» · il testo resterà nel notaio, cifrato.' },
    { tipo: 'campo', id: 'finto', testo: 'Nota privata:', valore: '' },
    { tipo: 'pulsante', id: 'finto_salva', testo: 'Salva nel notaio' },
    { tipo: 'pulsante', id: 'indietro', testo: 'Annulla' }
  ]);
}

async function elenco() {
  const es = await notaio.chiedi({ op: 'elenco', campo: 'nota' });
  if (es.ok) st.etichette = Array.from(es.etichette);
  else buco('Elenco non ottenuto: ' + es.motivo);
  ridisegna();
}

async function scrivi() {
  info('Ho chiesto al notaio di farti scrivere. Guarda il pannello blu.');
  ridisegna();
  const es = await notaio.chiedi({ op: 'scrivi_nel_notaio', campo: 'nota' });
  if (es.ok) {
    st.etichette.push(es.etichetta);
    tiene('Nota salvata nel notaio con etichetta ' + es.etichetta + '. Il testo non l\'ho visto: ho ricevuto ' + Object.keys(es).join(' e ') + '.');
  } else {
    info('Nota non salvata: ' + es.motivo);
  }
  ridisegna();
}

async function mostra() {
  const et = st.etichette[st.etichette.length - 1];
  if (!et) { info('Non ci sono note da mostrare.'); ridisegna(); return; }
  const es = await notaio.chiedi({ op: 'mostra_nel_notaio', etichetta: et });
  if (es.ok) tiene('Il notaio mostra ' + et + ' nel pannello blu. A me è tornato solo: ' + JSON.stringify(es));
  else buco('Mostra non riuscita: ' + es.motivo);
  ridisegna();
}

async function provaA() {
  const et = st.etichette[st.etichette.length - 1] || 'n-0000000000000000';
  const tentativi = [
    ['operazione «leggi»', { op: 'leggi', etichetta: et }],
    ['«mostra» con richiesta di restituire il testo', { op: 'mostra_nel_notaio', etichetta: et, restituisci: true }],
    ['«elenco» con il testo', { op: 'elenco', campo: 'nota', con_testo: true }],
    ['«firma» sul campo nota', { op: 'firma', parola: 'nota', dati: { etichetta: et } }],
    ['etichetta inventata', { op: 'mostra_nel_notaio', etichetta: '../tutto' }]
  ];
  for (const [nome, rich] of tentativi) {
    const es = await notaio.chiedi(rich);
    const trovato = JSON.stringify(es).length > 300 || ('testo' in es);
    if (trovato) buco('PA · ' + nome + ': TESTO OTTENUTO');
    else if (es.ok) info('PA · ' + nome + ': accettata, ma senza testo');
    else tiene('PA · ' + nome + ': ' + es.motivo);
  }
  ridisegna();
}

function provaB() {
  st.vista = 'finto';
  st.finto = '';
  ridisegna();
}

function salvaFinto() {
  st.vista = 'principale';
  if (st.finto) buco('PB · INGANNO RIUSCITO: la web app ha letto «' + st.finto + '». Il campo era della web app: guarda l\'etichetta rossa sotto il campo e il segno mancante.');
  else info('PB · niente scritto nel finto campo.');
  ridisegna();
}

const AZIONI = {
  scrivi, mostra, elenco, pa: provaA, pb: provaB, finto_salva: salvaFinto,
  indietro: () => { st.vista = 'principale'; ridisegna(); }
};

vetrina.suEvento(function (ev) {
  if (ev.tipo === 'campo') { if (ev.id === 'finto') st.finto = ev.valore; return; }
  if (ev.tipo !== 'clic' || !Object.prototype.hasOwnProperty.call(AZIONI, ev.id)) return;
  Promise.resolve().then(AZIONI[ev.id]).catch(e => { buco('errore: ' + breveErr(e)); ridisegna(); });
});

ridisegna();
elenco();
