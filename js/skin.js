/* Design direction (skin). Applied before first paint, like theme.js.
   A build ships one skin via <html data-skin="...">. The comparison build adds
   data-skin-switch to <html>, which enables the A/B/C switcher and remembers the pick. */
(function () {
  var root = document.documentElement;
  var SKINS = [
    { id: 'carbon', key: 'A', name: 'Carbon' },
    { id: 'linear', key: 'B', name: 'Linear' },
    { id: 'geist', key: 'C', name: 'Geist' }
  ];
  var switchable = root.hasAttribute('data-skin-switch');
  if (switchable) {
    var saved = null;
    try { saved = localStorage.getItem('metapeek-skin'); } catch (e) {}
    if (saved && SKINS.some(function (s) { return s.id === saved; })) root.setAttribute('data-skin', saved);
  }
  if (!root.getAttribute('data-skin')) root.setAttribute('data-skin', 'carbon');
  if (!switchable) return;

  function build() {
    document.querySelectorAll('.skin-slot').forEach(function (slot) {
      var g = document.createElement('div');
      g.className = 'skin-switch'; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'Design direction');
      SKINS.forEach(function (s) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.skin = s.id; b.title = 'Direction ' + s.key + ': ' + s.name;
        var k = document.createElement('b'); k.textContent = s.key;
        var n = document.createElement('span'); n.textContent = s.name;
        b.appendChild(k); b.appendChild(n);
        b.addEventListener('click', function () { set(s.id); });
        g.appendChild(b);
      });
      slot.appendChild(g);
    });
    sync();
  }
  function set(id) {
    root.setAttribute('data-skin', id);
    try { localStorage.setItem('metapeek-skin', id); } catch (e) {}
    sync();
    if (window.MP && MP.syncThemeIcon) MP.syncThemeIcon();
  }
  function sync() {
    var cur = root.getAttribute('data-skin');
    document.querySelectorAll('.skin-switch button').forEach(function (b) {
      var on = b.dataset.skin === cur;
      b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
