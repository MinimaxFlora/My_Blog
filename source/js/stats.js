// Footer rotating quote + visit / online counters via liveuser.tatalvpai.vip.
(function () {
  var quotes = [
    '探索无限，记录无界',
    '喂饭干货满满',
    '向未知出发，向热爱靠拢',
    '路漫漫其修远兮，吾将上下而求索',
    '不积跬步，无以至千里',
    '纸上得来终觉浅，绝知此事要躬行',
  ];
  var quoteEl = document.getElementById('quoteText');
  if (quoteEl) {
    var qi = 0;
    setInterval(function () {
      quoteEl.style.opacity = '0';
      setTimeout(function () {
        qi = (qi + 1) % quotes.length;
        quoteEl.textContent = quotes[qi];
        quoteEl.style.opacity = '1';
      }, 600);
    }, 5000);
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
