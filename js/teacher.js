(function () {
  const $ = id => document.getElementById(id), T = window.Taja, store = makeStore('teacher');
  const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const PAGES = ['t-login','t-setup','t-lobby','t-board','t-result'];
  let page = '', code = null, meta = null, players = {}, offs = [], clockT, publishAt = 0, finishing = false, extra = 0, editing = false, sel = null, best = {}, feed = [];
  const show = id => { page = id; PAGES.forEach(p => $(p).hidden = p !== id); const inRoom = ['t-lobby','t-board','t-result'].includes(id); $('manageBtn').hidden = $('closeBtn').hidden = !inRoom; $('tryBtn').hidden = id === 't-board' || id === 't-login'; };
  const P = s => `rooms/${code}` + (s ? '/' + s : '');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const langName = l => l === 'ko' ? '한글' : '영문', stageName = m => `${m.stage}단계 ${T.stageName(m.lang, m.stage)}`;

  // ── 설정 화면 ──
  const CLASSES = ['1반', '2반', '3반', '4반', '5반']; // 수업하는 반. 이름을 바꾸거나 더하려면 여기를 고친다
  const last = LS.get('taja-setup', { cls:'1반', lang:'ko', stage:1, min:5, help:'auto' });
  const radios = (box, name, list, val) => { $(box).innerHTML = list.map(([v, t, s]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${t}${s ? `<small>${s}</small>` : ''}</span></label>`).join(''); };
  radios('oCls', 'cls', CLASSES.map(c => [c, c]), CLASSES.includes(last.cls) ? last.cls : CLASSES[0]);
  radios('oLang', 'lang', [['ko','한글'],['en','영문']], last.lang);
  radios('oMin', 'min', [[1,'1분','시험해 보기'],[3,'3분'],[5,'5분','기본']], last.min);
  radios('oHelp', 'help', [['auto','점점 사라지게','잘 치면 숨김'],['on','항상 보이기'],['off','숨기기']], last.help);
  const val = n => document.querySelector(`input[name=${n}]:checked`).value;
  function drawStages() {
    const lang = val('lang'), cur = document.querySelector('input[name=stage]:checked');
    radios('oStage', 'stage', T.STAGES.map((s, i) => [i+1, `${i+1}. ${T.stageName(lang, i+1)}`, s[lang]]), Math.min(T.STAGES.length, cur ? cur.value : last.stage));
  }
  drawStages(); $('oLang').addEventListener('change', drawStages);
  const names = () => { const n = T.teamNames(today(), extra); $('nameA').value = n[0]; $('nameB').value = n[1]; };
  names(); $('reroll').onclick = () => { extra++; names(); };
  const settings = () => ({ cls:val('cls'), lang:val('lang'), stage:+val('stage'), min:+val('min'), help:val('help') });
  // 학교 현수막 글자: 방 정보에 담겨 학생 화면으로 전달된다
  const bannerOf = () => $('bannerText').value.trim() || Banner.base;
  $('bannerText').value = LS.get('taja-banner-t', '') || Banner.base; Banner.set(bannerOf());
  $('bannerText').oninput = () => { LS.set('taja-banner-t', $('bannerText').value.trim()); Banner.set(bannerOf()); };
  $('bannerText').onblur = () => { $('bannerText').value = bannerOf(); };
  $('bannerReset').onclick = () => { LS.set('taja-banner-t', ''); $('bannerText').value = Banner.base; Banner.reset(); };
  const teams = () => ({ banner:bannerOf(), teamA:$('nameA').value.trim() || '노랑 팀', teamB:$('nameB').value.trim() || '파랑 팀' });
  function openSetup() {
    show('t-setup'); $('title').textContent = '타자 대작전'; $('demoNote').hidden = !IS_DEMO; $('setupErr').textContent = '';
    $('cancelEdit').hidden = !editing;
    $('openBtn').textContent = editing ? '이 설정으로 준비하기' : '방 열기';
    document.querySelectorAll('input[name=cls]').forEach(i => i.disabled = editing);
  }

  $('openBtn').onclick = async () => {
    const s = settings(); LS.set('taja-setup', s); $('openBtn').disabled = true; $('setupErr').textContent = '';
    try {
      if (editing) { editing = false; Object.assign(meta, s, teams()); await prepare(); return; }
      const rooms = await store.get('rooms') || {}, now = store.now();
      for (const c in rooms) if (!rooms[c].meta || now - rooms[c].meta.createdAt > 6 * 3600e3) await store.remove('rooms/' + c); // 6시간 지난 방은 정리
      do code = String(1000 + Math.floor(Math.random() * 9000)); while (rooms[code]);
      await store.set(P(), { meta: { ...s, ...teams(), state:'lobby', round:0, createdAt:now } });
      attach(code);
    } catch (e) { console.error(e); $('setupErr').textContent = '방을 열지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
    finally { $('openBtn').disabled = false; }
  };

  // ── 방 연결 ──
  function attach(c) {
    detach(); code = c; LS.set('taja-room', c); players = {};
    offs = [
      store.on(P('meta'), v => { if (!v) { if (meta) { detach(); openSetup(); } return; } meta = v; route(); }),
      store.on(P('players'), v => { players = v || {}; assign(); draw(); })
    ];
    if (IS_DEMO) startBots();
  }
  function detach() { offs.forEach(f => f()); offs = []; clearInterval(clockT); clockT = null; stopBots(); Sound.stop(); meta = null; code = null; players = {}; editing = false; }
  function route() {
    if (editing) return;
    $('title').textContent = `${meta.cls} · ${langName(meta.lang)} ${stageName(meta)}`;
    if (meta.state === 'lobby') { finishing = false; show('t-lobby'); draw(); }
    if (meta.state === 'playing' && !clockT) startBoard();
    if (meta.state === 'ended' && page !== 't-result') drawResult();
  }

  // 새로 온 학생에게 팀을 정해 준다. 인원이 적은 팀으로, 같으면 무작위.
  const list = t => Object.entries(players).filter(([, p]) => p.nick && p.team === t);
  function assign() {
    const up = {}, n = { a:list('a').length, b:list('b').length };
    for (const [id, p] of Object.entries(players).filter(([, p]) => p.nick && !p.team).sort(() => Math.random() - .5)) {
      // 컴퓨터가 다시 켜져 새로 들어온 학생: 접속이 끊긴 같은 닉네임이 있으면 팀과 점수를 이어 준다
      const ghost = Object.entries(players).find(([i, q]) => i !== id && q.nick === p.nick && q.online === false && q.team && !(i in up));
      if (ghost) { p.team = ghost[1].team; up[id + '/team'] = p.team; if (ghost[1].stats) up[id + '/stats'] = ghost[1].stats; up[ghost[0]] = null; delete players[ghost[0]]; continue; }
      const same = Object.entries(players).some(([i, q]) => i !== id && q.team && q.nick === p.nick);
      if (same) { let k = 2; while (Object.values(players).some(q => q.nick === p.nick.slice(0, 8) + k)) k++; p.nick = p.nick.slice(0, 8) + k; up[id + '/nick'] = p.nick; }
      p.team = n.a < n.b ? 'a' : n.b < n.a ? 'b' : Math.random() < .5 ? 'a' : 'b'; n[p.team]++; up[id + '/team'] = p.team;
    }
    if (Object.keys(up).length) store.update(P('players'), up).catch(console.error);
  }

  function draw() {
    if (!meta) return;
    for (const t of ['a', 'b']) {
      const L = t.toUpperCase(), arr = list(t).sort((x, y) => x[1].nick.localeCompare(y[1].nick, 'ko'));
      $('r' + L).textContent = $('b' + L).textContent = meta['team' + L];
      $('n' + L).textContent = arr.length + '명';
      const html = arr.map(([id, p]) => `<li class="${p.online === false ? 'off' : ''}"><button data-id="${esc(id)}">${esc(p.nick)}</button></li>`).join('');
      if ($('l' + L).dataset.h !== html) { $('l' + L).innerHTML = $('m' + L).innerHTML = html; $('l' + L).dataset.h = html; }
    }
    const na = list('a').length, nb = list('b').length;
    $('bigcode').textContent = code; $('startBtn').disabled = !na || !nb;
    $('lobbyNote').textContent = !na || !nb ? '두 팀에 한 명씩 들어오면 시작할 수 있습니다.' : '이름을 누르면 닉네임을 바꾸거나 팀을 옮기거나 내보낼 수 있습니다.';
    $('addr').textContent = location.protocol === 'file:' ? 'index.html을 여세요' : location.host + location.pathname.replace(/teacher\.html$/, '');
    drawQuick();
    $('lobbyInfo').textContent = `${meta.min}분 경기 · ${na + nb}명 입장`;
    if (page === 't-board') track();
  }
  // 대기 화면에서 바로 바꾸는 설정. 고르는 즉시 학생 화면에도 반영된다
  function drawQuick() {
    if (document.activeElement && document.activeElement.closest('.quick')) return; // 고르는 중에는 건드리지 않는다
    $('kStage').innerHTML = T.STAGES.map((s, i) => `<option value="${i+1}">${i+1}. ${T.stageName(meta.lang, i+1)}</option>`).join('');
    $('kLang').value = meta.lang; $('kMin').value = meta.min; $('kStage').value = meta.stage; $('kHelp').value = meta.help;
  }
  for (const [id, k] of [['kLang','lang'],['kMin','min'],['kStage','stage'],['kHelp','help']]) $(id).onchange = async e => {
    const v = k === 'min' || k === 'stage' ? +e.target.value : e.target.value; e.target.blur();
    if (!meta || meta.state !== 'lobby') return;
    try { await store.update(P('meta'), { [k]:v }); LS.set('taja-setup', { ...LS.get('taja-setup', {}), cls:meta.cls, lang:meta.lang, stage:meta.stage, min:meta.min, help:meta.help, [k]:v }); }
    catch (x) { console.error(x); $('lobbyNote').textContent = '바꾸지 못했습니다. 연결을 확인하고 다시 골라 주세요.'; drawQuick(); }
  };
  $('shuffleBtn').onclick = () => {
    const ids = Object.keys(players).filter(i => players[i].nick), up = {}, first = Math.random() < .5 ? 0 : 1;
    ids.map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).forEach(([, id], i) => up[id + '/team'] = (i + first) % 2 ? 'b' : 'a');
    if (ids.length) store.update(P('players'), up);
  };

  // ── 경기 ──
  // 점수를 비우고 대기 화면으로
  async function prepare() {
    if ($('dlgRank').open) $('dlgRank').close();
    const up = { 'live':null, 'result':null, 'meta':{ ...meta, state:'lobby', startAt:null, endAt:null } };
    for (const id in players) up[`players/${id}/stats`] = null;
    await store.update(P(), up);
  }
  $('startBtn').onclick = async () => {
    $('startBtn').disabled = true; if (trying) stopTry(); Sound.volume($('vol').value / 100); Sound.effect('beep');
    const startAt = Math.round(store.now()) + 5000;
    try { await store.update(P('meta'), { state:'playing', round:(meta.round || 0) + 1, startAt, endAt:startAt + meta.min * 60000 }); }
    catch (e) { $('lobbyNote').textContent = '시작하지 못했습니다. 연결을 확인하고 다시 눌러 주세요.'; $('startBtn').disabled = false; }
  };
  const avg = t => { const l = list(t); return l.length ? Math.round(l.reduce((s, [, p]) => s + (p.stats ? p.stats.score : 0), 0) / l.length) : 0; };
  function startBoard() {
    show('t-board'); best = {}; feed = []; drawFeed(); draw(); finishing = false; let shown = null;
    const tick = () => {
      const now = store.now(), left = meta.endAt - now;
      if (now < meta.startAt) { const c = Math.min(5, Math.ceil((meta.startAt - now) / 1000)); $('t-board').classList.add('cd'); $('bTime').textContent = c; if (shown !== c) { shown = c; Sound.effect('beep'); } $('gap').textContent = '손을 기본 자리에!'; $('vA').textContent = $('vB').textContent = 0; return; }
      if (shown !== 'go' && shown !== 'end') { shown = 'go'; $('t-board').classList.remove('cd'); Sound.effect('go'); Sound.stop(); Sound.volume($('vol').value / 100); Sound.choose(+$('track').value); Sound.play(); }
      $('bTime').textContent = fmt(Math.max(0, left)); $('bTime').classList.toggle('hurry', left < 30000); Sound.hurry(left < 30000);
      const a = avg('a'), b = avg('b'), p = Math.min(1, (now - meta.startAt) / (meta.endAt - meta.startAt)), top = Math.max(a, b, 1);
      const h = v => 4 + (v / top) * (10 + 78 * p) * (top > 1 ? 1 : 0);
      $('wA').style.height = h(a) + '%'; $('wB').style.height = h(b) + '%'; $('vA').textContent = a; $('vB').textContent = b;
      const d = Math.abs(a - b); $('gap').textContent = top < 10 ? '빗방울을 모으는 중' : d < Math.max(5, top * .03) ? '막상막하!' : `${a > b ? meta.teamA : meta.teamB} ${d}점 앞서요`;
      $('bInfo').textContent = `점수는 팀 평균 · ${list('a').length}명 대 ${list('b').length}명`;
      if (now > publishAt) { publishAt = now + 1500; store.set(P('live'), { a, b }).catch(() => {}); }
      if (left <= 0 && shown !== 'end') { shown = 'end'; Sound.stop(); Sound.effect('end'); $('timeup').hidden = false; setTimeout(() => $('timeup').hidden = true, 2800); }
      if (left < -2500 && !finishing) finish();
    };
    clearInterval(clockT); clockT = setInterval(tick, 200); tick();
  }
  // 연속 성공 소식 (잘하는 순간만 보여 준다. 순위표는 띄우지 않음)
  function track() {
    for (const [id, p] of Object.entries(players)) {
      const s = p.stats; if (!s || !p.team) continue;
      const m = s.best < 20 ? Math.floor(s.best / 5) * 5 : Math.floor(s.best / 10) * 10; // 5, 10, 15, 20, 30…
      if (m >= 5 && m > (best[id] || 0)) { best[id] = m; feed.unshift({ t:p.team, x:`${p.nick} ${m}번 연속!` }); feed = feed.slice(0, 6); drawFeed(); }
    }
  }
  const drawFeed = () => $('feed').innerHTML = feed.map(f => `<li class="${f.t.toUpperCase()}">${esc(f.x)}</li>`).join('');

  // 개인 순위: 점수가 같으면 같은 등수
  function ranking(done, rows) {
    const l = rows.map((r, i) => ({ id:done[i][0], n:r.nick, t:r.team, s:r.score, k:r.kpm, c:r.acc })).sort((x, y) => y.s - x.s || y.c - x.c);
    l.forEach((r, i) => { r.r = i && l[i-1].s === r.s ? l[i-1].r : i + 1; }); return l;
  }
  const rankRow = r => `<li class="${r.t.toUpperCase()}${r.r <= 3 ? ' top' + r.r : ''}"><i>${r.r}</i><b>${esc(r.n)}</b><span>${r.s}점</span></li>`;
  async function finish() {
    finishing = true; clearInterval(clockT); clockT = null; Sound.stop();
    const a = avg('a'), b = avg('b');
    const done = Object.entries(players).filter(([, p]) => p.team && p.stats);
    const rows = done.map(([, p]) => ({ nick:p.nick, team:p.team, score:p.stats.score, kpm:Math.round(p.stats.ok / meta.min), acc:p.stats.ok + p.stats.miss ? Math.round(p.stats.ok / (p.stats.ok + p.stats.miss) * 100) : 0, best:p.stats.best, keys:p.stats.ok }));
    const top = (f, k) => rows.filter(f).sort((x, y) => y[k] - x[k])[0];
    const hist = LS.get('taja-history', []);
    // 성장왕: 같은 반·같은 언어·같은 단계의 직전 기록보다 타수가 가장 많이 오른 학생
    let grow = null;
    for (const r of rows) { const g = hist.filter(h => h.cls === meta.cls && h.lang === meta.lang && h.stageName === T.stageName(meta.lang, meta.stage)).reverse().map(h => h.rows.find(q => q.nick === r.nick)).find(Boolean); if (g && r.acc >= 70 && r.kpm > g.kpm && (!grow || r.kpm - g.kpm > grow.up)) grow = { nick:r.nick, team:r.team, up:r.kpm - g.kpm }; }
    const aw = [], put = (n, r, t) => r && aw.push({ n, nick:r.nick, team:r.team, t });
    let r = top(r => r.acc >= 70 && r.kpm > 0, 'kpm'); put('빠른 손', r, r && `분당 ${r.kpm}타`);
    r = top(r => r.keys >= 20 * meta.min / 5, 'acc'); put('정확한 손', r, r && `정확도 ${r.acc}%`);
    r = top(r => r.best > 0, 'best'); put('연속왕', r, r && `${r.best}번 연속`);
    if (grow) put('성장왕', grow, `분당 ${grow.up}타 상승`);
    const result = { a, b, win:a === b ? 'draw' : a > b ? 'a' : 'b', awards:aw, rank:ranking(done, rows) };
    hist.push({ at:Date.now(), cls:meta.cls, lang:meta.lang, stage:meta.stage, stageName:T.stageName(meta.lang, meta.stage), min:meta.min, teamA:meta.teamA, teamB:meta.teamB, a, b, rows });
    if (!LS.set('taja-history', hist.slice(-400))) alert('이 브라우저에 기록을 저장하지 못했습니다. 저장 공간이나 시크릿 창 여부를 확인해 주세요.');
    for (let i = 0; ; i++) { try { await store.update(P(), { result, 'live':{ a, b }, 'meta/state':'ended' }); break; } catch (e) { if (i > 3) { console.error(e); break; } await new Promise(r => setTimeout(r, 1500)); } }
  }
  async function drawResult() {
    show('t-result'); Sound.stop(); clearInterval(clockT); clockT = null;
    const r = await store.get(P('result')); if (!r || !meta) return;
    const draw = r.win === 'draw'; $('winUmb').hidden = draw; $('winBox').className = draw ? '' : r.win.toUpperCase();
    $('winName').textContent = draw ? '무승부!' : `${meta['team' + r.win.toUpperCase()]} 승리!`;
    $('vs').innerHTML = ['A', 'B'].map(L => `<div class="${L}"><b>${r[L.toLowerCase()]}</b>${esc(meta['team' + L])}</div>`).join('');
    $('awards').innerHTML = (r.awards || []).map(w => `<div class="${w.team.toUpperCase()}"><small>${w.n}</small><b>${esc(w.nick)}</b>${w.t}</div>`).join('');
    const rk = r.rank || []; $('rankBox').hidden = !rk.length; $('t-result').classList.toggle('two', !!rk.length);
    $('rankTop').innerHTML = rk.slice(0, 10).map(rankRow).join(''); $('rankAll').innerHTML = rk.map(rankRow).join(''); $('rankAll').style.setProperty('--rows', Math.max(10, Math.ceil(rk.length / 3))); $('rankMore').textContent = `전체 ${rk.length}명 순위 보기`; $('rankMore').hidden = rk.length <= 10;
    $('nextStageBtn').hidden = meta.stage >= T.STAGES.length;
  }
  $('rankMore').onclick = () => $('dlgRank').showModal();
  $('cancelEdit').onclick = () => { editing = false; page = ''; route(); };
  $('againBtn').onclick = () => prepare();
  $('nextStageBtn').onclick = () => { meta.stage++; prepare(); };
  $('changeBtn').onclick = () => { editing = true; for (const k of ['cls','lang','min','help']) document.querySelector(`input[name=${k}][value="${meta[k]}"]`).checked = true; drawStages(); document.querySelector(`input[name=stage][value="${meta.stage}"]`).checked = true; $('nameA').value = meta.teamA; $('nameB').value = meta.teamB; openSetup(); };

  $('closeBtn').onclick = async () => {
    if (!confirm(meta && meta.state === 'playing' ? '경기 중입니다. 방을 닫으면 이번 판 기록은 남지 않습니다. 닫을까요?' : '방을 닫을까요? 학생들은 입장 화면으로 돌아갑니다.')) return;
    const c = code; detach(); LS.set('taja-room', null); try { await store.remove('rooms/' + c); } catch (e) { console.error(e); } openSetup();
  };

  // ── 학생 관리 ──
  document.addEventListener('click', e => {
    const b = e.target.closest('.chips button[data-id]');
    if (b && players[b.dataset.id]) { sel = b.dataset.id; $('dpName').textContent = $('dpNick').value = players[sel].nick; $('dlgPlayer').showModal(); }
    if (e.target.matches('[data-x]')) e.target.closest('dialog').close();
  });
  $('manageBtn').onclick = () => $('dlgManage').showModal();
  const act = f => async () => { $('dlgPlayer').close(); if (players[sel]) try { await f(players[sel]); } catch (e) { console.error(e); } };
  $('dpX').onclick = () => $('dlgPlayer').close();
  $('dpSave').onclick = act(() => { const n = $('dpNick').value.trim(); if (n) return store.set(P(`players/${sel}/nick`), n); });
  $('dpMove').onclick = act(p => store.set(P(`players/${sel}/team`), p.team === 'a' ? 'b' : 'a'));
  $('dpKick').onclick = act(() => store.remove(P('players/' + sel)));

  // ── 지난 기록 ──
  function drawHist() {
    const h = LS.get('taja-history', []), c = $('hCls').value, l = h.filter(x => !c || x.cls === c);
    $('hBody').innerHTML = l.length ? '<table><thead><tr><th>날짜</th><th>반</th><th>종류</th><th>결과</th><th class="num">인원</th><th class="num">평균 타수</th><th class="num">평균 정확도</th></tr></thead><tbody>' + l.slice().reverse().map(x => {
      const m = k => x.rows.length ? Math.round(x.rows.reduce((s, r) => s + r[k], 0) / x.rows.length) : 0, d = new Date(x.at);
      return `<tr><td>${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}</td><td>${esc(x.cls)}</td><td>${langName(x.lang)} ${esc(x.stageName || x.stage + '단계(이전)')}</td><td>${esc(x.teamA)} ${x.a} : ${x.b} ${esc(x.teamB)}</td><td class="num">${x.rows.length}</td><td class="num">${m('kpm')}</td><td class="num">${m('acc')}%</td></tr>`; }).join('') + '</tbody></table>' : '<p class="note">아직 기록이 없습니다. 한 판을 끝내면 여기에 쌓입니다.</p>';
    $('hCsv').disabled = $('hDel').disabled = !h.length;
  }
  $('histBtn').onclick = () => { const cs = [...new Set(LS.get('taja-history', []).map(x => x.cls))].sort((a, b) => parseInt(a) - parseInt(b)); $('hCls').innerHTML = '<option value="">모든 반</option>' + cs.map(c => `<option>${esc(c)}</option>`).join(''); drawHist(); $('dlgHist').showModal(); };
  $('hCls').onchange = drawHist;
  $('hDel').onclick = () => { if (confirm('이 컴퓨터에 저장된 모든 반의 기록을 지웁니다. 되돌릴 수 없습니다. 지울까요?')) { LS.set('taja-history', []); drawHist(); } };
  $('hCsv').onclick = () => {
    const c = $('hCls').value, cell = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const out = [['날짜','반','종류','단계','시간(분)','팀','닉네임','점수','분당 타수','정확도(%)','최고 연속']];
    LS.get('taja-history', []).filter(x => !c || x.cls === c).forEach(x => x.rows.forEach(r => out.push([new Date(x.at).toLocaleString('ko-KR'), x.cls, langName(x.lang), `${x.stage}. ${x.stageName || '이전 단계'}`, x.min, r.team === 'a' ? x.teamA : x.teamB, r.nick, r.score, r.kpm, r.acc, r.best])));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out.map(r => r.map(cell).join(',')).join('\r\n')], { type:'text/csv' })); a.download = `타자기록_${c || '전체'}_${today()}.csv`; a.click();
  };

  $('track').innerHTML = Sound.tracks.map((t, i) => `<option value="${i}">${t}</option>`).join('') + '<option value="-1">매판 바꾸기</option>';
  $('track').value = LS.get('taja-track', -1);
  $('track').onchange = e => { LS.set('taja-track', +e.target.value); if (+e.target.value >= 0) Sound.choose(+e.target.value); };
  let trying = null; const stopTry = () => { clearTimeout(trying); trying = null; if (page !== 't-board') Sound.stop(); $('tryBtn').textContent = '미리 듣기'; };
  $('tryBtn').onclick = () => { if (trying) return stopTry(); if (page === 't-board') return; Sound.choose(+$('track').value); Sound.volume($('vol').value / 100); Sound.play(); $('tryBtn').textContent = '멈추기'; trying = setTimeout(stopTry, 25000); };
  $('vol').value = LS.get('taja-vol', 35); $('vol').oninput = e => { Sound.volume(e.target.value / 100); LS.set('taja-vol', +e.target.value); };
  $('fullBtn').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  addEventListener('beforeunload', e => { if (meta && meta.state === 'playing') e.preventDefault(); });

  // ── 로그인 ──
  store.onConnection(ok => { $('offline').hidden = ok || !meta; });
  $('loginBtn').onclick = async () => {
    $('loginErr').textContent = '';
    try { await store.signIn(); }
    catch (e) { console.error(e); $('loginErr').textContent = e.code === 'auth/popup-blocked' ? '팝업이 막혔습니다. 주소창 오른쪽에서 팝업을 허용하고 다시 눌러 주세요.' : e.code === 'auth/unauthorized-domain' ? '이 주소가 Firebase에 등록되지 않았습니다. 안내서의 5번(승인된 도메인)을 확인해 주세요.' : e.code === 'auth/popup-closed-by-user' ? '로그인 창이 닫혔습니다. 다시 눌러 주세요.' : '로그인하지 못했습니다. ' + (e.code || ''); }
  };
  $('outBtn').onclick = async () => { detach(); await store.signOut(); };
  store.onUser(async u => {
    if (!u) { $('outBtn').hidden = true; show('t-login'); return; }
    $('outBtn').hidden = IS_DEMO;
    try { await store.get('rooms'); }
    catch (e) { show('t-login'); $('loginErr').textContent = `${u.email} 계정은 선생님으로 등록되어 있지 않습니다. 데이터베이스 규칙의 이메일을 확인하거나 다른 계정으로 로그인하세요.`; return; }
    const c = LS.get('taja-room', null); let m = null; if (c) try { m = await store.get(`rooms/${c}/meta`); } catch (e) {}
    $('resumeBox').hidden = !m; if (m) { $('resumeBtn').textContent = `${m.cls} 방(${c}) 이어서 하기`; $('resumeBtn').onclick = () => { $('resumeBox').hidden = true; attach(c); }; }
    openSetup();
  });

  // ── 체험 모드의 가상 학생 ──
  let botT; const BN = '감자 초코 구름이 별똥별 민트 라떼 호빵 참새 도토리 두부 쿠키 바나나 젤리 하루 모모 콩이 레몬 토리 단무지 보리 누룽지 망고 솜이 치즈 유자 만두 라임 호두'.split(' ');
  function startBots() {
    const bots = {}; let i = 0;
    botT = setInterval(() => {
      if (!meta) return;
      if (i < BN.length) { const id = 'bot' + i; if (!players[id]) store.update(P('players/' + id), { nick:BN[i], online:true }); bots[id] = { v:.6 + Math.random() * 2, e:.03 + Math.random() * .12 }; i++; return; }
      if (meta.state !== 'playing' || store.now() < meta.startAt || store.now() > meta.endAt) return;
      const up = {};
      for (const id in bots) { const p = players[id]; if (!p || !p.team) continue; const s = Object.assign({ score:0, ok:0, miss:0, best:0, combo:0 }, p.stats), b = bots[id];
        for (let k = Math.round(b.v * 1.2 * Math.random()); k > 0; k--) if (Math.random() < b.e) { s.miss++; s.combo = 0; s.score = Math.max(0, s.score - 5); } else { s.ok++; s.combo++; s.best = Math.max(s.best, s.combo); s.score += 10 + (s.combo % 5 ? 0 : 20); }
        up[id + '/stats'] = s; }
      store.update(P('players'), up);
    }, 600);
  }
  function stopBots() { clearInterval(botT); }
})();
