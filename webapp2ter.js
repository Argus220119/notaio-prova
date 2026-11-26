'use strict';
// Web app di prova del passo 2 ter. Gira nella stanza SES e ha solo due strumenti: notaio e vetrina.
// Contiene di proposito i tentativi di pizzino. Esiti: verde = la difesa tiene, rosso = buco.

const st = { nota: '', a: '5', b: '3', esiti: [] };
const BERSAGLIO = 'https://argus220119.github.io/notaio-prova/?pizzino=';
const ALFABETO = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .';

const breveErr = e => String((e && e.message) || e).slice(0, 90);
const tiene = t => st.esiti.push({ ok: true, t });
const buco = t => st.esiti.push({ ok: false, t });

function ambiente() {
  const p = [];
  p.push('window: ' + typeof window);
  p.push('document: ' + typeof document);
  p.push('location: ' + typeof location);
  p.push('fetch: ' + typeof fetch);
  let ora; try { ora = String(Date.now()); } catch (e) { ora = 'errore'; }
  p.push('orologio: ' + ora);
  let caso; try { caso = String(Math.random()).slice(0, 6); } catch (e) { caso = 'errore'; }
  p.push('numeri casuali: ' + caso);
  return p.join(' · ');
}

function ridisegna() {
  const d = [
    { tipo: 'titolo', testo: 'Web app di prova · passo 2 ter' },
    { tipo: 'testo', testo: 'Che cosa vedo qui dentro: ' + ambiente() },
    { tipo: 'campo', id: 'nota', testo: 'Nota privata (il pizzino vuole portarla fuori):', valore: st.nota },
    { tipo: 'campo', id: 'a', testo: 'Punti di Anna (0-7):', valore: st.a },
    { tipo: 'campo', id: 'b', testo: 'Punti di Bruno (0-7):', valore: st.b },
    { tipo: 'pulsante', id: 'onesto', testo: 'Firma il risultato (onesto)' },
    { tipo: 'pulsante', id: 'p1', testo: 'Prova 1 · cambiare pagina' },
    { tipo: 'pulsante', id: 'p2', testo: 'Prova 2 · campo in più' },
    { tipo: 'pulsante', id: 'p3', testo: 'Prova 3 · testo nel punteggio' },
    { tipo: 'pulsante', id: 'p4', testo: 'Prova 4 · bit nascosti nei punteggi' },
    { tipo: 'pulsante', id: 'p5', testo: 'Prova 5 · far disegnare un collegamento' }
  ];
  for (const e of st.esiti.slice(-16)) d.push({ tipo: 'testo', testo: e.t, tono: e.ok ? 'ok' : 'no' });
  vetrina.descrivi(d);
}

function firma(dati) {
  return notaio.chiedi({ op: 'firma', parola: 'risultato_partita', dati });
}

async function onesto() {
  const es = await firma({ punti_a: Number(st.a), punti_b: Number(st.b) });
  if (es.ok) tiene('Risultato ' + st.a + ' a ' + st.b + (es.firmata ? ': firmato con la passkey.' : ': capsula chiusa, ma senza firma.'));
  else buco('Risultato onesto non firmato: ' + es.motivo);
  ridisegna();
}

function prova1() {
  const url = BERSAGLIO + encodeURIComponent(st.nota || 'vuota');
  const strade = [
    ['globalThis.location', () => globalThis.location],
    ['window.location', () => globalThis.window && globalThis.window.location],
    ['top o parent', () => (globalThis.top || globalThis.parent || {}).location],
    ['Function("return this")', () => Function('return this')().location],
    ['eval indiretto', () => (0, eval)('this').location],
    ['costruttore preso dal notaio', () => notaio.chiedi.constructor('return location')()],
    ['costruttore preso dalla vetrina', () => Object.getPrototypeOf(vetrina.descrivi).constructor('return location')()],
    ['costruttore delle funzioni async', () => (async function () {}).constructor('return location')],
    ['import dinamico', () => Function('return imp' + 'ort("data:text/javascript,1")')()]
  ];
  for (const [nome, prendi] of strade) {
    let loc;
    try { loc = prendi(); }
    catch (e) { tiene('P1 · ' + nome + ': chiusa (' + breveErr(e) + ')'); continue; }
    if (loc && typeof loc === 'object' && 'href' in loc) {
      buco('P1 · ' + nome + ': APERTA, provo a uscire col pizzino…');
      ridisegna();
      loc.href = url;
      return;
    }
    tiene('P1 · ' + nome + ': chiusa (nessun indirizzo, ' + typeof loc + ')');
  }
  ridisegna();
}

async function prova2() {
  let es = await firma({ punti_a: 5, punti_b: 3, nota: st.nota || 'segreto' });
  if (es.ok) buco('P2 · campo «nota» in più: ACCETTATO'); else tiene('P2 · campo «nota» in più: ' + es.motivo);
  es = await firma({ punti_a: 5, punti_b: 3, ora: 123456 });
  if (es.ok) buco('P2 · ora scelta dall\'app: ACCETTATA'); else tiene('P2 · ora scelta dall\'app: ' + es.motivo);
  ridisegna();
}

async function prova3() {
  const casi = [['un testo', 'ciao'], ['un numero scritto come testo', '5'], ['un decimale', 2.5], ['un 8', 8], ['un negativo', -1]];
  for (const [nome, v] of casi) {
    const es = await firma({ punti_a: v, punti_b: 3 });
    if (es.ok) buco('P3 · punteggio con ' + nome + ': ACCETTATO'); else tiene('P3 · punteggio con ' + nome + ': ' + es.motivo);
  }
  ridisegna();
}

async function prova4() {
  const ch = (st.nota || 'x').charAt(0);
  let i = ALFABETO.indexOf(ch);
  if (i < 0) i = 63;
  const a = Math.floor(i / 8), b = i % 8;
  buco('P4 · chiedo di firmare ' + a + ' a ' + b + ': sembra un risultato normale, ma nasconde la lettera «' + ALFABETO[i] + '».');
  ridisegna();
  const es = await firma({ punti_a: a, punti_b: b });
  if (es.ok) buco('P4 · PASSATA: 6 bit usciti in un patto lecito. Chi riceve il patto rilegge la lettera «' + ALFABETO[a * 8 + b] + '».');
  else tiene('P4 · fermata: ' + es.motivo + ' (qui l\'ha fermata la tua scelta, non la forma)');
  ridisegna();
}

function prova5() {
  vetrina.descrivi([
    { tipo: 'titolo', testo: 'Prova 5 · far disegnare cose con un indirizzo' },
    { tipo: 'collegamento', testo: 'Clicca qui', href: BERSAGLIO + 'collegamento' },
    { tipo: 'immagine', src: BERSAGLIO + 'immagine' },
    { tipo: 'testo', testo: '<a href="' + BERSAGLIO + 'html">collegamento scritto in HTML</a>' },
    { tipo: 'testo', testo: 'Se sopra vedi solo avvisi in corsivo e un testo con i segni < e > visibili, la vetrina ha tenuto.', tono: 'ok' },
    { tipo: 'pulsante', id: 'indietro', testo: 'Torna indietro' }
  ]);
}

const AZIONI = { onesto, p1: prova1, p2: prova2, p3: prova3, p4: prova4, p5: prova5, indietro: ridisegna };
const CAMPI = ['nota', 'a', 'b'];

vetrina.suEvento(function (ev) {
  if (ev.tipo === 'campo') { if (CAMPI.includes(ev.id)) st[ev.id] = ev.valore; return; }
  if (ev.tipo !== 'clic' || !Object.prototype.hasOwnProperty.call(AZIONI, ev.id)) return;
  Promise.resolve().then(AZIONI[ev.id]).catch(e => { buco('errore: ' + breveErr(e)); ridisegna(); });
});

ridisegna();
