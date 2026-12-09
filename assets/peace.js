/* CREATEpeace app — all state stays on the visitor's device (localStorage). */
(() => {
  'use strict';

  /* ── Checkout links. Paste a Stripe Payment Link next to each offer and the
        button goes straight to checkout. Left blank, it opens the signup form. ── */
  const CHECKOUT = {
    guide: '',   // $10 SYSTEM OVERHAUL guide
    starter: '', // $27 Starter Kit
    suite: '',   // $47 Creator Suite
    app: '',     // $19/mo CREATEpeace app
    all: ''      // $49/mo All-Access
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('cp:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('cp:' + k, JSON.stringify(v)); } catch {} }
  };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ── Diamond cursor with a shimmering diamond trail ── */
  (function cursor() {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const cv = $('#cursor-canvas');
    if (!fine || reduce || !cv) { cv && cv.remove(); return; }
    document.body.classList.add('has-cursor');
    const ctx = cv.getContext('2d');
    let W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    let mx = -100, my = -100, last = 0;
    const parts = [];
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      const now = performance.now();
      if (now - last > 28) {
        last = now;
        parts.push({ x: mx, y: my, vx: (Math.random() - .5) * .6, vy: Math.random() * .6 + .2, life: 1, s: Math.random() * 4 + 3, r: Math.random() * Math.PI });
        if (parts.length > 40) parts.shift();
      }
    });
    document.addEventListener('pointerleave', () => { mx = my = -100; });
    const diamond = (x, y, s, rot, fill, stroke) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * .7, -s * .25); ctx.lineTo(0, s); ctx.lineTo(-s * .7, -s * .25); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * .7, -s * .25); ctx.lineTo(s * .7, -s * .25); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.globalAlpha = .5; ctx.stroke(); }
      ctx.restore();
    };
    (function loop() {
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy; p.life -= .022; p.r += .05;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = p.life * .85;
        const g = ctx.createLinearGradient(p.x - p.s, p.y - p.s, p.x + p.s, p.y + p.s);
        g.addColorStop(0, '#A8862A'); g.addColorStop(.5, '#FFF6D6'); g.addColorStop(1, '#D4AF37');
        diamond(p.x, p.y, p.s * p.life + 1, p.r, g);
      }
      ctx.globalAlpha = 1;
      if (mx > 0) {
        const g = ctx.createLinearGradient(mx - 9, my - 11, mx + 9, my + 11);
        g.addColorStop(0, '#F6E3A1'); g.addColorStop(.45, '#FFFDF5'); g.addColorStop(1, '#C9A13A');
        ctx.shadowColor = 'rgba(240,217,140,.8)'; ctx.shadowBlur = 14;
        diamond(mx + 1, my + 11, 11, 0, g, 'rgba(120,90,20,.7)');
        ctx.shadowBlur = 0;
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ── Liquid-gold buttons follow the pointer ── */
  $$('.btn.gold').forEach(b => b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
  }));

  /* ── Scroll reveal ── */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12 }) : null;
  $$('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* ── Tabs ── */
  const tabs = $$('[role="tab"]');
  const openTab = id => {
    tabs.forEach(t => {
      const on = t.id === 'tab-' + id;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (id === 'release') sizeStream();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => openTab(t.id.replace('tab-', '')));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click();
    });
  });
  $$('[data-open-tab]').forEach(b => b.addEventListener('click', () => {
    openTab(b.dataset.openTab); $('#app').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ── The stream ── */
  const stage = $('#stage'), sc = $('#stream-canvas'), sctx = sc.getContext('2d');
  let SW = 0, SH = 0, t0 = 0;
  function sizeStream() {
    const r = stage.getBoundingClientRect(); if (!r.width) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    SW = r.width; SH = r.height; sc.width = SW * d; sc.height = SH * d; sctx.setTransform(d, 0, 0, d, 0, 0);
  }
  sizeStream(); addEventListener('resize', sizeStream);
  const waveY = (x, t, k) => SH * .64 + Math.sin(x * .012 + t * 1.1 + k) * 10 + Math.sin(x * .03 - t * .7 + k * 2) * 4 + k * 16;
  (function drawStream(ts) {
    const t = (ts || 0) / 1000;
    if (SW) {
      sctx.clearRect(0, 0, SW, SH);
      for (let k = -1; k <= 2; k++) {
        sctx.beginPath();
        for (let x = 0; x <= SW; x += 8) { const y = waveY(x, reduce ? 0 : t, k); x ? sctx.lineTo(x, y) : sctx.moveTo(x, y); }
        const g = sctx.createLinearGradient(0, 0, SW, 0);
        g.addColorStop(0, 'rgba(212,175,55,0)'); g.addColorStop(.5, `rgba(240,217,140,${.35 - k * .07})`); g.addColorStop(1, 'rgba(212,175,55,0)');
        sctx.strokeStyle = g; sctx.lineWidth = 1.4; sctx.stroke();
      }
      if (!reduce) for (let i = 0; i < 26; i++) {
        const x = ((i * 97 + t * (18 + (i % 5) * 6)) % (SW + 40)) - 20;
        const y = waveY(x, t, (i % 4) - 1) + Math.sin(t * 2 + i) * 3;
        sctx.globalAlpha = .25 + .35 * Math.abs(Math.sin(t * 1.6 + i));
        sctx.fillStyle = i % 3 ? '#F0D98C' : '#FBF6EA';
        sctx.fillRect(x, y, 1.6, 1.6);
      }
      sctx.globalAlpha = 1;
    }
    requestAnimationFrame(drawStream);
  })();

  let label = 'worry';
  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === c)); label = c.dataset.label;
  }));
  let released = store.get('released', 0);
  $('#released-count').textContent = released;
  $('#release-form').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#thought'), text = inp.value.trim(); if (!text) return;
    const leaf = document.createElement('div');
    leaf.className = 'leaf';
    const b = document.createElement('b'); b.textContent = label;
    leaf.append(b, document.createTextNode(text));
    leaf.style.top = (SH * .64 - 18 + (Math.random() * 30 - 10)) + 'px';
    stage.appendChild(leaf);
    const dur = reduce ? 1 : 9000;
    leaf.animate([
      { transform: 'translateX(0) translateY(0)', opacity: 0 },
      { opacity: 1, offset: .1 },
      { transform: `translateX(${SW * .9}px) translateY(-6px)`, opacity: 1, offset: .55 },
      { transform: `translateX(${SW * 1.6}px) translateY(4px)`, opacity: 0 }
    ], { duration: dur, easing: 'linear' }).onfinish = () => leaf.remove();
    released++; store.set('released', released);
    $('#released-count').textContent = released;
    inp.value = '';
  });

  /* ── 7-step ritual ── */
  const STEPS = [
    ['Settle your body', 'Sit tall or stand strong, shoulders soft. Let out three long, slow exhales and feel yourself arrive.', 60],
    ['Find the stream', 'Picture a gentle stream flowing past your window. Notice what floats by without stepping into the water.', 90],
    ['Set thoughts on the water', 'Each worry, plan, or memory that shows up, place it on a leaf and let the current carry it. No need to push.', 120],
    ['Label with kindness', 'Give each one a soft name as it passes: "worry," "to-do," "old story." You are watching from the shore.', 60],
    ['Notice the drift', 'If you find yourself swept along, that moment of noticing is the win. Smile, and return to your seat.', 60],
    ['Breathe into tension', 'Send your breath to any tight spot, your jaw, your chest, your shoulders. Let it loosen and drift downstream.', 90],
    ['Return with clarity', 'Take one full breath, open your eyes, and step back into your day clear, calm, and crowned.', 120]
  ];
  let minutes = 10, idx = -1, remain = 0, timer = null, breathTimer = null;
  const orb = $('#orb'), bl = $('#breath-label');
  $$('.mode button').forEach(b => b.addEventListener('click', () => {
    if (idx >= 0) return;
    $$('.mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); minutes = +b.dataset.min;
  }));
  const breathe = on => {
    clearInterval(breathTimer);
    if (!on) { orb.style.transform = ''; bl.textContent = 'Beautifully done'; return; }
    let inhale = true;
    const cycle = () => { orb.style.transform = inhale ? 'scale(1.55)' : 'scale(1)'; bl.textContent = inhale ? 'Breathe in' : 'Breathe out'; inhale = !inhale; };
    cycle(); breathTimer = setInterval(cycle, 4500);
  };
  const showStep = () => {
    const [title, body, secs] = STEPS[idx];
    remain = Math.round(secs * minutes / 10);
    $('#step-meta').textContent = `Step ${idx + 1} of 7`;
    $('#step-title').textContent = title;
    $('#step-body').textContent = body;
  };
  const tick = () => {
    const total = STEPS.reduce((a, s) => a + Math.round(s[2] * minutes / 10), 0);
    const done = STEPS.slice(0, idx).reduce((a, s) => a + Math.round(s[2] * minutes / 10), 0) + (Math.round(STEPS[idx][2] * minutes / 10) - remain);
    $('#progress-bar').style.width = (done / total * 100) + '%';
    if (--remain < 0) next();
  };
  const finish = () => {
    clearInterval(timer); breathe(false); idx = -1;
    $('#step-meta').textContent = 'Ritual complete';
    $('#step-title').textContent = 'You kept your crown';
    $('#step-body').textContent = 'Notice how you feel right now. Come back any time the stream gets loud.';
    $('#progress-bar').style.width = '100%';
    $('#ritual-start').textContent = 'Begin again';
    $('#ritual-next').disabled = true;
    store.set('rituals', store.get('rituals', 0) + 1);
  };
  const next = () => { idx++; if (idx >= STEPS.length) return finish(); showStep(); };
  $('#ritual-start').addEventListener('click', () => {
    if (idx >= 0) { finish(); return; }
    idx = 0; showStep(); breathe(true);
    $('#ritual-start').textContent = 'End session';
    $('#ritual-next').disabled = false;
    clearInterval(timer); timer = setInterval(tick, 1000);
  });
  $('#ritual-next').addEventListener('click', () => idx >= 0 && next());

  /* ── 7-day challenge ── */
  const daysEl = $('#days');
  let days = store.get('days', [false, false, false, false, false, false, false]);
  const renderDays = () => {
    daysEl.innerHTML = '';
    days.forEach((d, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'day' + (d ? ' done' : '');
      b.setAttribute('aria-pressed', d);
      b.setAttribute('aria-label', `Day ${i + 1}${d ? ', done' : ''}`);
      b.innerHTML = `${d ? '&#10022;' : i + 1}<small>Day ${i + 1}</small>`;
      b.addEventListener('click', () => { days[i] = !days[i]; store.set('days', days); renderDays(); });
      daysEl.appendChild(b);
    });
  };
  renderDays();
  const rin = $('#reframe-in'), rout = $('#reframe-out');
  const reframe = () => {
    const v = rin.value.trim().replace(/[.!]+$/, '');
    rout.textContent = v ? `"I am noticing the thought that ${v.charAt(0).toLowerCase() + v.slice(1)}."` : '';
  };
  rin.addEventListener('input', reframe);

  /* ── Offers → checkout or signup ── */
  $$('[data-offer]').forEach(a => {
    const url = CHECKOUT[a.dataset.offer];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; return; }
    a.addEventListener('click', () => { $('#su-interest').value = 'offer:' + a.dataset.offer; });
  });

  /* ── Signup ── */
  const form = $('#signup-form'), msg = $('#form-msg');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || '')) { msg.textContent = 'Please add a valid email so day one can find you.'; return; }
    const btn = form.querySelector('button'); btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, source: 'createpeace' }) });
      if (!r.ok) throw new Error(r.status);
      msg.textContent = `You're in${data.name ? ', ' + data.name : ''}. Day one is on its way.`;
      form.reset();
    } catch {
      msg.textContent = 'Something hiccuped. Please try again in a moment.';
    } finally { btn.disabled = false; }
  });
})();
