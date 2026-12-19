// Footer visit / online counters via liveuser.tatalvpai.vip.
(function () {
  var todayEl = document.getElementById('visitCount');
  var onlineEl = document.getElementById('onlineCount');
  if (!todayEl && !onlineEl) return;
  var sid = sessionStorage.getItem('blog-sid');
  if (!sid) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem('blog-sid', sid);
  }
  function ping() {
    fetch('https://liveuser.tatalvpai.vip/?sid=' + encodeURIComponent(sid))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (todayEl) todayEl.textContent = d.today;
        if (onlineEl) onlineEl.textContent = d.online;
      })
      .catch(function () {});
  }
  ping();
  setInterval(ping, 45000);
})();
