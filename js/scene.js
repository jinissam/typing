// 맑은 봄날의 학교. 풍경은 한 번만 그리고 꽃잎과 가랑비만 움직여 오래된 컴퓨터에서도 가볍다.
(function () {
  const BANNER = '세마고 정보'; // 학교 건물에 걸린 현수막 글자. 여기만 고치면 바뀐다
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // o.banner: 현수막 글자, o.track: 운동장 바닥에도 쓸지, o.petals·o.rain: 개수
  function scene(cv, o) {
    const g = cv.getContext('2d'), base = document.createElement('canvas'); let W = 0, H = 0, bits = [], last = 0;
    function draw() {
      const b = base.getContext('2d'); let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      base.width = W; base.height = H; b.clearRect(0, 0, W, H);
      const u = Math.min(W / 1366, H / 620), gy = H * .84; // 땅 높이
      const disc = (x, y, q, c) => { b.fillStyle = c; b.beginPath(); b.arc(x, y, q, 0, 7); b.fill(); };
      const cloud = (x, y, s) => { b.fillStyle = '#ffffff'; b.beginPath(); for (const [dx, dy, q] of [[0,0,26],[30,-14,32],[64,-4,28],[92,4,20],[-26,6,18]]) { b.moveTo(x + dx * s + q * s, y + dy * s); b.arc(x + dx * s, y + dy * s, q * s, 0, 7); } b.fill(); b.fillRect(x - 28 * s, y + 4 * s, 124 * s, 20 * s); };
      disc(W * .9, H * .15, 74 * u, 'rgba(255,224,130,.45)'); disc(W * .9, H * .15, 48 * u, '#ffd65c');
      cloud(W * .1, H * .17, 1.1 * u); cloud(W * .36, H * .09, .8 * u); cloud(W * .67, H * .2, 1 * u);
      // 먼 산
      b.fillStyle = '#bfe3c8'; b.beginPath(); b.moveTo(0, gy); b.quadraticCurveTo(W * .16, gy - 190 * u, W * .36, gy - 60 * u); b.quadraticCurveTo(W * .62, gy - 210 * u, W * .84, gy - 70 * u); b.quadraticCurveTo(W * .94, gy - 130 * u, W, gy - 90 * u); b.lineTo(W, gy); b.fill();
      // 학교 건물
      const cx = W / 2, bw = 760 * u, bh = 196 * u, x0 = cx - bw / 2, y0 = gy - bh;
      b.fillStyle = '#fff3dc'; b.fillRect(x0, y0, bw, bh); b.fillStyle = '#e98a6b'; b.fillRect(x0 - 10 * u, y0 - 14 * u, bw + 20 * u, 16 * u);
      const tw = 168 * u, th = 290 * u; b.fillStyle = '#ffe6bd'; b.fillRect(cx - tw / 2, gy - th, tw, th);
      b.fillStyle = '#d9705a'; b.beginPath(); b.moveTo(cx - tw / 2 - 14 * u, gy - th); b.lineTo(cx, gy - th - 58 * u); b.lineTo(cx + tw / 2 + 14 * u, gy - th); b.fill();
      disc(cx, gy - th + 46 * u, 31 * u, '#fff'); b.strokeStyle = '#17324d'; b.lineWidth = 4 * u; b.beginPath(); b.arc(cx, gy - th + 46 * u, 31 * u, 0, 7); b.moveTo(cx, gy - th + 26 * u); b.lineTo(cx, gy - th + 46 * u); b.lineTo(cx + 15 * u, gy - th + 53 * u); b.stroke();
      for (let f = 0; f < 3; f++) for (let i = 0; i < 10; i++) { const wx = x0 + (i + .5) * bw / 10 - 24 * u; if (Math.abs(wx + 24 * u - cx) < tw / 2 + 12 * u) continue; const wy = y0 + 18 * u + f * 60 * u; b.fillStyle = '#fff'; b.fillRect(wx - 3 * u, wy - 3 * u, 54 * u, 42 * u); b.fillStyle = '#8fcbf0'; b.fillRect(wx, wy, 48 * u, 36 * u); b.fillStyle = 'rgba(255,255,255,.75)'; b.fillRect(wx + 22 * u, wy, 4 * u, 36 * u); }
      b.fillStyle = '#8a5a3c'; b.fillRect(cx - 36 * u, gy - 70 * u, 72 * u, 70 * u); b.fillStyle = '#bfe6fb'; b.fillRect(cx - 30 * u, gy - 64 * u, 27 * u, 58 * u); b.fillRect(cx + 3 * u, gy - 64 * u, 27 * u, 58 * u);
      if (o.banner) { // 시계 아래의 작은 현수막
        const fs = Math.max(17, 30 * u), by = gy - th + 88 * u, h = fs * 1.6; b.font = `${fs}px Jua,sans-serif`; const w = b.measureText(o.banner).width + fs * 1.5;
        b.fillStyle = '#fff'; b.strokeStyle = '#ff7f9f'; b.lineWidth = 3; b.beginPath(); if (b.roundRect) b.roundRect(cx - w / 2, by, w, h, h * .4); else b.rect(cx - w / 2, by, w, h); b.fill(); b.stroke();
        b.fillStyle = '#c92a55'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText(o.banner, cx, by + h * .54);
      }
      // 운동장과 트랙
      b.fillStyle = '#9bd88a'; b.fillRect(0, gy, W, H - gy); b.fillStyle = '#f0b48c'; b.beginPath(); b.ellipse(cx, H + 30 * u, W * .52, (H - gy) * .98, 0, 0, 7); b.fill();
      b.strokeStyle = 'rgba(255,255,255,.85)'; b.lineWidth = 3 * u; for (const k of [.9, .78]) { b.beginPath(); b.ellipse(cx, H + 30 * u, W * .52 * k, (H - gy) * .98 * k, 0, 0, 7); b.stroke(); }
      if (o.banner && o.track) { const fs = Math.max(20, 28 * u); b.font = `${fs}px Jua,sans-serif`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.lineWidth = 6; b.lineJoin = 'round'; b.strokeStyle = '#fff'; b.fillStyle = '#b4472b'; b.strokeText(o.banner, cx, H - fs * 1.15); b.fillText(o.banner, cx, H - fs * 1.15); } // 운동장 바닥 글자
      // 벚나무
      const tree = (x, s) => { const q = s * u; b.fillStyle = '#8a5a3c'; b.fillRect(x - 8 * q, gy - 92 * q, 16 * q, 104 * q); for (const [dx, dy, z, c] of [[-44,-112,46,'#ffc2d4'],[42,-114,48,'#ffb3c9'],[0,-156,56,'#ffcfdd'],[-22,-104,40,'#ffd9e5'],[24,-136,38,'#ffe3ec']]) disc(x + dx * q, gy + dy * q, z * q, c); };
      for (const [x, s] of [[.045, 1.35], [.15, 1], [.85, 1.05], [.955, 1.4]]) tree(W * x, s);
      for (let i = 0; i < 26; i++) disc(r() * W, gy + (H - gy) * r(), 3 * u, i % 3 ? '#ffd3e0' : '#fff');
    }
    function size() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
      cv.width = W = w; cv.height = H = h; draw(); const n = k => Math.round(k * W / 1000);
      bits = Array.from({ length: n(o.petals) + n(o.rain) }, (_, i) => ({ p: i < n(o.petals), x: Math.random() * W, y: Math.random() * H, v: .6 + Math.random() * .5, a: Math.random() * 6 })); paint(0);
    }
    function paint(dt) {
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0);
      g.strokeStyle = 'rgba(70,140,205,.38)'; g.lineWidth = 1.6; g.beginPath();
      for (const d of bits) if (!d.p) { d.y += d.v * dt * .8; if (d.y > H) { d.y = -20; d.x = Math.random() * W; } g.moveTo(d.x, d.y); g.lineTo(d.x - 2, d.y + 17 * d.v); } g.stroke();
      g.fillStyle = '#ff9db8';
      for (const d of bits) if (d.p) { d.y += d.v * dt * .06; d.a += dt * .0016; d.x += Math.sin(d.a) * dt * .03; if (d.y > H + 10) { d.y = -10; d.x = Math.random() * W; } g.beginPath(); g.ellipse(d.x, d.y, 6, 3.4, d.a, 0, 7); g.fill(); }
    }
    new ResizeObserver(size).observe(cv); size();
    const redraw = () => { if (W) { draw(); paint(0); } };
    if (document.fonts) document.fonts.load('20px Jua', '가').then(redraw).catch(() => {});
    if (!still) (function loop(t) { if (t - last > 33 && cv.clientWidth) { paint(Math.min(60, t - last)); last = t; } requestAnimationFrame(loop); })(0);
    return { set(t) { o.banner = t; redraw(); if (document.fonts) document.fonts.load('20px Jua', t || '가').then(redraw).catch(() => {}); } };
  }
  const main = scene(document.getElementById('scene'), { banner: BANNER, track: true, petals: 20, rain: 14 });
  const f = document.getElementById('fieldScene'), field = f && scene(f, { banner: BANNER, petals: 14, rain: 22 });
  // 팀전에서는 선생님이 정한 글자, 혼자 연습에서는 학생이 정한 글자로 바꾼다. reset()은 기본 글자로
  let now = BANNER;
  window.Banner = { base: BANNER, set(t) { t = t || BANNER; if (t === now) return; now = t; main.set(t); if (field) field.set(t); }, reset() { this.set(BANNER); } };
})();
