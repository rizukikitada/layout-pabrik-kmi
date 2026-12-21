// Penghubung halaman web ke server data.
// G kosong  -> pakai server tempat halaman dibuka (Netlify / server WiFi pabrik).
// G berisi  -> pakai Google Apps Script (versi GitHub Pages). Diisi otomatis oleh update-github.js.
(function () {
  var G = 'https://script.google.com/macros/s/AKfycbyJBSEwmPBBbJfFYi_STSoDITXYnaHjCRdEYLypeYYQ5yj1KpnRqTVZkcblPww6BdZR/exec';
  if (!G || G.indexOf('http') !== 0) return;
  var P = '/.netlify/functions/status', asli = window.fetch.bind(window);
  window.fetch = function (u, o) {
    if (typeof u !== 'string' || u.indexOf(P) !== 0) return asli(u, o);
    var q = u.slice(P.length), opt = { method: (o && o.method) || 'GET', redirect: 'follow' };
    if (opt.method === 'POST') { opt.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; opt.body = o.body; }
    return asli(G + q, opt).then(function (r) { return r.text(); }).then(function (t) {
      var j; try { j = JSON.parse(t); } catch (e) { j = { error: 'Server data (Google) tidak menjawab dengan benar', _code: 502 }; }
      var c = j._code || 200; delete j._code;
      return new Response(JSON.stringify(j), { status: c, headers: { 'Content-Type': 'application/json' } });
    });
  };
  window.API_GOOGLE = true;
})();
