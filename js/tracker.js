'use strict';
/* Gemeinsamer Baustein für Tracking und Multitasking: ein Ziel bewegt sich, der Mauszeiger (oder Finger) soll darauf bleiben. */
const Tracker = {
  SPEED: { leicht: 0.55, mittel: 0.8, schwer: 1.25 },
  RADIUS: { leicht: 34, mittel: 28, schwer: 20 },

  create(canvas, opts) {
    const W = opts.w || 640, H = opts.h || 400;
    const level = opts.level || 'mittel';
    const speed = Tracker.SPEED[level] || 0.8, radius = (Tracker.RADIUS[level] || 28) * (opts.scale || 1);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = '100%'; canvas.style.height = 'auto'; canvas.style.aspectRatio = W + ' / ' + H; canvas.style.touchAction = 'none';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ph = [0, 0, 0, 0].map(() => Math.random() * Math.PI * 2);
    const fr = [0.62, 0.97, 0.43, 0.78].map(f => f * speed * (0.9 + Math.random() * 0.25));
    const ax = W * 0.30, bx = W * 0.13, ay = H * 0.30, by = H * 0.11;
    const jit = level === 'schwer' ? 0.028 : 0, jf = 2.4 * speed;   // kleine, schnelle Zusatzbewegung
    const target = (t) => ({
      x: W / 2 + ax * Math.sin(fr[0] * t + ph[0]) + bx * Math.sin(fr[1] * t + ph[1]) + W * jit * Math.sin(jf * t + ph[2]),
      y: H / 2 + ay * Math.sin(fr[2] * t + ph[2]) + by * Math.sin(fr[3] * t + ph[3]) + H * jit * Math.sin(jf * 1.3 * t + ph[0])
    });

    const s = { t: 0, started: false, ptr: { x: W / 2, y: H / 2 }, on: 0, total: 0, dist: 0, streak: 0, best: 0, inside: false, cur: target(0) };

    function move(e) {
      const r = canvas.getBoundingClientRect();
      s.ptr.x = (e.clientX - r.left) / r.width * W;
      s.ptr.y = (e.clientY - r.top) / r.height * H;
      if (!s.started) { s.started = true; if (opts.onStart) opts.onStart(); }
    }
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', move);

    function step(dt) {
      if (!s.started) return;
      s.t += dt; s.cur = target(s.t);
      const d = Math.hypot(s.cur.x - s.ptr.x, s.cur.y - s.ptr.y);
      s.inside = d <= radius;
      s.total += dt; s.dist += d * dt;
      if (s.inside) { s.on += dt; s.streak += dt; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // Ziel
      const c = s.inside ? '#4fe0a0' : '#f2a900';
      ctx.lineWidth = 3; ctx.strokeStyle = c;
      ctx.beginPath(); ctx.arc(s.cur.x, s.cur.y, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = s.inside ? 'rgba(79,224,160,.16)' : 'rgba(242,169,0,.10)';
      ctx.fill();
      ctx.beginPath(); ctx.arc(s.cur.x, s.cur.y, 3, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      // Fadenkreuz
      const p = s.ptr;
      ctx.strokeStyle = '#5cc8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x - 14, p.y); ctx.lineTo(p.x + 14, p.y); ctx.moveTo(p.x, p.y - 14); ctx.lineTo(p.x, p.y + 14); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.stroke();
      if (!s.started) {
        ctx.fillStyle = 'rgba(7,15,25,.72)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff'; ctx.font = '600 20px "Source Sans 3", system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Bewege den Zeiger in das Feld, um zu starten', W / 2, H / 2 - 4);
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '15px "Source Sans 3", system-ui, sans-serif';
        ctx.fillText('Halte das Fadenkreuz im beweglichen Ring', W / 2, H / 2 + 24);
      }
    }

    let raf = 0, last = 0, dead = false;
    function loop(now) {
      if (dead) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      step(dt); draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame((n) => { last = n; loop(n); });

    return {
      state: s, radius,
      percent: () => (s.total > 0 ? s.on / s.total * 100 : 0),
      avgDist: () => (s.total > 0 ? s.dist / s.total : 0),
      stop() { dead = true; cancelAnimationFrame(raf); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', move); },
      /* Zielposition in Bildschirmkoordinaten (für automatische Tests) */
      targetClient() { const r = canvas.getBoundingClientRect(); return { x: r.left + s.cur.x / W * r.width, y: r.top + s.cur.y / H * r.height }; }
    };
  },

  /* Prozentwert → Punkte (0–100). Je schneller die Stufe, desto niedriger darf der Anteil sein. */
  toScore(pct, level) {
    const hi = { leicht: 92, mittel: 86, schwer: 80 }[level] || 85, lo = 35;   // streng: ohne sehr gute Kontrolle keine hohe Note
    const raw = (pct - lo) / (hi - lo) * 100;
    return Math.max(0, Math.min(level === 'leicht' ? 75 : 100, raw));
  }
};
