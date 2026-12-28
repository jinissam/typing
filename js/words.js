// 자판 배열, 단계, 낱말. 낱말은 여기서 자유롭게 더하거나 뺄 수 있습니다.
(function () {
  // 글쇠 이름 → [한글, 한글+Shift, 영문]
  const KEYS = {
    KeyQ:['ㅂ','ㅃ','q'],KeyW:['ㅈ','ㅉ','w'],KeyE:['ㄷ','ㄸ','e'],KeyR:['ㄱ','ㄲ','r'],KeyT:['ㅅ','ㅆ','t'],
    KeyY:['ㅛ','','y'],KeyU:['ㅕ','','u'],KeyI:['ㅑ','','i'],KeyO:['ㅐ','ㅒ','o'],KeyP:['ㅔ','ㅖ','p'],
    KeyA:['ㅁ','','a'],KeyS:['ㄴ','','s'],KeyD:['ㅇ','','d'],KeyF:['ㄹ','','f'],KeyG:['ㅎ','','g'],
    KeyH:['ㅗ','','h'],KeyJ:['ㅓ','','j'],KeyK:['ㅏ','','k'],KeyL:['ㅣ','','l'],Semicolon:[';','',';'],
    KeyZ:['ㅋ','','z'],KeyX:['ㅌ','','x'],KeyC:['ㅊ','','c'],KeyV:['ㅍ','','v'],KeyB:['ㅠ','','b'],
    KeyN:['ㅜ','','n'],KeyM:['ㅡ','','m'],Comma:[',','',','],Period:['.','','.'],Slash:['/','','/']
  };
  const ROWS = [
    ['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP'],
    ['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon'],
    ['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash']
  ];
  const COL_FINGER = [0,1,2,3,3,4,4,5,6,7];
  const FINGER_NAMES = ['왼손 새끼','왼손 약지','왼손 중지','왼손 검지','오른손 검지','오른손 중지','오른손 약지','오른손 새끼'];
  const FINGER = {};
  ROWS.forEach(r => r.forEach((k, i) => FINGER[k] = COL_FINGER[i]));

  const K = s => s.split('').map(c => c === ';' ? 'Semicolon' : c === ',' ? 'Comma' : c === '.' ? 'Period' : c === '/' ? 'Slash' : 'Key' + c);
  const STAGES = [
    { name:'기본 자리',        hint:'손을 올려 두는 자리',  keys:K('ASDFJKL') },
    { name:'왼손 윗자리',      hint:'왼손을 위로',          keys:K('QWER') },
    { name:'오른손 윗자리',    hint:'오른손을 위로',        keys:K('UIOP') },
    { name:'가운데 자리',      hint:'검지를 안쪽으로',      keys:K('TGBYH') },
    { name:'왼손 아랫자리',    hint:'왼손을 아래로',        keys:K('ZXCV') },
    { name:'오른손 아랫자리',  hint:'오른손을 아래로',      keys:K('NM,.') },
    { name:'전체 자리',        hint:'Shift 글자까지',       all:true },
    { name:'쉬운 낱말',        hint:'2~3글자 낱말',         words:'easy' },
    { name:'정보 교과 낱말',   hint:'긴 낱말과 용어',       words:'hard' }
  ];

  const WORDS = {
    ko: {
      easy: `나무 바다 하늘 구름 바람 가방 연필 지우개 책상 의자 학교 교실 친구 노래 음악 미술 체육 운동 축구 농구 야구 배구 수영 자전거 버스 기차 비행기 지하철 우산 신발 모자 양말 장갑 안경 시계 거울 창문 계단 도서관 급식 김밥 라면 떡볶이 만두 피자 치킨 사과 포도 딸기 수박 바나나 오렌지 우유 주스 커피 물병 고양이 강아지 토끼 호랑이 사자 코끼리 기린 여우 다람쥐 거북이 고래 상어 나비 잠자리 개미 봄날 여름 가을 겨울 아침 점심 저녁 오늘 내일 어제 주말 방학 소풍 여행 사진 영화 만화 소설 편지 선물 생일 약속 마음 웃음 행복 희망 용기 사랑 가족 동생 언니 오빠 아빠 엄마 할머니 이웃 마을 도시 공원 놀이터 시장 병원 약국 은행 우체국 달빛 별빛 햇살 무지개 소나기 눈사람 바위 모래 파도 섬마을 등대`,
      hard: `알고리즘 프로그래밍 데이터베이스 인공지능 기계학습 딥러닝 신경망 빅데이터 운영체제 네트워크 프로토콜 서버 클라이언트 클라우드 암호화 복호화 개인정보 저작권 정보보안 이진수 십진수 십육진수 아스키코드 유니코드 압축 해상도 픽셀 표본화 양자화 부호화 변수 상수 자료형 정수형 실수형 문자열 리스트 딕셔너리 튜플 연산자 조건문 반복문 중첩반복문 함수 매개변수 반환값 전역변수 지역변수 재귀함수 클래스 객체 상속 모듈 라이브러리 디버깅 예외처리 오류메시지 컴파일러 인터프리터 순서도 의사코드 추상화 문제분해 패턴인식 자동화 시뮬레이션 센서 액추에이터 마이크로비트 피지컬컴퓨팅 사물인터넷 블루투스 와이파이 버블정렬 선택정렬 삽입정렬 이진탐색 순차탐색 스택 그래프 트리구조 시간복잡도 데이터시각화 산점도 히스토그램 결측치 이상치 훈련데이터 테스트데이터 지도학습 비지도학습 강화학습 회귀분석 군집화 분류모델 과적합 정확도 디지털윤리 가상현실 증강현실 메타버스 블록체인 웹브라우저 검색엔진 하이퍼링크 소프트웨어 하드웨어 중앙처리장치 주기억장치 보조기억장치 입출력장치`
    },
    en: {
      easy: `apple river house music happy water green table chair phone light night dream smile heart world space earth ocean beach cloud storm rain snow wind fire tree leaf bird fish lion tiger bear wolf horse sheep mouse rabbit monkey panda pizza bread rice milk juice lemon grape peach melon cookie candy school class pencil paper book desk clock watch train plane truck bike road bridge city town park garden summer winter spring autumn morning evening today friend family sister brother mother father baby hello thanks sorry please good great small large quick slow warm cool blue white black brown orange purple yellow silver gold king queen game sport soccer tennis guitar piano movie photo camera story letter`,
      hard: `algorithm program database network protocol server client browser internet software hardware keyboard monitor processor memory storage variable constant integer float string boolean list dictionary tuple operator condition function parameter argument return recursion class object method inheritance module library package debugging exception compiler interpreter syntax semantic flowchart pseudocode abstraction automation simulation sensor actuator bluetooth encryption password firewall security privacy copyright binary decimal hexadecimal unicode pixel resolution compression sampling quantization encoding stack queue graph binary_search sorting complexity dataset training testing accuracy regression clustering classification overfitting neuron perceptron python javascript terminal directory download upload streaming metaverse blockchain robotics interface framework repository`.replace('binary_search', 'searching')
    }
  };

  // ── 한글 낱말 → 글쇠 순서 ──
  const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  const JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  const JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  const SPLIT={'ㅘ':'ㅗㅏ','ㅙ':'ㅗㅐ','ㅚ':'ㅗㅣ','ㅝ':'ㅜㅓ','ㅞ':'ㅜㅔ','ㅟ':'ㅜㅣ','ㅢ':'ㅡㅣ','ㄳ':'ㄱㅅ','ㄵ':'ㄴㅈ','ㄶ':'ㄴㅎ','ㄺ':'ㄹㄱ','ㄻ':'ㄹㅁ','ㄼ':'ㄹㅂ','ㄽ':'ㄹㅅ','ㄾ':'ㄹㅌ','ㄿ':'ㄹㅍ','ㅀ':'ㄹㅎ','ㅄ':'ㅂㅅ'};
  const KO={}, EN={};
  for (const k in KEYS) {
    const [a,b,e]=KEYS[k];
    KO[a]=k; if (b) KO[b]=k+'^';
    EN[e]=k; if (/[a-z]/.test(e)) EN[e.toUpperCase()]=k+'^';
  }

  // 결과: seq = 글쇠 배열, shown[i] = i개를 쳤을 때 입력창에 보일 글자
  function toKeys(text, lang) {
    const seq=[], shown=[''];
    let done='';
    for (const ch of text) {
      const c=ch.charCodeAt(0)-0xAC00;
      if (lang==='en' || c<0 || c>11171) {
        const k=(lang==='en'?EN:KO)[ch];
        if (!k) return null;
        seq.push(k); done+=ch; shown.push(done);
        continue;
      }
      const cho=Math.floor(c/588), jung=Math.floor(c%588/28), jong=c%28;
      seq.push(KO[CHO[cho]]); shown.push(done+CHO[cho]);
      const j=SPLIT[JUNG[jung]]||JUNG[jung];
      seq.push(KO[j[0]]); shown.push(done+String.fromCharCode(0xAC00+cho*588+JUNG.indexOf(j[0])*28));
      if (j[1]) { seq.push(KO[j[1]]); shown.push(done+String.fromCharCode(0xAC00+cho*588+jung*28)); }
      if (jong) {
        const g=SPLIT[JONG[jong]]||JONG[jong];
        seq.push(KO[g[0]]); shown.push(done+String.fromCharCode(0xAC00+cho*588+jung*28+JONG.indexOf(g[0])));
        if (g[1]) { seq.push(KO[g[1]]); shown.push(done+ch); }
      }
      done+=ch;
    }
    return { seq, shown };
  }

  function label(token, lang) {
    const shift=token.endsWith('^'), k=KEYS[token.replace('^','')];
    return lang==='ko' ? (shift?k[1]:k[0]) : (shift?k[2].toUpperCase():k[2]);
  }

  // 단계별 문제 주머니. fresh=새로 배우는 글쇠, old=앞 단계에서 배운 글쇠
  function pool(lang, stage) {
    const s=STAGES[stage-1];
    if (s.words) return { words: WORDS[lang][s.words].split(/\s+/).filter(Boolean) };
    if (s.all) {
      const base=[], shifted=[];
      for (const k in KEYS) {
        if (/Semicolon|Slash/.test(k)) continue;
        base.push(k);
        if (lang==='en' ? /^Key/.test(k) : KEYS[k][1]) shifted.push(k+'^');
      }
      return { fresh: shifted, old: base, freshRate: 0.25 };
    }
    let old=[];
    for (let i=0;i<stage-1;i++) old=old.concat(STAGES[i].keys);
    return { fresh: s.keys, old, freshRate: old.length ? 0.7 : 1 };
  }

  // ── 매일 바뀌는 팀 이름: 날짜가 같으면 항상 같은 이름 ──
  const ADJ='번개 폭풍 새벽 무지개 은하수 회오리 불꽃 파도 별빛 산들바람 천둥 햇살 유성 오로라 소나기 달빛 눈꽃 태양 구름 메아리'.split(' ');
  const ANI='고래 호랑이 독수리 수달 돌고래 여우 펭귄 치타 부엉이 다람쥐 거북이 코끼리 너구리 사슴 매 판다 북극곰 물개 고슴도치 두루미'.split(' ');
  function teamNames(dateStr, extra) {
    let h=2166136261;
    for (const c of dateStr+'#'+(extra||0)) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
    const r=n=>{ h^=h<<13; h>>>=0; h^=h>>>17; h^=h<<5; h>>>=0; return h%n; };
    const a1=r(20), a2=(a1+1+r(19))%20, b1=r(20), b2=(b1+1+r(19))%20;
    return [ADJ[a1]+' '+ANI[b1], ADJ[a2]+' '+ANI[b2]];
  }

  window.Taja={ KEYS, ROWS, FINGER, FINGER_NAMES, STAGES, WORDS, toKeys, label, pool, teamNames };
})();
