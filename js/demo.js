/* "Try sample photos": loads the bundled synthetic demo set (demo/index.json) so the app can be explored without your own files. */
(function () {
  'use strict';
  function boot() {
    var btn = document.getElementById('demoBtn');
    if (!btn) return;
    btn.addEventListener('click', async function () {
      btn.disabled = true;
      try {
        var names = await (await fetch('demo/index.json', { cache: 'no-cache' })).json();
        var base = Date.UTC(2026, 3, 14);
        var files = await Promise.all(names.map(async function (n, i) {
          var blob = await (await fetch('demo/' + encodeURIComponent(n))).blob();
          return new File([blob], n, { type: 'image/jpeg', lastModified: base + i * 1000 });
        }));
        window.MP.ingest(files, 'original');
      } catch (e) {
        if (window.MP && MP.toast) MP.toast('Could not load the sample photos', 'err');
      } finally { btn.disabled = false; }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
