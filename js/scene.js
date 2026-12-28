// 비 내리는 네온 도시. 건물은 한 번만 그리고 비만 움직여 오래된 컴퓨터에서도 가볍다.
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIGNS = ['코인노래방', '떡볶이', '24시 편의점', '포토부스', '분식', '만화카페', '오락실', '버블티'];
  const NEON = ['#ff5fa8', '#3ec6ff', '#ffb928', '#a97bff', '#4df0b8'];
  // o.signs: 글자 간판을 그릴지(게임 칸에서는 칠 낱말과 헷갈리므로 끈다), o.rain: 빗줄기 수
  function scene(cv, o) {
    const g = cv.getContext('2d'), base = document.createElement('canvas'); let W = 0, H = 0, drops = [], last = 0;
    function draw() {
      const b = base.getContext('2d'); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      base.width = W; base.height = H; b.clearRect(0, 0, W, H);
      const layer = (color, lo, hi, w, lit) => {
        for (let x = -20; x < W;) {
          const bw = w * (.6 + r()), bh = H * (lo + r() * (hi - lo)), y = H - bh; b.fillStyle = color; b.fillRect(x, y, bw, bh);
          if (r() < .3) b.fillRect(x + bw * .5, y - H * .04, 3, H * .05);
          for (let wy = y + 12; wy < H - 8; wy += 17) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() < lit) { b.fillStyle = r() < .75 ? 'rgba(255,214,140,.55)' : 'rgba(130,210,255,.5)'; b.fillRect(wx, wy, 6, 8); }
          x += bw + 3;
        }
      };
      layer('#2a2160', .28, .52, 90, .06); layer('#17123f', .14, .36, 120, .17);
      if (o.signs) {
        b.textAlign = 'center'; b.textBaseline = 'middle'; const n = Math.min(SIGNS.length, Math.floor(W / 190));
        for (let i = 0; i < n; i++) { const c = NEON[i % 5], x = (i + .5) * W / n + (r() - .5) * 40, y = H * (.8 + r() * .13), fs = 19 + r() * 7; b.font = `${fs}px DoHyeon,sans-serif`; const w = b.measureText(SIGNS[i]).width + 26;
          b.fillStyle = '#0f0b2c'; b.fillRect(x - w / 2, y - fs * .85, w, fs * 1.7); b.shadowColor = c; b.shadowBlur = 16; b.strokeStyle = c; b.lineWidth = 2.5; b.strokeRect(x - w / 2, y - fs * .85, w, fs * 1.7); b.fillStyle = c; b.fillText(SIGNS[i], x, y + 1); b.shadowBlur = 0; }
      } else for (let i = 0; i < W / 170; i++) { const c = NEON[i % 5], x = r() * W, y = H * (.74 + r() * .16); b.shadowColor = c; b.shadowBlur = 14; b.fillStyle = c; b.fillRect(x, y, r() < .5 ? 5 : 44, r() < .5 ? 30 : 5); b.shadowBlur = 0; }
    }
    function size() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
      cv.width = W = w; cv.height = H = h; draw();
      drops = Array.from({ length: Math.round(o.rain * W / 1000) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: .5 + Math.random() * .6 })); paint(0);
    }
    function paint(dt) {
      g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0); g.strokeStyle = 'rgba(190,205,255,.30)'; g.lineWidth = 1.3; g.beginPath();
      for (const d of drops) { d.y += d.v * dt; d.x -= d.v * dt * .12; if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 80); } g.moveTo(d.x, d.y); g.lineTo(d.x - 2.4, d.y + 20 * d.v); } g.stroke();
    }
    new ResizeObserver(size).observe(cv); size();
    if (document.fonts) document.fonts.load('20px DoHyeon', '가').then(() => { if (W) { draw(); paint(0); } }).catch(() => {});
    if (!still) (function loop(t) { if (t - last > 33 && cv.clientWidth) { paint(Math.min(60, t - last)); last = t; } requestAnimationFrame(loop); })(0);
  }
  scene(document.getElementById('scene'), { signs: true, rain: 70 });
  const f = document.getElementById('fieldScene'); if (f) scene(f, { signs: false, rain: 45 });
})();
