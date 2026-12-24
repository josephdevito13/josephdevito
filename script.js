(function () {
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Theme
  $('theme').addEventListener('click', function () {
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    store.set('theme', root.dataset.theme);
  });

  // Keypad. Number keys can be switched off (WCAG 2.1.4, character key shortcuts).
  var keysOn = store.get('keys') !== 'off';
  var tonesOn = false;
  function bindSwitch(el, on, change) {
    function paint() { el.setAttribute('aria-pressed', on); el.querySelector('span').textContent = on ? 'on' : 'off'; }
    el.addEventListener('click', function () { on = !on; change(on); paint(); });
    paint();
  }
  bindSwitch($('keys-switch'), keysOn, function (v) { keysOn = v; store.set('keys', v ? 'on' : 'off'); });
  bindSwitch($('tone-switch'), tonesOn, function (v) { tonesOn = v; if (v) tone('1'); });

  // Real telephone tone pairs, in hertz
  var pairs = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 0: [941, 1336], '*': [941, 1209] };
  var audio;
  function tone(key) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!tonesOn || !Ctx) return;
    audio = audio || new Ctx();
    audio.resume();
    var now = audio.currentTime, gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
    gain.gain.setValueAtTime(0.06, now + 0.12);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.16);
    gain.connect(audio.destination);
    pairs[key].forEach(function (f) {
      var o = audio.createOscillator();
      o.frequency.value = f; o.connect(gain); o.start(now); o.stop(now + 0.17);
    });
  }

  document.querySelectorAll('.key').forEach(function (key) {
    key.addEventListener('click', function () { tone(key.dataset.key); });
  });

  document.addEventListener('keydown', function (e) {
    if (!keysOn || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === '*') { tone('*'); $('menu').scrollIntoView(); document.querySelector('.key').focus({ preventScroll: true }); return; }
    var key = /^[0-6]$/.test(e.key) && document.querySelector('.key[data-key="' + e.key + '"]');
    if (!key) return;
    key.classList.add('down');
    setTimeout(function () { key.classList.remove('down'); }, 140);
    tone(e.key);
    var section = document.querySelector(key.hash);
    if (location.hash !== key.hash) history.pushState(null, '', key.hash);
    section.scrollIntoView();
    section.querySelector('h2').focus({ preventScroll: true });
  });

  // Call demo
  var calls = {
    move: { say: 'I need to move my appointment.', reply: 'I can do that. What’s your six-digit confirmation number? You can say it or key it in.', path: 'Scripted path', why: 'Changing a booking has to be exact, so every step is fixed and can be tested. The caller can speak or use the keypad.' },
    bring: { say: 'What do I have to bring?', reply: 'For a first visit, bring a photo ID and proof of address. Would you like the full list by text?', path: 'Generated answer', why: 'People ask this in endless ways, so a language model writes the reply. It may only draw on pages the agency has approved.' },
    mumble: { say: 'Uh, the thing with the, um…', reply: 'Sorry, I didn’t catch that. You can say “appointment” or “documents”, or press 0 for a person.', path: 'Repair', why: 'Asking the same open question again fails twice. The bot takes the blame, then offers fewer and clearer choices.' },
    person: { say: 'Just let me talk to someone.', reply: 'Of course. I’m connecting you now, and I’ll pass along what you’ve told me so you don’t have to repeat it.', path: 'Handoff', why: 'Asking for a person is a valid answer. The bot doesn’t argue, and the context travels with the call.' }
  };
  function line(who, text, delay) {
    var p = document.createElement('p'), s = document.createElement('span');
    p.className = (who === 'Bot' ? 'bot' : 'caller') + ' fresh';
    p.style.setProperty('--d', delay + 'ms');
    s.className = 'who'; s.textContent = who;
    p.append(s, text);
    return p;
  }
  var buttons = document.querySelectorAll('[data-call]');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var c = calls[b.dataset.call], t = $('transcript');
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      while (t.children.length > 1) t.lastChild.remove();
      t.append(line('Caller', c.say, 0), line('Bot', c.reply, 260));
      $('path').textContent = c.path;
      $('why').textContent = c.why;
    });
  });

  // Copy email
  $('copy').addEventListener('click', function () {
    var btn = this, email = 'josephdevito0326@gmail.com';
    function done(msg) {
      btn.textContent = msg; $('copied').textContent = msg;
      setTimeout(function () { btn.textContent = 'Copy email address'; $('copied').textContent = ''; }, 2200);
    }
    if (!navigator.clipboard) return done('Select it above');
    navigator.clipboard.writeText(email).then(function () { done('Email copied'); }, function () { done('Select it above'); });
  });
})();
