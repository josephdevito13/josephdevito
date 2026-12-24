// The opening. The portrait lands first, then each click, tap or swipe turns to a place in Iceland:
// a cutout of Joseph, a photo of the place, and weather that reacts to the pointer.
(function () {
  var root = document.documentElement, hero = document.getElementById('top');
  var stage = document.getElementById('stage'), portrait = document.getElementById('portrait');
  var motion = root.classList.contains('motion');
  var img = 'assets/img/', small = matchMedia('(max-width:820px)');

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    e.className = cls;
    if (tag === 'img') e.alt = '';
    if (parent) parent.append(e);
    return e;
  }

  var shots = [
    { place: 'Cyber 9/12, Atlantic Council' },
    { id: 'canyon', place: 'Múlagljúfur, Iceland' },
    { id: 'skogafoss', place: 'Skógafoss, Iceland' },
    { id: 'glacier', place: 'Jökulsárlón, Iceland' },
    { id: 'kirkjufell', place: 'Kirkjufell, Iceland' }
  ];
  shots[0].me = portrait.querySelector('.main');
  shots.slice(1).forEach(function (s) {
    s.scene = el('div', 'scene scene-' + s.id);
    s.scene.setAttribute('aria-hidden', 'true');
    s.land = el('img', 'land', s.scene);
    s.me = el('img', 'me me-' + s.id + ' off', portrait);
  });
  shots[2].bow = el('div', 'rainbow', shots[2].scene);
  shots[4].aurora = el('img', 'aurora night', shots[4].scene);
  shots[4].night = el('img', 'night', shots[4].scene);
  hero.prepend.apply(hero, shots.slice(1).map(function (s) { return s.scene; }));
  var berg = el('img', 'iceberg', hero);

  // Scene photos wait until the page itself has loaded
  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    var m = small.matches ? '-m' : '';
    shots.slice(1).forEach(function (s) {
      s.land.src = img + 'bg-' + s.id + m + '.webp';
      s.me.src = img + 'me-' + s.id + '.webp';
    });
    shots[4].aurora.src = img + 'aurora.webp';
    shots[4].night.src = img + 'bg-kirkjufell' + m + '-night.webp';
    berg.src = img + 'iceberg.webp';
  }

  function edge() { hero.style.setProperty('--edge', hero.clientWidth - stage.offsetLeft - stage.offsetWidth + 'px'); }
  addEventListener('resize', edge);
  edge();

  // Control
  var now = 0, flip = el('button', 'flip'), says = el('p', 'sr');
  flip.type = 'button';
  flip.innerHTML = '<span class="tag"><span class="sr">Next picture. </span><span class="place">Tap or swipe</span><span class="dots" aria-hidden="true">' +
    shots.map(function (s, i) { return '<i' + (i ? '' : ' class="is"') + '></i>'; }).join('') + '</span></span>';
  says.setAttribute('role', 'status');

  function turn(step, from) {
    load();
    var old = shots[now];
    now = (now + step + shots.length) % shots.length;
    var next = shots[now];
    shots.forEach(function (s) {
      if (s !== old && s !== next) s.me.classList.add('off');
      if (s.scene) s.scene.classList.toggle('is', s === next);
    });
    next.me.classList.remove('off');
    if (motion) {
      var ease = 'cubic-bezier(.23,1,.32,1)';
      old.me.animate([{ translate: from + 'px', opacity: 1 }, { translate: -step * 160 + 'px', opacity: 0 }], { duration: 200, easing: ease })
        .onfinish = function () { if (shots[now] !== old) old.me.classList.add('off'); };
      next.me.animate([{ translate: step * 200 + 'px', opacity: 0 }, { translate: '0px', opacity: 1 }], { duration: 600, easing: ease });
      if (next.scene) next.scene.animate([{ transform: 'translateX(' + step * 5 + '%) scale(1.1)' }, { transform: 'none' }], { duration: 900, easing: ease });
      if (next.aurora) {
        // Day turns to night on arrival
        [next.aurora, next.night].forEach(function (n) { n.animate([{ opacity: 0 }, { opacity: 0, offset: .25 }, {}], { duration: 2400, easing: 'ease-in-out' }); });
        next.aurora.getAnimations().forEach(function (a) { if (a.animationName === 'sway') { a.cancel(); a.play(); } });
      }
      weather.start(next.id);
    } else old.me.classList.add('off');
    hero.dataset.shot = now;
    flip.querySelector('.place').textContent = says.textContent = next.place;
    flip.querySelectorAll('i').forEach(function (d, i) { d.className = i === now ? 'is' : ''; });
  }

  // Swipe anywhere on the opening by touch, or drag the picture with a mouse
  var startX = null, dx = 0, swiped = false;
  hero.addEventListener('pointerdown', function (e) {
    swiped = false;
    if (!flip.isConnected || !e.isPrimary || e.target.closest('a') || (e.pointerType === 'mouse' && !flip.contains(e.target))) return;
    startX = e.clientX; dx = 0;
  });
  hero.addEventListener('pointermove', function (e) {
    if (startX === null) return;
    dx = e.clientX - startX;
    if (Math.abs(dx) > 8) {
      hero.setPointerCapture(e.pointerId);
      shots[now].me.style.translate = dx * .6 + 'px';
    }
  });
  function release(e) {
    if (startX === null) return;
    startX = null;
    var me = shots[now].me;
    me.style.translate = '';
    if (Math.abs(dx) <= 8) return;
    swiped = true;
    if (e.type === 'pointerup' && Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1, dx * .6);
    else if (motion) me.animate([{ translate: dx * .6 + 'px' }, { translate: '0px' }], { duration: 240, easing: 'ease-out' });
  }
  hero.addEventListener('pointerup', release);
  hero.addEventListener('pointercancel', release);
  flip.addEventListener('click', function (e) {
    if (swiped && e.detail) return;
    turn(1, 0);
  });
  function open() {
    stage.append(flip, says);
    if (document.readyState === 'complete') load(); else addEventListener('load', load);
  }

  // Weather: mist, spray and ripples on one canvas. It settles a few seconds after the last movement.
  var weather = (function () {
    var cv = el('canvas', 'fx'), g = cv.getContext('2d');
    cv.setAttribute('aria-hidden', 'true');
    var W, H, kind, until = 0, frame = 0, last = 0, wind = 0, px = -999, py = -999, lastRipple = [0, 0];
    var mist = [], drops = [], rings = [];
    var puff = document.createElement('canvas');
    puff.width = puff.height = 128;
    var pg = puff.getContext('2d'), grad = pg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(238,246,248,.5)'); grad.addColorStop(.5, 'rgba(238,246,248,.2)'); grad.addColorStop(1, 'rgba(238,246,248,0)');
    pg.fillStyle = grad; pg.fillRect(0, 0, 128, 128);
    var rnd = function (a, b) { return a + Math.random() * (b - a); };

    function size() {
      W = hero.clientWidth; H = hero.clientHeight;
      var d = Math.min(devicePixelRatio || 1, 1.5);
      cv.width = W * d; cv.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    }
    function seed() {
      mist = []; drops = []; rings = [];
      var i, left = small.matches ? 0 : W * .45;
      if (kind === 'canyon') for (i = 0; i < 16; i++) mist.push({ x: small.matches ? rnd(-.1, 1.1) * W : rnd(.4, 1.1) * W, y: rnd(small.matches ? .82 : .7, 1.02) * H, r: rnd(.16, .3) * Math.max(W, 700), v: rnd(10, 34), a: rnd(.35, .75) });
      if (kind === 'skogafoss') {
        for (i = 0; i < 12; i++) mist.push({ x: rnd(left, W * 1.05), y: rnd(.74, 1.02) * H, r: rnd(.14, .26) * Math.max(W, 700), v: rnd(-26, 14), a: rnd(.4, .8) });
        for (i = 0; i < 130; i++) drops.push({ x: rnd(left, W), y: rnd(0, H), v: rnd(240, 620), l: rnd(5, 16), a: rnd(.2, .65) });
      }
      if (kind === 'glacier') for (i = 0; i < 3; i++) rings.push({ x: rnd(.04, .3) * W, y: rnd(.8, .92) * H, t: -i * .5 });
    }
    function draw(t) {
      frame = 0;
      var dt = Math.min((t - last) / 1000, .05), calm = Math.max(0, Math.min((until - t) / 1500, 1));
      last = t;
      wind *= 1 - dt * 1.5;
      g.clearRect(0, 0, W, H);
      mist.forEach(function (m) {
        var dx = m.x - px, dy = m.y - py, d = Math.hypot(dx, dy) || 1, near = Math.max(0, 1 - d / 320);
        m.x += (m.v * calm + wind * .25 + dx / d * near * 420) * dt;
        if (m.x - m.r > W) m.x = small.matches ? -m.r : W * .4;
        if (m.x < (small.matches ? -m.r : W * .36)) m.x = W + m.r;
        g.globalAlpha = m.a * (1 - near * .7);
        g.drawImage(puff, m.x - m.r, m.y - m.r * .55, m.r * 2, m.r * 1.1);
      });
      g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.lineCap = 'round';
      drops.forEach(function (p) {
        p.y += p.v * calm * dt; p.x += wind * calm * dt;
        if (p.y > H) { p.y = -20; p.x = rnd(small.matches ? 0 : W * .45, W); }
        g.globalAlpha = p.a * calm * Math.min(1, Math.max(0, p.y / H * 2.5 - .3));
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - wind * .02, p.y - p.l); g.stroke();
      });
      rings = rings.filter(function (r) { return (r.t += dt) < 1.8; });
      rings.forEach(function (r) {
        if (r.t < 0) return;
        for (var k = 0; k < 2; k++) {
          var q = r.t - k * .25;
          if (q <= 0) continue;
          g.globalAlpha = .55 * (1 - r.t / 1.8);
          g.beginPath(); g.ellipse(r.x, r.y, q * 90, q * 22, 0, 0, 7); g.stroke();
        }
      });
      g.globalAlpha = 1;
      if (t < until) frame = requestAnimationFrame(draw);
    }
    function wake() {
      until = performance.now() + 4500;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
    }
    return {
      start: function (id) {
        kind = id;
        if (!cv.isConnected) hero.insertBefore(cv, berg);
        size(); seed(); wake();
      },
      move: function (x, y, vx) {
        if (!kind) return;
        px = x; py = y;
        wind = Math.max(-500, Math.min(500, wind + vx * 6));
        if (kind === 'glacier' && y > H * .8 && Math.hypot(x - lastRipple[0], y - lastRipple[1]) > 70) {
          rings.push({ x: x, y: y, t: 0 }); lastRipple = [x, y];
        }
        wake();
      },
      size: function () { if (kind) { size(); seed(); wake(); } }
    };
  })();

  if (!motion) { open(); return; }

  var width = innerWidth;
  addEventListener('resize', function () { if (innerWidth !== width) { width = innerWidth; weather.size(); } });

  hero.addEventListener('pointermove', function (e) {
    var b = hero.getBoundingClientRect();
    weather.move(e.clientX - b.left, e.clientY - b.top, e.movementX || 0);
    if (e.pointerType !== 'mouse') return;
    var mx = e.clientX / innerWidth * 2 - 1;
    root.style.setProperty('--mx', mx.toFixed(3));
    root.style.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3));
    // Kirkjufell: day on the left, northern lights on the right
    hero.style.setProperty('--night', Math.max(0, Math.min(1, .75 + mx * 1.1)).toFixed(3));
  });

  // Opening: three quick cards, then the portrait. Slow connections skip straight to the portrait.
  var cards = ['canyon', 'skogafoss', 'kirkjufell'].map(function (id) {
    var c = el('img', 'card off', portrait);
    c.src = img + 'card-' + id + '.webp';
    return c;
  });
  function land() { portrait.classList.add('landed'); setTimeout(open, 700); }
  var late = new Promise(function (ok, no) { setTimeout(no, 1400); });
  var ready = Promise.all(cards.concat(shots[0].me).map(function (c) { return c.decode(); }));
  Promise.race([ready, late]).then(function () {
    cards.forEach(function (c, i) {
      setTimeout(function () { c.classList.remove('off'); c.classList.add('quick'); }, 250 + i * 380);
      setTimeout(function () { c.remove(); }, 250 + (i + 1) * 380);
    });
    setTimeout(land, 250 + cards.length * 380);
  }, function () { cards.forEach(function (c) { c.remove(); }); land(); });
})();
