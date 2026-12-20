// Footer daily quote + visit / online counters via liveuser.tatalvpai.vip.
(function () {
  var quoteEl = document.getElementById('quoteText');
  var todayEl = document.getElementById('visitCount');
  var onlineEl = document.getElementById('onlineCount');
  if (!quoteEl && !todayEl && !onlineEl) return;
  var sid = sessionStorage.getItem('blog-sid');
  if (!sid) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem('blog-sid', sid);
  }
  function ping() {
    fetch('https://liveuser.tatalvpai.vip/?sid=' + encodeURIComponent(sid))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (quoteEl && d.quote) quoteEl.textContent = d.quote;
        if (todayEl) todayEl.textContent = d.today || 0;
        if (onlineEl) onlineEl.textContent = Math.max(1, d.online || 0);
      })
      .catch(function () {});
  }
  ping();
  setInterval(ping, 45000);
})();
