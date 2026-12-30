(function () {
  const $ = id => document.getElementById(id), T = window.Taja; let store = null; // 입장할 때 연결한다. 혼자 연습은 Firebase에 접속하지 않는다.
  let code, meta, team, stats, game, round, joined = false, online = true, offs = [], cd, lastSent = '', live = { a:0, b:0 }, nick = '';
  const now = () => store ? store.now() : Date.now(); let solo = null;
  $('demo').hidden = !IS_DEMO;
  const show = id => ['s-join','s-wait','s-play','s-solo'].forEach(s => $(s).hidden = s !== id);
  const P = s => `rooms/${code}/${s}`, mine = s => P(`players/${store.uid}/${s}`);
  try { $('nick').value = localStorage.getItem('taja-nick') || ''; } catch (e) {}
  const q = new URLSearchParams(location.search).get('code'); if (/^\d{4}$/.test(q || '')) $('code').value = q;
  ($('code').value ? $('nick') : $('code')).focus();
  $('code').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.value.length === 4) $('nick').focus(); });

  const BAD = /시발|씨발|ㅅㅂ|병신|ㅂㅅ|개새|새끼|지랄|존나|좆|fuck|shit|bitch/i;
  $('joinForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = m => $('joinErr').textContent = m;
    nick = $('nick').value.trim().replace(/\s+/g, ' ').slice(0, 8); const c = $('code').value;
    if (!/^\d{4}$/.test(c)) return err('화면에 보이는 숫자 4자리를 넣어 주세요.');
    if (!nick) return err('닉네임을 넣어 주세요.');
    if (BAD.test(nick)) return err('친구들이 함께 보는 이름이에요. 다른 닉네임으로 해 주세요.');
    err(''); $('joinBtn').disabled = true; $('joinBtn').textContent = '들어가는 중…';
    try {
      connect(); await limit(store.signIn()); code = c;
      const m = await limit(store.get(P('meta')));
      if (!m) { err('그런 방이 없어요. 입장 코드를 다시 확인해 주세요.'); return; }
      const old = await limit(store.get(P('players/' + store.uid)));
      if (old && old.nick) nick = old.nick; // 다시 들어온 학생은 원래 자리로
      else await limit(store.update(P('players/' + store.uid), { nick, online:true }));
      try { localStorage.setItem('taja-nick', nick); } catch (e) {}
      enter();
    } catch (x) {
      console.error(x);
      err(x.message === 'slow' ? '연결이 되지 않아요. 인터넷을 확인하고 다시 눌러 주세요. 계속 안 되면 선생님께 알려 주세요.' : '들어가지 못했어요. 다시 눌러 보고, 계속 안 되면 선생님께 알려 주세요.');
    } finally { $('joinBtn').disabled = false; $('joinBtn').textContent = '입장하기'; }
  });
  $('sfx').onchange = e => { if (e.target.checked) { Sound.volume(.4); Sound.effect('prize', 1); } };
  const limit = p => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('slow')), 12000))]);

  function connect() {
    if (store) return; store = makeStore('student');
    store.onConnection(ok => { online = ok; $('offline').hidden = ok || !joined; if (ok && joined) hello(); });
  }
  function hello() { store.leaveFlag(mine('online')); store.set(mine('online'), true).catch(() => {}); send(true); }

  function enter() {
    joined = true; round = null; team = null; meta = null; hello(); show('s-wait'); $('myStats').hidden = true; render();
    offs = [
      store.on(mine('team'), v => { team = v; if (v != null && !sawTeam) sawTeam = true; render(); sync(); }),
      store.on(mine('nick'), v => { if (v == null) { if (sawNick) leave('선생님이 내보냈거나 방이 닫혔어요. 다시 하려면 입장 코드를 넣어 주세요.'); } else { sawNick = true; nick = v; render(); } }),
      store.on(P('meta'), v => { if (!v) { if (meta) leave('방이 닫혔어요. 수고했어요!'); return; } meta = v; render(); sync(); }),
      store.on(P('live'), v => { live = v || { a:0, b:0 }; tug(); })
    ];
  }
  let sawTeam = false, sawNick = false;
  function leave(msg) {
    if (!joined) return; joined = false; sawTeam = sawNick = false; offs.forEach(f => f()); stopGame(); meta = null; hideRank(); Banner.reset();
    $('code').value = ''; show('s-join'); $('joinErr').textContent = msg; $('code').focus();
  }
  const cls = () => team === 'b' ? 'B' : 'A';
  function render() {
    $('waitBox').className = 'wait ' + (team ? cls() : ''); $('s-play').className = 'play ' + cls();
    const name = meta && team ? meta['team' + cls()] : '';
    $('wTeam').textContent = name || '팀을 정하는 중'; $('pTeam').textContent = name; $('wMe').textContent = nick;
    if (meta && meta.state === 'lobby') { $('wMsg').textContent = `${meta.lang === 'ko' ? '한글' : '영문'} · ${T.stageName(meta.lang, meta.stage)}. 선생님이 시작하면 바로 게임이 열립니다.`; }
    else if (!meta || !team) $('wMsg').textContent = '선생님 화면에서 팀을 정하고 있어요.';
    if (meta) Banner.set(meta.banner);
    if (meta && meta.state === 'ended') showEnd(); else hideRank();
  }
  function tug() {
    const a = live.a || 0, b = live.b || 0;
    $('tugA').textContent = a; $('tugB').textContent = b;
    $('tugA').style.flexGrow = a + 50; $('tugB').style.flexGrow = b + 50;
  }

  // 방 상태에 맞춰 게임을 시작하거나 끝낸다
  async function sync() {
    if (!meta || !team) return;
    if (meta.state !== 'playing') { if (game) stopGame(); if (meta.state === 'lobby' && $('s-play').hidden === false) show('s-wait'); return; }
    if (round === meta.round || now() >= meta.endAt) return;
    round = meta.round; const my = round;
    let saved = null; try { saved = await store.get(mine('stats')); } catch (e) {}
    if (my !== round || !joined) return;
    begin(saved);
  }
  // 새로고침해도 마지막 점수가 남도록 이 컴퓨터에도 잠깐 적어 둔다
  const tag = () => solo ? 'solo' : `${store.uid}/${code}/${meta.createdAt}/${meta.round}`;
  function keep(s) { if (solo) return; try { localStorage.setItem('taja-now', JSON.stringify({ tag:tag(), s })); } catch (e) {} }
  function begin(saved) {
    try { const k = solo ? null : JSON.parse(localStorage.getItem('taja-now')); if (k && k.tag === tag() && (!saved || k.s.ok > saved.ok)) saved = k.s; } catch (e) {}
    show('s-play'); stopGame(); lastSent = ''; $('tug').hidden = !!solo; $('soloBar').hidden = !solo; if (!solo) tug(); $('myStats').hidden = true;
    if (document.activeElement) document.activeElement.blur(); // 입력창이 남아 있으면 한글 입력기가 글쇠를 가로챈다
    game = new RainGame({
      field:$('field'), typed:$('typed'), keyboard:$('keyboard'), lang:meta.lang, stage:meta.stage, keyHelp:meta.help, stats:saved,
      onStats:s => { stats = s; keep(s); if (solo) soloCheck(s); $('pScore').textContent = s.score; $('pCombo').textContent = s.combo > 1 ? `${s.combo}연속` : ''; },
      onNotice:notice, comboEl:$('combo'), sound:(k, n) => { if ($(solo ? 'qSfx' : 'sfx').checked) Sound.effect(k, n); }
    });
    game.onStats(stats = game.stats);
    clearInterval(cd); let started = false, n = 0;
    const clock = () => {
      const t = now(), left = Math.max(0, meta.endAt - t);
      if (t < meta.startAt) { const c = Math.ceil((meta.startAt - t) / 1000); $('count').hidden = false; $('count').textContent = Math.min(c, 5); }
      else if (!started) { started = true; $('count').hidden = true; game.start(); if (solo && $('qBgm').checked) { Sound.volume(.35); Sound.choose(-1); Sound.play(); } }
      $('pTime').textContent = fmt(Math.min(left, meta.endAt - meta.startAt)); $('pTime').classList.toggle('hurry', left < 30000);
      if (started && ++n % 20 === 0) send();
      $('pTime').classList.toggle('last', started && left < 10000);
      if (left <= 0) timeUp();
      if (left <= 0 && solo) { stopGame(); return soloEnd(); }
      if (left <= 0) { stopGame(); send(true); show('s-wait'); showEnd(); }
    };
    clock(); if (left0()) cd = setInterval(clock, 100);
  }
  // 끝난 것을 확실히 알 수 있게 화면 전체에 3초 동안 띄운다
  let tut; function timeUp() {
    $('timeupScore').textContent = `내 점수 ${stats.score}점`; $('timeup').hidden = false; clearTimeout(tut); tut = setTimeout(() => $('timeup').hidden = true, 3000);
    if ($(solo ? 'qSfx' : 'sfx').checked) Sound.effect('end');
  }
  const left0 = () => meta.endAt > now();
  function stopGame() { clearInterval(cd); if (game) { game.stop(); game = null; } $('count').hidden = true; }
  function send(force) {
    if (!joined || !stats || !meta || meta.state !== 'playing' || now() < meta.startAt) return;
    const s = { score:stats.score, ok:stats.ok, miss:stats.miss, best:stats.best, combo:stats.combo }, j = JSON.stringify(s);
    if (j === lastSent && !force) return; lastSent = j;
    store.set(mine('stats'), s).catch(() => { lastSent = ''; });
  }
  let nt; function notice(t) { $('notice').textContent = t; $('notice').hidden = false; clearTimeout(nt); nt = setTimeout(() => $('notice').hidden = true, 1300); }
  const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // ── 혼자 연습 ──
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const pickd = n => { const e = document.querySelector(`input[name=${n}]:checked`); return e && e.value; };
  const radios = (box, name, list, val) => { $(box).innerHTML = list.map(([v, t, s]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${t}${s ? `<small>${s}</small>` : ''}</span></label>`).join(''); };
  const key = o => `${o.lang}-${o.stage}-${o.min}`;
  function drawSolo() {
    const o = Object.assign({ lang:'ko', stage:1, min:3, help:'auto' }, read('taja-solo-set', {}));
    radios('qLang', 'qlang', [['ko','한글'],['en','영문']], o.lang); radios('qMin', 'qmin', [[1,'1분'],[3,'3분'],[5,'5분']], o.min);
    radios('qHelp', 'qhelp', [['auto','점점 사라지게'],['on','항상 보이기'],['off','숨기기']], o.help); drawSoloStages(o.stage);
  }
  // 단계마다 고른 시간의 최고 기록을 함께 보여 준다
  function drawSoloStages(stage) {
    const lang = pickd('qlang'), min = pickd('qmin'), rec = read('taja-solo-best', {}), cur = stage || pickd('qstage');
    radios('qStage', 'qstage', T.STAGES.map((s, i) => { const r = rec[key({ lang, stage:i+1, min })]; return [i+1, `${i+1}. ${T.stageName(lang, i+1)}`, r ? `최고 ${r.score}점 · ${r.kpm}타` : s[lang]]; }), cur);
  }
  $('qLang').addEventListener('change', () => drawSoloStages()); $('qMin').addEventListener('change', () => drawSoloStages());
  // 현수막 글자: 이 브라우저의 혼자 연습 화면에만 적용된다
  const bannerText = () => read('taja-banner', '') || Banner.base;
  $('qBanner').oninput = e => { const t = e.target.value.trim(); if (BAD.test(t)) return; write('taja-banner', t); Banner.set(bannerText()); };
  $('qBanner').onblur = e => { e.target.value = bannerText(); };
  $('qBannerReset').onclick = () => { write('taja-banner', ''); $('qBanner').value = Banner.base; Banner.set(Banner.base); };
  $('soloBtn').onclick = () => { drawSolo(); $('qBanner').value = bannerText(); Banner.set(bannerText()); $('soloResult').hidden = true; show('s-solo'); scrollTo(0, 0); };
  $('soloExit').onclick = () => { Banner.reset(); solo = meta = null; show('s-join'); };
  $('soloStart').onclick = () => {
    const o = { lang:pickd('qlang'), stage:+pickd('qstage'), min:+pickd('qmin'), help:pickd('qhelp') }; write('taja-solo-set', o);
    if ($('qSfx').checked) { Sound.volume(.4); Sound.effect('beep'); }
    const old = read('taja-solo-best', {})[key(o)]; solo = { ...o, old:old || null, beat:false };
    const startAt = now() + 3000; stats = null; team = null;
    meta = { state:'solo', lang:o.lang, stage:o.stage, help:o.help, startAt, endAt:startAt + o.min * 60000 };
    $('s-play').className = 'play B'; $('pTeam').textContent = '혼자 연습';
    $('soloGoal').textContent = old ? `내 최고 기록 ${old.score}점` : '첫 기록에 도전!'; begin(null);
  };
  function soloCheck(s) {
    if (!solo.old || solo.beat || s.score <= solo.old.score) return;
    solo.beat = true; $('soloGoal').textContent = '최고 기록을 넘었어요! 계속 가요!'; notice('최고 기록 돌파!');
  }
  $('soloQuit').onclick = () => { stopGame(); Sound.stop(); solo = meta = null; $('soloResult').hidden = true; drawSolo(); show('s-solo'); };
  const cells = (s, min) => { const all = s.ok + s.miss; return [['점수', s.score], ['분당 타수', Math.round(s.ok / min)], ['정확도', all ? Math.round(s.ok / all * 100) + '%' : '-'], ['최고 연속', s.best]].map(x => `<div><b>${x[1]}</b>${x[0]}</div>`).join(''); };
  function soloEnd() {
    Sound.stop(); const o = solo, s = stats, kpm = Math.round(s.ok / o.min), isNew = s.score > (o.old ? o.old.score : 0);
    if (isNew) { const rec = read('taja-solo-best', {}); rec[key(o)] = { score:s.score, kpm }; write('taja-solo-best', rec); }
    $('soloHead').textContent = !isNew ? '수고했어요!' : o.old ? '최고 기록을 새로 썼어요!' : '첫 기록이 생겼어요!'; $('soloStats').innerHTML = cells(s, o.min);
    $('soloBest').textContent = isNew ? (o.old ? `이전 최고 ${o.old.score}점보다 ${s.score - o.old.score}점 올랐어요.` : '다음에는 이 기록을 넘어 보세요.') : o.old ? `내 최고 기록은 ${o.old.score}점이에요. ${o.old.score - s.score ? `${o.old.score - s.score}점 남았어요.` : '똑같이 해냈어요!'}` : '낱말을 하나라도 맞히면 기록이 남아요.';
    solo = meta = null; $('soloResult').hidden = false; drawSolo(); show('s-solo'); scrollTo(0, 0);
    // 게임이 끝날 때 누르던 엔터·스페이스가 바로 다음 판을 시작하지 않게 한다
    $('soloStart').disabled = true; setTimeout(() => { $('soloStart').disabled = false; }, 3000); $('soloStart').textContent = '한 판 더';
  }

  // ── 끝난 뒤 순위: 내 등수와 10등까지. 11등부터는 내 줄을 아래에 따로 보여 준다 ──
  let ranked = '';
  const hideRank = () => { ranked = ''; $('myRank').hidden = true; $('tipPic').hidden = false; };
  async function showRank() {
    const k = `${code}/${meta.createdAt}/${meta.round}`; if (ranked === k) return; ranked = k;
    let r = null; try { r = await store.get(P('result')); } catch (e) { console.error(e); }
    if (ranked !== k || !joined || !meta || meta.state !== 'ended') return;
    const l = (r && r.rank) || []; if (!l.length) { ranked = ''; return; }
    const me = l.find(x => x.id === store.uid), txt = document.createElement('span');
    const row = x => { txt.textContent = x.n; return `<li class="${x.t.toUpperCase()}${x.r <= 3 ? ' top' + x.r : ''}${x === me ? ' mine' : ''}"><i>${x.r}</i><b>${txt.innerHTML}</b><span>${x.s}점</span></li>`; };
    $('myPlace').innerHTML = me ? `${l.length}명 중 <b>${me.r}등</b>` : '개인 순위';
    $('rankList').innerHTML = l.slice(0, 10).map(row).join('') + (me && l.indexOf(me) >= 10 ? '<li class="dots">···</li>' + row(me) : '');
    $('myRank').hidden = false; $('tipPic').hidden = true;
  }
  function showEnd() {
    show('s-wait'); if (meta.state === 'ended') showRank();
    $('wMsg').textContent = meta.state === 'ended' ? '선생님이 다음 판을 준비하고 있어요.' : '끝! 점수를 모으는 중입니다. 앞 화면을 보세요.';
    if (!stats || round !== meta.round) return;
    $('myStats').innerHTML = cells(stats, (meta.endAt - meta.startAt) / 60000);
    $('myStats').hidden = false;
  }
})();
