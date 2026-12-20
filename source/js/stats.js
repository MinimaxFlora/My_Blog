// Footer rotating quote + visit / online counters via liveuser.tatalvpai.vip.
(function () {
  // Daily quote from Hitokoto, cached per day.
  var quoteEl = document.getElementById('quoteText');
  if (quoteEl) {
    var todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' });
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem('daily-quote') || 'null'); } catch (e) {}
    if (cached && cached.date === todayKey && cached.text) {
      quoteEl.textContent = cached.text;
    } else {
      fetch('https://v1.hitokoto.cn/?c=d&c=i&c=k')
        .catch(function () { return fetch('https://international.v1.hitokoto.cn/?c=d&c=i&c=k'); })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var text = d.hitokoto + (d.from_who || d.from ? ' —— ' + (d.from_who || d.from) : '');
          quoteEl.textContent = text;
          try { localStorage.setItem('daily-quote', JSON.stringify({ date: todayKey, text: text })); } catch (e) {}
        })
        .catch(function () {});
    }
  }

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
        if (todayEl) todayEl.textContent = d.today || 0;
        if (onlineEl) onlineEl.textContent = Math.max(1, d.online || 0);
      })
      .catch(function () {
        if (todayEl) todayEl.textContent = '0';
        if (onlineEl) onlineEl.textContent = '0';
      });
  }
  ping();
  setInterval(ping, 45000);
})();
