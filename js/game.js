// 산성비 게임 엔진. 실제 글쇠 위치(event.code)로 판정하므로 한/영 키 상태와 상관없이 칠 수 있다.
(function () {
  const T = window.Taja;
  const LANES = 9;

  class RainGame {
    // o: { field, typed, keyboard, lang, stage, keyHelp, stats, onStats, onNotice }
    constructor(o) {
      Object.assign(this, o);
      this.pool = T.pool(o.lang, o.stage);
      this.isWord = !!this.pool.words;
      this.stats = Object.assign({ score:0, ok:0, miss:0, best:0, combo:0 }, o.stats || {});
      this.level = 1; this.run = 0; this.lost = 0; this.wrongRun = 0; this.lockUntil = 0;
      this.drops = []; this.buf = []; this.count = 0; this.nextSpawn = 0; this.lanes = Array(LANES).fill(-9);
      this.running = false;
      this.onKeyDown = e => this.key(e);
      this.frame = t => this.tick(t);
      this.buildKeyboard();
    }
    start() {
      this.running = true; this.last = performance.now(); this.t = 0; this.nextSpawn = 0;
      addEventListener('keydown', this.onKeyDown);
      requestAnimationFrame(this.frame);
    }
    stop() {
      this.running = false;
      removeEventListener('keydown', this.onKeyDown);
      this.drops.forEach(d => d.el.remove()); this.drops = []; this.buf = [];
      this.showTyped(); this.guide();
    }

    // ── 난이도: 잘 치면 빨라지고, 놓치면 느려진다 ──
    fallTime() { return (this.isWord ? 15 : 10) * Math.pow(0.9, this.level - 1); }
    spawnGap() { return Math.max(this.isWord ? 0.9 : 0.4, (this.isWord ? 3.2 : 1.7) * Math.pow(0.86, this.level - 1)); }
    maxDrops() { return Math.min(this.isWord ? 8 : 9, 4 + this.level); }

    pick() {
      const clash = seq => this.drops.some(d => { const n = Math.min(d.seq.length, seq.length); for (let i=0;i<n;i++) if (d.seq[i]!==seq[i]) return false; return true; });
      for (let i=0;i<30;i++) {
        if (this.isWord) {
          const w = this.pool.words[Math.floor(Math.random()*this.pool.words.length)], k = T.toKeys(w, this.lang);
          if (k && !clash(k.seq)) return { text:w, seq:k.seq, shown:k.shown };
        } else {
          const from = Math.random() < this.pool.freshRate ? this.pool.fresh : this.pool.old;
          const tok = from[Math.floor(Math.random()*from.length)];
          if (!clash([tok])) { const text = T.label(tok, this.lang); return { text, seq:[tok], shown:['', text] }; }
        }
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
      d.el.className = 'drop' + (d.gold ? ' gold' : '') + (this.isWord ? ' word' : '');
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
      s.miss++; s.combo = 0; s.score = Math.max(0, s.score - 5); this.run = 0;
      this.typed.classList.remove('shake'); void this.typed.offsetWidth; this.typed.classList.add('shake');
      // 아무 글쇠나 마구 누르는 것을 막는다
      if (++this.wrongRun >= 5) { this.wrongRun = 0; this.lockUntil = performance.now() + 1500; this.onNotice('잠깐! 화면의 글자를 보고 천천히'); }
      this.sound && this.sound('wrong'); this.onStats(s);
    }
    clear(d) {
      const s = this.stats; let pts = 10 * d.seq.length * (d.gold ? 3 : 1);
      s.combo++; s.best = Math.max(s.best, s.combo);
      if (s.combo % 10 === 0) { pts += 30; this.onNotice(`${s.combo}번 연속! +30`); }
      s.score += pts; this.buf = []; this.lost = 0;
      this.drops.splice(this.drops.indexOf(d), 1);
      const el = d.el; el.classList.add('pop'); el.lastChild.textContent = '+' + pts; el.firstChild.textContent = '';
      setTimeout(() => el.remove(), 420);
      if (++this.run >= 8) { this.run = 0; if (this.level < 14) this.level++; }
      this.sound && this.sound(d.gold ? 'gold' : 'ok');
    }
    miss(d) {
      this.drops.splice(this.drops.indexOf(d), 1);
      d.el.classList.add('splash'); setTimeout(() => d.el.remove(), 350);
      this.stats.combo = 0; this.run = 0;
      if (this.buf.length && !this.matches(this.buf).length) { this.buf = []; this.showTyped(); }
      if (++this.lost >= 3) { this.lost = 0; if (this.level > 1) this.level--; }
      this.guide(); this.onStats(this.stats);
    }

    showTyped() {
      const m = this.buf.length ? this.matches(this.buf) : [];
      this.typed.textContent = m.length ? m[0].shown[this.buf.length] : '';
      for (const d of this.drops) {
        const on = m.includes(d); d.el.classList.toggle('aim', on);
        if (this.isWord) { // 다 친 글자까지 색을 바꾼다
          const n = on ? this.solid(d, this.buf.length) : 0;
          d.el.firstChild.textContent = d.text.slice(0, n); d.el.lastChild.textContent = d.text.slice(n);
        }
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
