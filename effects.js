// Screen-space weather, telemetry and pointer feedback share the globe's clock.
function createEffects(state) {
  const canvas = document.getElementById('fx'),
    c = canvas.getContext('2d');
  const wave = document.getElementById('wave').getContext('2d'),
    tag = document.getElementById('tag');
  let w,
    h,
    down,
    meteorAt = 8,
    flashAt = 4,
    meteor,
    bolt = [],
    trail = [],
    burst = null,
    pulse = -10,
    nextPulse = 12;
  function resize() {
    w = canvas.width = innerWidth;
    h = canvas.height = Math.max(innerHeight, document.querySelector('main').offsetHeight);
  }
  resize();
  const random = Math.random,
    tau = 2 * Math.PI;
  const particles = Array.from({ length: 2500 }, () => ({
    x: random(),
    y: random(),
    z: random(),
    a: random() * tau,
  }));
  const globe = document.getElementById('webgl');
  globe.addEventListener('pointerdown', (e) => {
    down = e.isPrimary ? [e.clientX, e.clientY] : null;
  });
  addEventListener('pointermove', (e) => {
    const x = e.clientX,
      y = e.clientY;
    if (down && Math.hypot(x - down[0], y - down[1]) > 6) down = null;
    if (state.reduced) return;
    state.x = x / w - 0.5;
    state.y = 0.5 - y / h;
    if (e.pointerType === 'mouse') {
      if (trail.length >= 25) trail.shift();
      trail.push([x, e.pageY, state.t]);
    }
  });
  globe.addEventListener('pointerup', (e) => {
    if (down && !state.reduced) burst = { x: e.clientX, y: e.pageY, t: state.t };
    down = null;
  });
  addEventListener('pointercancel', () => (down = null));
  function line(x, y, u, v) {
    c.moveTo(x, y);
    c.lineTo(u, v);
  }
  function ring(x, y, r, a) {
    c.globalAlpha = a;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.stroke();
  }
  function haze(x, y, r, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, state.kind === 'sun' ? state.color : '#bbb');
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.globalAlpha = a;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function weather(t, dt, x, y, r) {
    const kind = state.kind,
      wet = state.precip > 0 && ['rain', 'storm', 'snow'].includes(kind),
      snow = kind === 'snow';
    if (kind === 'sun' && !state.night) haze(x - r * 0.78, y - r * 0.73, r * 0.83, 0.35);
    if (['fog', 'cloud', 'partly', 'storm'].includes(kind)) {
      for (let j = 0; j < 10; j++)
        haze(
          w * (0.5 + 0.48 * Math.sin(0.09 * t + j * 19)),
          y + r * Math.sin(j * 9 + t * 0.15),
          r * (1.25 + 0.4 * Math.cos(j)),
          kind === 'fog' ? 0.15 : kind === 'partly' ? 0.028 : 0.064,
        );
    }
    if (kind === 'fog' || kind === 'cloud') {
      // Offset layers of smooth, drifting noise give mist a soft depth gradient.
      for (let j = 0; j < 3; j++) {
        const base = y + (j - 1) * r * 0.68,
          shift = t * (0.19 + j * 0.12);
        const fog = c.createLinearGradient(0, base - r * 0.65, 0, base + r * 0.65);
        fog.addColorStop(0, 'transparent');
        fog.addColorStop(0.56, '#bbb');
        fog.addColorStop(1, 'transparent');
        c.fillStyle = fog;
        c.globalAlpha = kind === 'fog' ? 0.17 : 0.07;
        c.beginPath();
        for (let u = 0; u <= w + 8; u += 8) {
          const q = u * 0.009 + shift + j * 7;
          c.lineTo(
            u,
            base + r * (Math.sin(q) * 0.18 + Math.cos(q * 2.3) * 0.09 + Math.sin(q * 4.7) * 0.04 - 0.21),
          );
        }
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
      }
    }
    if (wet || (kind === 'sun' && !state.night)) {
      const count = Math.floor(
        [350, 900, 2500][state.level] * (wet ? Math.min(1, 0.24 + state.precip * 0.16) : 0.09),
      );
      const wind = -Math.sin((state.direction * Math.PI) / 180) * Math.min(state.wind * 3, 260);
      c.strokeStyle = c.fillStyle = wet ? '#eee' : state.color;
      c.globalAlpha = snow ? 0.46 : 0.34;
      c.beginPath();
      for (let i = 0; i < count; i++) {
        const p = particles[i],
          depth = 0.24 + p.z * 0.76,
          vy = wet ? (snow ? 60 : 620) : -22;
        p.x = (1 + p.x + (dt * depth * (wind + (snow ? 38 : 9) * Math.sin(p.a + t))) / w) % 1;
        p.y = (1 + p.y + (dt * depth * vy) / h) % 1;
        const px = p.x * w,
          py = p.y * h;
        if (snow) {
          const size = depth * 2.5;
          for (let j = 0; j < 3; j++) {
            const a = p.a + (j * Math.PI) / 3 + t * 0.5,
              dx = Math.cos(a) * size,
              dy = Math.sin(a) * size;
            line(px - dx, py - dy, px + dx, py + dy);
          }
        } else if (wet) {
          line(px, py, px + wind * 0.02 * depth, py + 12 * depth);
        } else c.fillRect(px, py, depth * 3, depth * 3);
      }
      c.stroke();
      if (wet && !snow) {
        c.strokeStyle = state.color;
        c.beginPath();
        for (const p of particles.slice(0, 28)) {
          const f = (t + p.z) % 1;
          const rx = (p.a * w) / tau,
            ry = h * (0.7 + 0.29 * p.z);
          c.moveTo(rx + f * 13, ry);
          c.ellipse(rx, ry, f * 13, f * 3, 0, 0, tau);
        }
        c.stroke();
      }
    }
    if (kind === 'storm' && !state.reduced) {
      if (t >= flashAt) {
        flashAt = t + 8 + random() * 9;
        const bx = w * (0.18 + random() * 0.64);
        bolt = particles.slice(0, 15).map((p, i) => [bx + (random() - 0.5) * 40 + i * 3, i * h * 0.029]);
        bolt.time = t;
      }
      if (t - bolt.time < 0.36) {
        const a = 1 - (t - bolt.time) / 0.36;
        haze(...bolt[6], r * 1.4, a * 0.32);
        c.globalAlpha = a;
        c.strokeStyle = '#fffbcf';
        c.beginPath();
        bolt.forEach(([u, v], i) => {
          if (i) line(...bolt[i - 1], u, v);
          if (i % 4 === 2) line(u, v, u - 35, v + 44);
        });
        c.stroke();
      }
    }
  }
  function frame(t, dt, view) {
    c.clearRect(0, 0, w, h);
    const {
      center: [x, y],
      r,
      pin,
    } = view;
    c.save();
    if (!state.intro && state.layers.has('weather')) weather(t, dt, x, y, r);
    c.strokeStyle = c.fillStyle = state.color;
    if (!state.reduced) {
      if (t >= nextPulse) {
        pulse = t;
        nextPulse = t + 12;
      }
      const u = t - pulse;
      if (u >= 0 && u < 2) ring(x, y, r * (1 + u * 0.52), (0.19 + 0.53 * state.boost) * (1 - u / 2));
      if (state.layers.has('stars') && t >= meteorAt) {
        meteorAt = t + 8 + random() * 12;
        meteor = { t, x: w * (0.36 + random() * 0.72), y: h * random() * 0.38 };
      }
      if (meteor && t - meteor.t < 1.3) {
        const f = (t - meteor.t) / 1.3;
        c.beginPath();
        c.globalAlpha = Math.sin(f * Math.PI);
        const mx = meteor.x - f * 360,
          my = meteor.y + f * 180;
        const g = c.createLinearGradient(mx, my, mx + 108, my - 54);
        g.addColorStop(0, 'white');
        g.addColorStop(1, 'transparent');
        c.strokeStyle = g;
        line(mx, my, mx + 108, my - 54);
        c.stroke();
        c.strokeStyle = state.color;
      }
      if (burst && t - burst.t < 0.85) {
        const f = (t - burst.t) / 0.85;
        c.globalAlpha = 1 - f;
        for (let i = 0; i < 52; i++) {
          const p = particles[i],
            d = (24 + p.z * 95) * Math.sqrt(f);
          c.fillRect(burst.x + d * Math.cos(p.a), burst.y + d * Math.sin(p.a), 2, 2);
        }
        ring(burst.x, burst.y, 60 * f, 0.5 * (1 - f));
      }
      trail = trail.filter((p) => t - p[2] < 0.22).slice(-25);
      for (let i = 1; i < trail.length; i++) {
        c.beginPath();
        c.globalAlpha = 0.65 * (1 - (t - trail[i][2]) / 0.22);
        line(trail[i - 1][0], trail[i - 1][1], trail[i][0], trail[i][1]);
        c.stroke();
      }
    }
    tag.hidden = !pin || state.intro > 0 || pin[1] < 60 || pin[1] > h - 70;
    if (!tag.hidden) {
      const [px, py] = pin;
      const left = px > w * 0.62,
        dir = left ? -1 : 1,
        offset = w < 769 ? 34 : 72;
      const tx = Math.max(
        8,
        Math.min(w - tag.offsetWidth - 8, px + dir * offset - (left ? tag.offsetWidth : 0)),
      );
      const ty = Math.max(12, py - offset * 0.6 - tag.offsetHeight);
      tag.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';

      c.globalAlpha = 0.85;
      c.beginPath();
      line(px, py, px + dir * offset * 0.45, ty + tag.offsetHeight);
      c.lineTo(tx + (left ? tag.offsetWidth : 0), ty + tag.offsetHeight);
      c.stroke();
    }
    c.restore();
    if (state.mode !== 'weather') return;
    wave.clearRect(0, 0, 300, 74);
    wave.strokeStyle = state.color;
    wave.lineWidth = 2;
    wave.beginPath();
    for (let i = 0; i < 300; i++) {
      const f = i * 0.08 - t * 2;
      wave.lineTo(
        i,
        37 + Math.min(32, 4 + state.wind * 0.7) * Math.sin(f) * Math.cos(f * 0.37) * Math.sin(i * 0.01),
      );
    }
    wave.stroke();
  }
  return {
    frame,
    resize,
    pulse() {
      pulse = state.t + 0.3;
    },
  };
}
