// 산성비 게임 엔진. 실제 글쇠 위치(event.code)로 판정하므로 한/영 키 상태와 상관없이 칠 수 있다.
(function () {
  const T = window.Taja;
  const LANES = 9;
  // 연속 성공 보상: 5개마다. 20번 뒤로는 계속 마지막 줄
  const REWARDS = [
    { at:5,  say:'좋아!',      plus:10, bits:16, colors:['#0f9d63','#ffd65c'] },
    { at:10, say:'대박!',      plus:20, bits:28, colors:['#1f6fe0','#ffd65c','#46d39a'] },
    { at:15, say:'실화냐?!',    plus:30, bits:42, colors:['#ff9500','#ff5d86','#5aa9ff'] },
    { at:20, say:'FEVER!!',    plus:50, bits:64, colors:['#ff5d86','#ff9500','#1f6fe0','#0f9d63','#9b5de5'] }
  ];
  const UMBRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 13a10 9 0 0 1 20 0q-1.7-1.6-3.3 0-1.7-1.6-3.4 0-1.6-1.6-3.3 0-1.7-1.6-3.3 0-1.7-1.6-3.4 0-1.6-1.6-3.3 0z" fill="currentColor"/><path d="M12 13v6.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  class RainGame {
    // o: { field, typed, keyboard, lang, stage, keyHelp, stats, onStats, onNotice }
    constructor(o) {
      Object.assign(this, o);
      this.words = T.wordList(o.lang, o.stage); this.recent = [];
      this.stats = Object.assign({ score:0, ok:0, miss:0, best:0, combo:0 }, o.stats || {});
      this.level = 1; this.run = 0; this.lost = 0; this.wrongRun = 0; this.lockUntil = 0;
      this.drops = []; this.buf = []; this.count = 0; this.nextSpawn = 0; this.lanes = Array(LANES).fill(-9);
      this.running = false; this.umbrella = true;
      this.onKeyDown = e => this.key(e);
      this.frame = t => this.tick(t);
      this.buildKeyboard();
    }
    // 속도가 오르면 하늘빛이 바뀐다 (파란 하늘 → 벚꽃 하늘 → 무지개)
    mood() { this.field.dataset.sky = this.level >= 8 ? 3 : this.level >= 4 ? 2 : 1; }
    start() {
      this.mood(); this.showCombo();
      this.running = true; this.last = performance.now(); this.t = 0; this.nextSpawn = 0;
      addEventListener('keydown', this.onKeyDown);
      requestAnimationFrame(this.frame);
    }
    stop() {
      this.running = false; this.field.dataset.fire = 0; this.comboEl.textContent = '';
      removeEventListener('keydown', this.onKeyDown);
      this.drops.forEach(d => d.el.remove()); this.drops = []; this.buf = [];
      this.showTyped(); this.guide();
    }

    // ── 난이도: 잘 치면 빨라지고, 놓치면 느려진다 ──
    fallTime() { return 14 * Math.pow(0.9, this.level - 1); }
    spawnGap() { return Math.max(0.9, 2.9 * Math.pow(0.86, this.level - 1)); }
    maxDrops() { return Math.min(8, 4 + this.level); }

    pick() {
      const clash = seq => this.drops.some(d => { const n = Math.min(d.seq.length, seq.length); for (let i=0;i<n;i++) if (d.seq[i]!==seq[i]) return false; return true; });
      for (let i=0;i<30;i++) {
        const w = this.words[Math.floor(Math.random()*this.words.length)], k = T.toKeys(w, this.lang);
        if (!k || this.recent.includes(w) || clash(k.seq)) continue;
        this.recent.push(w); if (this.recent.length > 15) this.recent.shift();
        return { text:w, seq:k.seq, shown:k.shown };
      }
      return null;
    }
    spawn() {
      const d = this.pick(); if (!d) return;
      // 가장 오래 비어 있던 줄 가운데 하나를 골라 겹치지 않게 한다
      const order = this.lanes.map((t,i)=>[t+Math.random()*0.5,i]).sort((a,b)=>a[0]-b[0]);
      const lane = order[Math.floor(Math.random()*3)][1];
      this.lanes[lane] = this.t;
      d.gold = (++this.count % 15 === 0);
      d.y = 0; d.speed = 1 / this.fallTime();
      d.el = document.createElement('div');
      d.el.className = 'drop' + ' word' + (d.gold ? ' gold' : '');
      d.el.innerHTML = '<b></b><span></span>'; d.el.lastChild.textContent = d.text;
      this.field.appendChild(d.el);
      const W = this.field.clientWidth, w = d.el.offsetWidth;
      d.x = Math.max(6, Math.min(W - w - 6, (lane + 0.5) * W / LANES - w / 2));
      d.h = d.el.offsetHeight;
      d.y = d.h / (this.field.clientHeight - 26) + 0.01; // 처음부터 글자가 다 보이게
      this.place(d); this.drops.push(d);
    }
    place(d) { d.el.style.transform = `translate(${d.x}px,${d.y * (this.field.clientHeight - 26) - d.h}px)`; }

    tick(now) {
      if (!this.running) return;
      const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.t += dt;
      this.nextSpawn -= dt;
      if ((this.nextSpawn <= 0 || this.drops.length < 2) && this.drops.length < this.maxDrops()) { this.spawn(); this.nextSpawn = this.spawnGap(); }
      for (const d of this.drops.slice()) {
        d.y += d.speed * dt; this.place(d);
        if (d.y >= 1) this.miss(d);
      }
      if (!this.buf.length && now - (this.guideAt || 0) > 200) { this.guideAt = now; this.guide(); }
      requestAnimationFrame(this.frame);
    }

    matches(buf) { return this.drops.filter(d => buf.every((k,i) => d.seq[i] === k)).sort((a,b)=>b.y-a.y); }

    key(e) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (['Backspace','Space','Enter','Escape','Tab','Quote','Slash'].includes(e.code)) e.preventDefault();
      if (!this.running || e.repeat) return;
      if (e.code === 'Backspace') { this.buf.pop(); this.showTyped(); this.guide(); return; }
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') { this.buf = []; this.showTyped(); this.guide(); return; }
      if (!T.KEYS[e.code]) return;
      e.preventDefault();
      if (performance.now() < this.lockUntil) return;
      let tok = e.code;
      // Shift 글자가 있는 글쇠만 Shift를 구분한다
      const hasShift = this.lang === 'ko' ? !!T.KEYS[e.code][1] : /^Key/.test(e.code);
      const next = this.buf.concat(tok), nextS = this.buf.concat(tok + '^');
      if (e.shiftKey && hasShift) tok += '^';
      const buf = tok.endsWith('^') ? nextS : next;
      const m = this.matches(buf);
      this.flashKey(e.code, m.length > 0);
      if (!m.length) return this.wrong();
      this.wrongRun = 0; this.stats.ok++; this.buf = buf;
      const done = m.find(d => d.seq.length === buf.length);
      if (done) this.clear(done);
      this.showTyped(); this.guide(); this.onStats(this.stats);
    }
    wrong() {
      const s = this.stats;
      s.miss++; this.slip(); s.score = Math.max(0, s.score - 5); this.run = 0;
      this.typed.classList.remove('shake'); void this.typed.offsetWidth; this.typed.classList.add('shake');
      // 아무 글쇠나 마구 누르는 것을 막는다
      if (++this.wrongRun >= 5) { this.wrongRun = 0; this.lockUntil = performance.now() + 1500; this.onNotice('잠깐! 화면의 글자를 보고 천천히'); }
      this.sound && this.sound('wrong'); this.onStats(s);
    }
    clear(d) {
      const s = this.stats; let pts = 10 * d.seq.length * (d.gold ? 3 : 1);
      s.combo++; s.best = Math.max(s.best, s.combo);
      const prize = s.combo % 5 === 0 ? REWARDS[Math.min(REWARDS.length, s.combo / 5) - 1] : null;
      if (prize) pts += prize.plus;
      s.score += pts; this.buf = []; this.lost = 0;
      this.drops.splice(this.drops.indexOf(d), 1);
      const el = d.el; el.classList.add('pop'); el.lastChild.textContent = '+' + pts; el.firstChild.textContent = '';
      setTimeout(() => el.remove(), 420);
      if (++this.run >= 6) { this.run = 0; if (this.level < 14) { this.level++; this.mood(); } }
      this.showCombo(true); if (prize) this.celebrate(prize, s.combo);
      if (this.sound) { if (prize) this.sound('prize', Math.min(4, s.combo / 5)); else this.sound(d.gold ? 'gold' : 'ok', s.combo % 5); }
    }

    // 실수(오타나 놓친 낱말). 이어 가던 연속마다 한 번은 우산이 막아 준다.
    slip() {
      if (this.stats.combo > 0 && this.umbrella) {
        this.umbrella = false; this.onNotice('우산이 막아 줬어요! 연속 유지'); this.showCombo();
      } else { this.stats.combo = 0; this.umbrella = true; this.showCombo(); }
    }

    // ── 연속 성공 연출 ──
    // 배경의 큰 숫자와 다음 보상까지 남은 칸
    showCombo(bump) {
      const n = this.stats.combo, el = this.comboEl;
      this.field.dataset.fire = Math.min(4, Math.floor(n / 5));
      if (n < 2) { el.textContent = ''; return; }
      const full = n % 5 || 5;
      el.innerHTML = `<b>${n}</b><span>${[1,2,3,4,5].map(i => `<i class="${i <= full ? 'on' : ''}"></i>`).join('')}</span><em class="${this.umbrella ? '' : 'used'}">${UMBRELLA}${this.umbrella ? '실수 한 번 OK' : '이제 조심!'}</em>`;
      if (bump && !calm) el.firstChild.animate([{ transform:'scale(1.35)' }, { transform:'scale(1)' }], { duration:220, easing:'ease-out' });
    }
    celebrate(p, n) {
      const f = this.field, W = f.clientWidth, H = f.clientHeight, big = document.createElement('div');
      big.className = 'cheer c' + Math.min(4, n / 5); big.innerHTML = `<b>${p.say}</b><span>${n}번 연속 +${p.plus}</span>`; f.appendChild(big);
      setTimeout(() => big.remove(), 1000);
      if (calm) return;
      big.animate([{ transform:'translate(-50%,-50%) scale(.3) rotate(-6deg)', opacity:0 }, { transform:'translate(-50%,-50%) scale(1.18) rotate(2deg)', opacity:1, offset:.22 }, { transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.75 }, { transform:'translate(-50%,-90%) scale(1)', opacity:0 }], { duration:1000, easing:'ease-out' });
      for (let i = 0; i < p.bits; i++) {
        const b = document.createElement('i'), a = Math.random() * 6.283, r = (.25 + Math.random() * .75) * Math.min(W * .45, 260 + n * 12), x = Math.cos(a) * r, y = Math.sin(a) * r * .7;
        b.className = 'bit'; b.style.cssText = `left:${W/2}px;top:${H*.42}px;background:${p.colors[i % p.colors.length]};width:${7+Math.random()*8}px;height:${7+Math.random()*8}px;border-radius:${i%2?'50%':'2px'}`;
        f.appendChild(b);
        b.animate([{ transform:'translate(0,0) scale(1)', opacity:1 }, { transform:`translate(${x}px,${y}px) rotate(300deg) scale(1)`, opacity:1, offset:.6 }, { transform:`translate(${x*1.1}px,${y+90}px) rotate(500deg) scale(.4)`, opacity:0 }], { duration:800 + Math.random() * 500, easing:'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => b.remove();
      }
      if (n >= 15) f.animate([{ transform:'translate(0,0)' }, { transform:'translate(-5px,3px)' }, { transform:'translate(5px,-3px)' }, { transform:'translate(-3px,2px)' }, { transform:'translate(0,0)' }], { duration:260 });
    }
    miss(d) {
      this.drops.splice(this.drops.indexOf(d), 1);
      d.el.classList.add('splash'); setTimeout(() => d.el.remove(), 350);
      this.slip(); this.run = 0;
      if (this.buf.length && !this.matches(this.buf).length) { this.buf = []; this.showTyped(); }
      if (++this.lost >= 3) { this.lost = 0; if (this.level > 1) { this.level--; this.mood(); } }
      this.guide(); this.onStats(this.stats);
    }

    showTyped() {
      const m = this.buf.length ? this.matches(this.buf) : [];
      this.typed.textContent = m.length ? m[0].shown[this.buf.length] : '';
      for (const d of this.drops) {
        const on = m.includes(d); d.el.classList.toggle('aim', on);
        const n = on ? this.solid(d, this.buf.length) : 0; // 다 친 글자까지 색을 바꾼다
        d.el.firstChild.textContent = d.text.slice(0, n); d.el.lastChild.textContent = d.text.slice(n);
      }
    }
    solid(d, n) { const s = d.shown[n]; let i = 0; while (i < s.length && s[i] === d.text[i]) i++; return i; }

    // ── 화면 자판 ──
    buildKeyboard() {
      const kb = this.keyboard; kb.innerHTML = ''; this.caps = {};
      T.ROWS.forEach((row, r) => {
        const el = document.createElement('div'); el.className = 'kb-row r' + r;
        row.forEach(k => {
          const c = document.createElement('i'); c.className = 'cap f' + T.FINGER[k] + (k==='KeyF'||k==='KeyJ' ? ' bump' : '');
          const s = T.KEYS[k][1];
          c.innerHTML = this.lang === 'ko' && s ? `<em>${s}</em>${T.KEYS[k][0]}` : T.label(k, this.lang);
          el.appendChild(c); this.caps[k] = c;
        });
        kb.appendChild(el);
      });
      this.tip = document.createElement('p'); this.tip.className = 'kb-tip'; kb.appendChild(this.tip);
    }
    // 자판 도움: on 항상 / auto 실력이 오르면 사라짐 / off 숨김
    helpStep() { return this.keyHelp === 'on' ? 0 : this.keyHelp === 'off' ? 3 : this.level <= 3 ? 0 : this.level <= 5 ? 1 : 2; }
    guide() {
      const step = this.helpStep();
      this.keyboard.dataset.step = step;
      if (this.lit) { this.lit.classList.remove('next'); this.lit = null; }
      this.tip.textContent = step === 0 ? '' : step === 1 ? '이제 위치를 떠올려 보세요' : '자판 그림 없이 도전!';
      if (step > 0 || !this.running) return;
      const d = this.buf.length ? this.matches(this.buf)[0] : this.drops.slice().sort((a,b)=>b.y-a.y)[0];
      if (!d) return;
      const tok = d.seq[this.buf.length], code = tok.replace('^','');
      this.lit = this.caps[code]; this.lit.classList.add('next');
      this.tip.innerHTML = `<b>${T.label(tok,this.lang)}</b> ${T.FINGER_NAMES[T.FINGER[code]]}${tok.endsWith('^') ? ' + Shift' : ''}`;
    }
    flashKey(code, good) {
      const c = this.caps[code]; if (!c) return;
      c.classList.add(good ? 'good' : 'bad'); setTimeout(() => c.classList.remove('good','bad'), 140);
    }
  }
  window.RainGame = RainGame;
})();
