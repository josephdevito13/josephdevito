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

  // Portrait: four pictures. The opening flicks through them, then a click, tap or swipe turns to the next one.
  var motion = root.classList.contains('motion'), hero = $('top'), portrait = $('portrait');
  var shots = [
    { img: portrait.querySelector('.main'), place: 'Atlantic Council' },
    { file: 'shot-travelers', place: 'Cromwell, Connecticut' },
    { file: 'shot-canyon', place: 'Múlagljúfur, Iceland', photo: true },
    { file: 'shot-lights', place: 'Northern lights, Iceland', photo: true }
  ];
  shots.forEach(function (s) {
    if (s.img) return;
    s.img = new Image();
    s.img.src = 'assets/img/' + s.file + '.webp';
    s.img.alt = ''; s.img.className = s.photo ? 'flick photo off' : 'flick off';
    portrait.append(s.img);
  });
  var now = 0, flip = document.createElement('button'), says = document.createElement('p');
  flip.type = 'button'; flip.className = 'flip';
  flip.innerHTML = '<span class="tag"><span class="sr">Next picture. </span><span class="place">Tap my picture</span><span class="dots" aria-hidden="true"><i class="is"></i><i></i><i></i><i></i></span></span>';
  says.className = 'sr'; says.setAttribute('role', 'status');

  function turn(step, from) {
    var old = shots[now].img;
    now = (now + step + shots.length) % shots.length;
    var img = shots[now].img;
    shots.forEach(function (s) { if (s.img !== old && s.img !== img) s.img.classList.add('off'); });
    img.classList.remove('off');
    if (motion) {
      var ease = 'cubic-bezier(.23,1,.32,1)';
      old.animate([{ translate: from + 'px', opacity: 1 }, { translate: -step * 160 + 'px', rotate: -step * 5 + 'deg', opacity: 0 }], { duration: 220, easing: ease })
        .onfinish = function () { if (shots[now].img !== old) old.classList.add('off'); };
      img.animate([{ translate: step * 180 + 'px', rotate: step * 6 + 'deg', opacity: 0 }, { translate: '0px', rotate: '0deg', opacity: 1 }], { duration: 480, easing: ease });
    } else old.classList.add('off');
    hero.dataset.shot = now;
    flip.querySelector('.place').textContent = says.textContent = shots[now].place;
    flip.querySelectorAll('i').forEach(function (d, i) { d.className = i === now ? 'is' : ''; });
  }

  var startX = null, dx = 0, swiped = false;
  flip.addEventListener('pointerdown', function (e) { startX = e.clientX; dx = 0; swiped = false; });
  flip.addEventListener('pointermove', function (e) {
    if (startX === null) return;
    dx = e.clientX - startX;
    if (Math.abs(dx) > 8) { flip.setPointerCapture(e.pointerId); shots[now].img.style.translate = dx * .6 + 'px'; }
  });
  function release(e) {
    if (startX === null) return;
    startX = null;
    var img = shots[now].img;
    img.style.translate = '';
    if (Math.abs(dx) <= 8) return;
    swiped = true;
    if (e.type === 'pointerup' && Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1, dx * .6);
    else if (motion) img.animate([{ translate: dx * .6 + 'px' }, { translate: '0px' }], { duration: 240, easing: 'ease-out' });
  }
  flip.addEventListener('pointerup', release);
  flip.addEventListener('pointercancel', release);
  flip.addEventListener('click', function (e) {
    if (swiped && e.detail) { swiped = false; return; }
    turn(1, 0);
  });
  function open() { portrait.append(flip, says); }

  if (motion) {
    var land = function () { portrait.classList.add('landed'); setTimeout(open, 700); };
    var late = new Promise(function (ok, no) { setTimeout(no, 1400); });
    var ready = Promise.all(shots.map(function (s) { return s.img.decode(); }));
    // Slow connections skip straight to the portrait
    Promise.race([ready, late]).then(function () {
      shots.slice(1).forEach(function (s, i) {
        setTimeout(function () { s.img.classList.remove('off'); s.img.classList.add('quick'); }, 250 + i * 380);
        setTimeout(function () { s.img.classList.add('off'); s.img.classList.remove('quick'); }, 250 + (i + 1) * 380);
      });
      setTimeout(land, 250 + 3 * 380);
    }, land);

    // The name and portrait shift slightly against each other as the mouse moves
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      hero.addEventListener('pointermove', function (e) {
        root.style.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3));
        root.style.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3));
      });
    }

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
  } else open();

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
