// Vor dem ersten Zeichnen: Hell/Dunkel und die Ansicht der Tagesseite setzen (Wahl im Browser gespeichert, wie in Books)
(function () {
  var root = document.documentElement;
  var get = function (key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  };
  var m = get('rss-mode');
  if (m === 'light' || m === 'dark') root.dataset.mode = m;
  if (get('rss-view') === 'zeit') root.dataset.view = 'zeit';
  if (get('rss-text') === 'voll') root.dataset.text = 'voll';
  root.dataset.js = '1'; // Umschalter der Tagesseite nur mit JavaScript zeigen
})();
