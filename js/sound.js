// 음악과 효과음을 브라우저가 직접 연주한다. 모두 새로 만든 곡이라 음원 파일이나 저작권 걱정이 없다.
(function () {
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // 한 곡 = 16칸(16분음표) × 8마디. 숫자는 음 높이(MIDI), 0은 쉼표
  const TRACKS = [
    { name:'네온 댄스', bpm:126, swing:0, chords:[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,67]], roots:[33,29,36,31],
      lead:[[76,0,0,74,0,0,72,0,74,0,0,76,0,0,79,0],[76,0,0,72,0,0,69,0,72,0,74,0,72,0,0,0],[79,0,0,76,0,0,74,0,76,0,0,79,0,0,83,0],[81,0,0,79,0,0,74,0,76,0,74,0,71,0,0,0]] },
    { name:'트랩 비트', bpm:142, swing:0, chords:[[62,65,69],[58,62,65],[55,58,62],[57,61,64]], roots:[38,34,31,33],
      lead:[[74,0,0,0,77,0,0,0,81,0,0,79,0,0,77,0],[74,0,0,0,77,0,0,0,82,0,0,81,0,0,77,0],[74,0,0,0,79,0,0,0,82,0,0,81,0,0,79,0],[73,0,0,0,76,0,0,0,81,0,0,79,0,76,0,0]] },
    { name:'시티팝 드라이브', bpm:112, swing:.08, chords:[[65,69,72,76],[64,67,71,74],[62,65,69,72],[60,64,67,71]], roots:[29,28,26,36],
      lead:[[0,0,84,0,81,0,0,79,0,0,76,0,79,0,0,0],[0,0,83,0,79,0,0,76,0,0,74,0,76,0,0,0],[0,0,81,0,77,0,0,76,0,0,74,0,72,0,74,0],[76,0,0,79,0,0,83,0,84,0,0,0,0,0,0,0]] },
    { name:'로파이 힙합 (차분하게)', bpm:84, swing:.2, chords:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,65,69]], roots:[36,33,38,31],
      lead:[[79,0,0,0,76,0,0,0,0,0,74,0,72,0,0,0],[0,0,0,0,76,0,0,74,0,0,72,0,69,0,0,0],[77,0,0,0,76,0,0,0,0,0,74,0,72,0,0,0],[0,0,71,0,74,0,0,0,77,0,0,0,0,0,0,0]] }
  ];

  function band(ctx, out) {
    const bus = ctx.createGain(), duck = ctx.createGain(), echo = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; bus.connect(comp); comp.connect(out);
    duck.connect(bus); echo.delayTime.value = .27; fb.gain.value = .32; wet.gain.value = .3; echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(duck);
    const nb = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const env = (t, a, d, v) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; };
    function osc(type, f, t, a, d, v, cut, dest, det) {
      const o = ctx.createOscillator(), g = env(t, a, d, v); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
      if (cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(200, cut * .35), t + a + d); o.connect(l); l.connect(g); } else o.connect(g);
      g.connect(dest); o.start(t); o.stop(t + a + d + .05); return { o, g };
    }
    function noise(t, d, v, type, f) { const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = env(t, .002, d, v); s.buffer = nb; l.type = type; l.frequency.value = f; s.connect(l); l.connect(g); g.connect(bus); s.start(t, 0, d + .05); }
    const kick = (t, v) => { const { o } = osc('sine', 120, t, .003, .24, v, 0, bus); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(46, t + .09); };
    const pump = (t, deep) => { duck.gain.setValueAtTime(deep, t); duck.gain.linearRampToValueAtTime(1, t + .2); };
    const clap = (t, v) => { noise(t, .13, v, 'bandpass', 1700); noise(t + .012, .1, v * .6, 'bandpass', 2300); };
    const hat = (t, v, d) => noise(t, d || .035, v, 'highpass', 7500);
    const sub = (n, t, d, v) => { const { o } = osc('sine', hz(n), t, .008, d, v, 0, bus); o.frequency.setValueAtTime(hz(n) * 1.5, t); o.frequency.exponentialRampToValueAtTime(hz(n), t + .05); osc('triangle', hz(n + 12), t, .006, d * .7, v * .3, 700, bus); };
    const pluck = (n, t, d, v, type) => { osc(type || 'square', hz(n), t, .005, d, v, 3200, duck); osc('sine', hz(n), t, .005, d, v * .7, 0, echo); };
    const stack = (c, t, d, v, cut) => c.forEach(n => { osc('sawtooth', hz(n), t, .01, d, v, cut, duck, -9); osc('sawtooth', hz(n), t, .01, d, v, cut, duck, 9); });
    const keys = (c, t, d, v) => c.forEach((n, i) => { osc('triangle', hz(n), t + i * .012, .01, d, v, 1500, duck); osc('sine', hz(n + 12), t + i * .012, .01, d * .5, v * .3, 0, duck); });

    // step: 처음부터 센 16분음표 번호, s: 한 칸 길이(초)
    return function (k, step, t, s) {
      const T = TRACKS[k], i = step % 16, bar = Math.floor(step / 16), c = T.chords[bar % 4], root = T.roots[bar % 4], part = Math.floor(bar / 8) % 3, m = T.lead[bar % 4][i];
      if (i % 2) t += s * T.swing;
      const intro = bar < 2, fill = bar % 8 === 7 && i >= 12;
      if (k === 0) {
        if (i % 4 === 0) { kick(t, .75); pump(t, .3); }
        if (!intro && (i === 4 || i === 12)) clap(t, .3);
        if (i % 4 === 2) hat(t, .13, .07); else if (!intro) hat(t, .04);
        if (i % 4 !== 0 && i % 2 === 0) sub(root + (i % 8 === 6 ? 12 : 0), t, s * 1.6, .42);
        if ([0, 3, 6, 10, 13].includes(i)) stack(c, t, s * 2.3, .035, part === 1 ? 1500 : 3000);
        if (m && !intro && part !== 1) pluck(m, t, s * 2.4, .085);
        if (part === 1 && i % 2 === 0) pluck(c[(i / 2) % 4] + 12, t, s * 1.5, .06, 'triangle');
        if (fill) clap(t, .1 + (i - 12) * .04);
      } else if (k === 1) {
        if ([0, 7, 10].includes(i) && !(i === 7 && bar % 2)) { kick(t, .7); sub(root, t, i === 10 ? s * 5 : s * 6, .5); }
        if (i === 8) clap(t, .36);
        if (i % 2 === 0) hat(t, .1);
        if (!intro && ((bar % 2 && i === 6) || (bar % 4 === 3 && i === 14))) for (let r = 1; r < 6; r++) hat(t + r * s / 3, .035 + r * .012, .02);
        if (i === 0) keys(c, t, s * 15, .06);
        if (m) { osc('sine', hz(m), t, .003, s * 5, .15, 0, duck); osc('sine', hz(m) * 2.76, t, .002, s * 1.5, .035, 0, duck); osc('sine', hz(m), t, .003, s * 3, .07, 0, echo); }
        if (part === 1 && i % 4 === 2) pluck(c[(i >> 2) % 3] + 12, t, s, .04, 'square');
      } else if (k === 2) {
        if (i === 0 || i === 8 || (i === 11 && bar % 2)) { kick(t, .65); pump(t, .6); }
        if (i === 4 || i === 12) clap(t, .3);
        hat(t, i % 4 === 2 ? .12 : .045, i % 4 === 2 ? .08 : .03);
        if ([0, 3, 6, 8, 11, 14].includes(i)) sub(root + ([3, 11].includes(i) ? 12 : i === 14 ? 7 : 0), t, s * 1.8, .4);
        if ([2, 5, 10, 13].includes(i)) { stack(c, t, s * 1.4, .026, 3600); keys(c, t, s * 2, .035); }
        if (m && !intro) pluck(m, t, s * 2.6, .07, part === 1 ? 'triangle' : 'sawtooth');
        if (fill) clap(t, .16);
      } else {
        if (i === 0 || i === 10 || (i === 7 && bar % 2)) kick(t, .6);
        if (i === 4 || i === 12) { noise(t, .16, .22, 'bandpass', 1300); osc('triangle', 190, t, .002, .09, .15, 0, bus); }
        if (i % 2 === 0) hat(t, i % 4 ? .07 : .045);
        if (i === 0) keys(c, t, s * 9, .1); if (i === 10) keys(c, t, s * 5, .07);
        if (i === 0 || i === 7 || i === 10) sub(root, t, s * 4, .42);
        if (m && !intro) pluck(m, t, s * 3.5, .09, 'triangle');
        if (i % 8 === 5) noise(t, .02, .02, 'highpass', 3000);
      }
    };
  }

  let ctx, master, fx, play, timer, step = 0, nextT = 0, vol = .35, fast = false, cur = 0;
  const level = v => v * .75;
  function ready() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); fx = ctx.createGain(); master.gain.value = level(vol); fx.gain.value = vol * .6; master.connect(ctx.destination); fx.connect(ctx.destination); play = band(ctx, master); }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function schedule() { while (nextT < ctx.currentTime + 1.2) { const s = 60 / (TRACKS[cur].bpm * (fast ? 1.08 : 1)) / 4; play(cur, step, nextT, s); nextT += s; step++; } }
  function tone(n, t, d, v, type) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'triangle'; o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(fx); o.start(t); o.stop(t + d + .05); }
  let lastPick = -1;
  window.Sound = {
    tracks: TRACKS.map(t => t.name),
    // -1이면 앞 판과 다른 곡을 무작위로
    choose(i) { if (i < 0) { do i = Math.floor(Math.random() * TRACKS.length); while (i === lastPick); } lastPick = i; if (i !== cur) { cur = i; step = 0; } },
    play() { ready(); if (timer) return; step = 0; master.gain.cancelScheduledValues(0); master.gain.setTargetAtTime(level(vol), ctx.currentTime, .02); nextT = ctx.currentTime + .08; schedule(); timer = setInterval(schedule, 300); },
    // 미리 예약된 소리까지 바로 조용해지도록 새 악단으로 바꾼다
    stop() { fast = false; if (!timer) return; clearInterval(timer); timer = null; const old = master; old.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => old.disconnect(), 1500); master = ctx.createGain(); master.gain.value = level(vol); master.connect(ctx.destination); play = band(ctx, master); },
    hurry(on) { fast = on; },
    volume(v) { vol = v; if (ctx) { master.gain.setTargetAtTime(level(v), ctx.currentTime, .05); fx.gain.value = v * .6; } },
    effect(kind, n) { ready(); const t = ctx.currentTime;
      // 연속 성공할수록 음이 한 칸씩 올라가고, 5개째에 화음이 터진다
      if (kind === 'ok') tone([72, 74, 76, 79, 81][n || 0], t, .14, .3); if (kind === 'gold') { tone(84, t, .15, .3); tone(91, t + .07, .3, .3); } if (kind === 'wrong') tone(48, t, .12, .22, 'sine');
      if (kind === 'prize') for (let i = 0; i < 3 + n; i++) tone([72, 76, 79, 84, 88, 91, 96][i], t + i * .06, .35, .3);
      if (kind === 'beep') tone(72, t, .2, .4); if (kind === 'go') { tone(84, t, .6, .4); tone(79, t, .6, .3); } if (kind === 'end') [72, 76, 79, 84].forEach((n, i) => tone(n, t + i * .13, .7, .35)); },
    // 시험용: 소리를 내지 않고 파형만 만든다
    async render(i, sec) { const oc = new OfflineAudioContext(1, 44100 * sec, 44100), g = oc.createGain(); g.gain.value = level(.35); g.connect(oc.destination); const b = band(oc, g), s = 60 / TRACKS[i].bpm / 4; for (let k = 0; k * s < sec; k++) b(i, k, .05 + k * s, s); return (await oc.startRendering()).getChannelData(0); }
  };
})();
