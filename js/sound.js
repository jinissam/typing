// 음악과 효과음을 모두 브라우저가 직접 만들어 낸다(음원 파일·저작권 걱정 없음).
(function () {
  let ctx, master, timer, step = 0, nextT = 0, vol = 0.35, fast = false;
  const f = n => 440 * Math.pow(2, (n - 69) / 12);
  // 네 마디 화음 (Cmaj7 - Am7 - Fmaj7 - G6)
  const CH = [[48,64,67,71,76],[45,64,67,72,76],[41,60,64,69,72],[43,62,64,67,74]];
  const ARP = [1,3,2,4,3,2,4,3];
  function ready() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = vol * 0.5;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      master.connect(lp); lp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(freq, t, dur, gain, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  let nb;
  function shaker(t, gain) {
    if (!nb) { nb = ctx.createBuffer(1, 2000, ctx.sampleRate); const d = nb.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/d.length, 3); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = nb; g.gain.value = gain; s.connect(g); g.connect(master); s.start(t);
  }
  function schedule() {
    while (nextT < ctx.currentTime + 1.2) { // 화면이 가려져도 끊기지 않게 넉넉히 예약
      const eighth = 60 / (fast ? 124 : 104) / 2, bar = Math.floor(step / 8), i = step % 8, c = CH[bar % 4];
      if (i === 0) tone(f(c[0]), nextT, 1.1, 0.34, 'sine');
      if (i === 4) tone(f(c[0] + 7), nextT, 0.7, 0.22, 'sine');
      if (!(bar % 8 > 5 && i % 2)) tone(f(c[ARP[(i + bar) % 8]] + (bar % 8 > 3 && i % 4 === 0 ? 12 : 0)), nextT, 0.55, 0.15);
      if (i % 2) shaker(nextT, 0.05);
      if (i === 2 || i === 6) shaker(nextT, 0.11);
      nextT += eighth; step++;
    }
  }
  window.Sound = {
    play() { ready(); if (timer) return; step = 0; nextT = ctx.currentTime + 0.08; schedule(); timer = setInterval(schedule, 300); },
    stop() { clearInterval(timer); timer = null; fast = false; },
    hurry(on) { fast = on; },
    volume(v) { vol = v; if (master) master.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.05); },
    effect(kind) {
      ready(); const t = ctx.currentTime;
      if (kind === 'ok') tone(f(79), t, 0.12, 0.16);
      if (kind === 'gold') { tone(f(79), t, 0.15, 0.2); tone(f(86), t + 0.08, 0.25, 0.2); }
      if (kind === 'wrong') tone(f(50), t, 0.12, 0.14, 'sine');
      if (kind === 'beep') tone(f(72), t, 0.2, 0.4);
      if (kind === 'go') { tone(f(84), t, 0.6, 0.4); tone(f(79), t, 0.6, 0.3); }
      if (kind === 'end') [72,76,79,84].forEach((n, i) => tone(f(n), t + i * 0.13, 0.7, 0.35));
    }
  };
})();
