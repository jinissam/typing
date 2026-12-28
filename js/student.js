(function () {
  const $ = id => document.getElementById(id), T = window.Taja, store = makeStore('student');
  let code, meta, team, stats, game, round, joined = false, online = true, offs = [], cd, lastSent = '', live = { a:0, b:0 }, nick = '';
  $('demo').hidden = !IS_DEMO;
  const show = id => ['s-join','s-wait','s-play'].forEach(s => $(s).hidden = s !== id);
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
      await limit(store.signIn()); code = c;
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

  store.onConnection(ok => {
    online = ok; $('offline').hidden = ok || !joined;
    if (ok && joined) hello();
  });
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
    if (!joined) return; joined = false; sawTeam = sawNick = false; offs.forEach(f => f()); stopGame(); meta = null;
    $('code').value = ''; show('s-join'); $('joinErr').textContent = msg; $('code').focus();
  }
  const cls = () => team === 'b' ? 'B' : 'A';
  function render() {
    $('waitBox').className = 'wait ' + (team ? cls() : ''); $('s-play').className = 'play ' + cls();
    const name = meta && team ? meta['team' + cls()] : '';
    $('wTeam').textContent = name || '팀을 정하는 중'; $('pTeam').textContent = name; $('wMe').textContent = nick;
    if (meta && meta.state === 'lobby') { $('wMsg').textContent = `${meta.lang === 'ko' ? '한글' : '영문'} · ${T.stageName(meta.lang, meta.stage)}. 선생님이 시작하면 바로 게임이 열립니다.`; }
    if (meta && meta.state === 'ended') showEnd();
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
    if (round === meta.round || store.now() >= meta.endAt) return;
    round = meta.round; const my = round;
    let saved = null; try { saved = await store.get(mine('stats')); } catch (e) {}
    if (my !== round || !joined) return;
    begin(saved);
  }
  // 새로고침해도 마지막 점수가 남도록 이 컴퓨터에도 잠깐 적어 둔다
  const tag = () => `${store.uid}/${code}/${meta.createdAt}/${meta.round}`;
  function keep(s) { try { localStorage.setItem('taja-now', JSON.stringify({ tag:tag(), s })); } catch (e) {} }
  function begin(saved) {
    try { const k = JSON.parse(localStorage.getItem('taja-now')); if (k && k.tag === tag() && (!saved || k.s.ok > saved.ok)) saved = k.s; } catch (e) {}
    show('s-play'); stopGame(); lastSent = ''; tug(); $('myStats').hidden = true;
    if (document.activeElement) document.activeElement.blur(); // 입력창이 남아 있으면 한글 입력기가 글쇠를 가로챈다
    game = new RainGame({
      field:$('field'), typed:$('typed'), keyboard:$('keyboard'), lang:meta.lang, stage:meta.stage, keyHelp:meta.help, stats:saved,
      onStats:s => { stats = s; keep(s); $('pScore').textContent = s.score; $('pCombo').textContent = s.combo > 1 ? `${s.combo}연속` : ''; },
      onNotice:notice, comboEl:$('combo'), sound:(k, n) => { if ($('sfx').checked) Sound.effect(k, n); }
    });
    game.onStats(stats = game.stats);
    clearInterval(cd); let started = false, n = 0;
    const clock = () => {
      const now = store.now(), left = Math.max(0, meta.endAt - now);
      if (now < meta.startAt) { const c = Math.ceil((meta.startAt - now) / 1000); $('count').hidden = false; $('count').textContent = Math.min(c, 5); }
      else if (!started) { started = true; $('count').hidden = true; game.start(); }
      $('pTime').textContent = fmt(Math.min(left, meta.endAt - meta.startAt)); $('pTime').classList.toggle('hurry', left < 30000);
      if (started && ++n % 20 === 0) send();
      if (left <= 0) { stopGame(); send(true); show('s-wait'); showEnd(); }
    };
    clock(); if (left0()) cd = setInterval(clock, 100);
  }
  const left0 = () => meta.endAt > store.now();
  function stopGame() { clearInterval(cd); if (game) { game.stop(); game = null; } $('count').hidden = true; }
  function send(force) {
    if (!joined || !stats || !meta || meta.state !== 'playing' || store.now() < meta.startAt) return;
    const s = { score:stats.score, ok:stats.ok, miss:stats.miss, best:stats.best, combo:stats.combo }, j = JSON.stringify(s);
    if (j === lastSent && !force) return; lastSent = j;
    store.set(mine('stats'), s).catch(() => { lastSent = ''; });
  }
  let nt; function notice(t) { $('notice').textContent = t; $('notice').hidden = false; clearTimeout(nt); nt = setTimeout(() => $('notice').hidden = true, 1300); }
  const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function showEnd() {
    show('s-wait');
    $('wMsg').textContent = meta.state === 'ended' ? '결과는 앞 화면에서 확인하세요. 다음 판을 기다려 주세요.' : '끝! 점수를 모으는 중입니다. 앞 화면을 보세요.';
    if (!stats || round !== meta.round) return;
    const min = (meta.endAt - meta.startAt) / 60000, all = stats.ok + stats.miss;
    $('myStats').innerHTML = [['점수', stats.score], ['분당 타수', Math.round(stats.ok / min)], ['정확도', all ? Math.round(stats.ok / all * 100) + '%' : '-'], ['최고 연속', stats.best]].map(x => `<div><b>${x[1]}</b>${x[0]}</div>`).join('');
    $('myStats').hidden = false;
  }
})();
