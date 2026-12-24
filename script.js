(function () {
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };

  // Theme: light by default, remembered once changed
  var theme = $('theme');
  function label() { theme.textContent = root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'; }
  theme.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    label();
  });
  label();

  if (root.classList.contains('motion')) {
    // Big numbers count up the first time they are seen
    var count = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        count.unobserve(e.target);
        var el = e.target, m = el.dataset.full.match(/^(\D*)([\d.]+)(.*)$/), places = (m[2].split('.')[1] || '').length, t0;
        requestAnimationFrame(function tick(t) {
          t0 = t0 || t;
          var p = Math.min((t - t0) / 1100, 1);
          el.textContent = p < 1 ? m[1] + (m[2] * (1 - Math.pow(1 - p, 4))).toFixed(places) + m[3] : el.dataset.full;
          if (p < 1) requestAnimationFrame(tick);
        });
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('.figure').forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.dataset.full = el.textContent;
      el.textContent = el.textContent.replace(/[\d.]+/, '0');
      count.observe(el);
    });
  }

  // Play each drawing once, when most of it is on screen
  if (root.classList.contains('motion')) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('[data-anim]').forEach(function (el) { seen.observe(el); });
  }

  // Bot demo
  var calls = {
    bring: ['What do I have to bring?', 'A photo ID and proof of address. Want the full list by text?', 'People ask this in endless ways, so AI writes the reply, using only approved pages.'],
    mumble: ['Uh, the thing with the, um…', 'Sorry, I missed that. You can say “appointment” or “documents”.', 'Repeating an open question rarely helps, so the bot offers fewer, clearer choices.'],
    person: ['Just let me talk to someone.', 'Of course. I’ll pass along what you’ve told me.', 'The bot doesn’t argue, and the caller never has to start over.']
  };
  function line(kind, text, delay) {
    var p = document.createElement('p'), s = document.createElement('span');
    p.className = kind + ' fresh';
    p.style.setProperty('--d', delay + 'ms');
    s.className = 'sr'; s.textContent = kind === 'bot' ? 'Bot: ' : 'Caller: ';
    p.append(s, text);
    return p;
  }
  var buttons = document.querySelectorAll('[data-call]');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var c = calls[b.dataset.call];
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $('transcript').replaceChildren(line('caller', c[0], 0), line('bot', c[1], 240));
      $('why').textContent = c[2];
    });
  });

  // Copy email
  $('copy').addEventListener('click', function () {
    var btn = this;
    function done(msg) {
      btn.textContent = msg; $('copied').textContent = msg;
      setTimeout(function () { btn.textContent = 'Copy email address'; $('copied').textContent = ''; }, 2200);
    }
    if (!navigator.clipboard) return done('Select it above');
    navigator.clipboard.writeText('josephdevito0326@gmail.com').then(function () { done('Email copied'); }, function () { done('Select it above'); });
  });
})();
