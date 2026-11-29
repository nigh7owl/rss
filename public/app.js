// Umschalter Automatisch → Hell → Dunkel (Paletten-Symbol in der Kopfzeile)
(function () {
  var NAMES = { auto: 'Automatisch', light: 'Hell', dark: 'Dunkel' };
  var NEXT = { auto: 'light', light: 'dark', dark: 'auto' };
  var root = document.documentElement;
  var button = document.querySelector('[data-mode-toggle]');
  if (!button) return;
  var current = function () { return root.dataset.mode || 'auto'; };
  var label = function () {
    var text = 'Darstellung: ' + NAMES[current()] + ' (klicken für ' + NAMES[NEXT[current()]] + ')';
    button.title = text;
    button.setAttribute('aria-label', text);
  };
  button.addEventListener('click', function () {
    var mode = NEXT[current()];
    if (mode === 'auto') delete root.dataset.mode;
    else root.dataset.mode = mode;
    try {
      if (mode === 'auto') localStorage.removeItem('rss-mode');
      else localStorage.setItem('rss-mode', mode);
    } catch (e) {}
    label();
  });
  label();
})();

// Umschalter der Tagesseite: „Nach Feeds“/„Nach Uhrzeit“ und „Kompakt“/„Mit Kurztext“ (im Browser gemerkt)
(function () {
  var DEFAULTS = { view: 'feeds', text: 'kompakt' };
  var root = document.documentElement;
  var buttons = document.querySelectorAll('[data-set]');
  var sync = function () {
    buttons.forEach(function (b) {
      var parts = b.dataset.set.split(':');
      b.setAttribute('aria-pressed', String((root.dataset[parts[0]] || DEFAULTS[parts[0]]) === parts[1]));
    });
  };
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.set.split(':');
      if (parts[1] === DEFAULTS[parts[0]]) delete root.dataset[parts[0]];
      else root.dataset[parts[0]] = parts[1];
      try {
        if (parts[1] === DEFAULTS[parts[0]]) localStorage.removeItem('rss-' + parts[0]);
        else localStorage.setItem('rss-' + parts[0], parts[1]);
      } catch (e) {}
      sync();
    });
  });
  sync();
})();
