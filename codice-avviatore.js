// Codice di prova per l'avviatore locale (Tessel, prova del 27/11).
// Questo file sta sul sito; l'avviatore lo scarica, ne verifica la firma e solo allora lo esegue.
(function () {
  var box = document.getElementById('esito-codice');
  box.className = 'ok';
  box.textContent = 'Codice BUONO in esecuzione: firma dell\'autore verificata dall\'avviatore. Versione 1.';
})();
