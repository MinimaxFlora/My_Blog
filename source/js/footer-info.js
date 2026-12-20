// Footer daily quote + visit / online counters via liveuser.tatalvpai.vip.
// PJAX replaces #body-wrap (including the footer) without re-running this
// script, so re-bind on pjax:complete and render cached values first.
(function () {
  var sid = sessionStorage.getItem('blog-sid');
  if (!sid) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem('blog-sid', sid);
  }

  function render(data) {
    var quoteEl = document.getElementById('quoteText');
    var todayEl = document.getElementById('visitCount');
    var onlineEl = document.getElementById('onlineCount');
    if (quoteEl && data.quote) quoteEl.textContent = data.quote;
    if (todayEl) todayEl.textContent = data.today || 0;
    if (onlineEl) onlineEl.textContent = Math.max(1, data.online || 0);
  }

  function ping() {
    fetch('https://liveuser.tatalvpai.vip/?sid=' + encodeURIComponent(sid))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        try { sessionStorage.setItem('footer-info', JSON.stringify(data)); } catch (e) {}
        render(data);
      })
      .catch(function () {});
  }

  function refresh() {
    try {
      var cached = JSON.parse(sessionStorage.getItem('footer-info') || 'null');
      if (cached) render(cached);
    } catch (e) {}
    ping();
  }

  refresh();
  setInterval(ping, 45000);
  document.addEventListener('pjax:complete', refresh);
})();
