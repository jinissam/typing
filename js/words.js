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

  // 모든 단계가 낱말이다. 1~4단계는 그 단계까지 배운 자리의 글쇠만으로 칠 수 있는 낱말로 되어 있다.
  const STAGES = [
    { name:'기본 자리 낱말',   ko:'ㅁㄴㅇㄹㅎ ㅗㅓㅏㅣ', en:'a s d f g h j k l' },
    { name:'왼손 윗자리 낱말', ko:'+ ㅂㅈㄷㄱㅅ',       en:'+ q w e r t' },
    { name:'오른손 윗자리 낱말', ko:'+ ㅛㅕㅑㅐㅔ',     en:'+ y u i o p' },
    { name:'아랫자리 낱말',    ko:'+ ㅋㅌㅊㅍ ㅠㅜㅡ',  en:'+ z x c v b n m' },
    { name:'Shift 낱말',       ko:'ㄲㄸㅃㅆㅉ ㅖㅒ',    en:'대문자, 파이썬 오류' },
    { name:'고1 일상 낱말',    ko:'학교, 음악, 먹거리', en:'학교, 음악, 먹거리' },
    { name:'정보 교과 낱말',   ko:'긴 낱말과 용어',     en:'명령어, 함수, 용어', nameEn:'파이썬·정보 낱말' }
  ];

  const WORDS = {
    ko: [
      `나라 머리 어머니 아이 오리 하마 나이 이마 노인 인어 하나 아니 어린이 미로 로마 오이 언니 호랑이 노랑 아리랑 어항 항아리 이모 홍어 오로라 라이온 하모니 허리 만남 환호 화환 화로 외모 회로 이론 온라인 몰라 놀이 놀람 알람 할머니 머리말 만일 미인 논란 난로 안마 완화 아마 너머 엉망 낭만 할인 나일론 미리 미남 미안 오만 오일 회오리 회화 만화 노화 하이 라인 어마어마 한마리 이리 얼마나 일일이 아롱이`,
      `가방 바다 사자 고기 자리 바람 시간 감자 도시 가족 사진 지갑 시장 다리 거미 거리 간식 과자 과일 강아지 바나나 사과 사랑 소나기 비밀 기린 사막 지도 사이다 소리 고민 자신감 기본 방송 농담 상상 진심 김밥 삼각김밥 단골 비빔밥 자존심 소방관 기록장 도로 기적 반장 상장 동아리 신호 보석 비상 식당 간장 도전 기상 장난감 정답 성장 한강 공기 고속도로 선장 인사 감동 방학 식사 소설가 이상 공감 작곡가`,
      `노래 여행 안녕 게임 고양이 대회 배경 연결 매일 내일 어제 별명 여기 새벽 해변 냉면 요일 효과 교실 경기 개념 영상 연기 연애 열정 대화 매력 재미 해결 세상 배달 선배 새해 여자 야식 약속 야경 연못 여가 생일 생각 새로 명장면 가요 요리 용기 교과서 교복 별자리 대박 개성 레몬 베개 메아리 인생 세모 형광 여섯 명언 애교 이야기 매점 학생회 백일장 대학교 냄새 제목 세배 전교생 개학 재방송 성격 여객선 영어`,
      `친구 축구 커피 치킨 피자 초콜릿 콘서트 티켓 포스터 카메라 춤추기 노트북 스피커 이어폰 충전기 컴퓨터 키보드 마우스 프로그램 운동장 태풍 폭풍우 우산 우주 유튜브 유행 튀김 포도 콜라 케이크 푸딩 크림 블루베리 캠핑 파도타기 트램펄린 퀴즈 추리소설 스포츠 농구 수영 탁구 볼펜 자유투 응원 축제 무대 음악 춤 드럼 기타 피아노 플레이리스트 크리스마스 청춘 추억 취미 운명 구름 눈사람 스마트폰 필름 카페 버스킹 스케이트 드라마 주인공 우정 급식 수학여행`,
      `떡볶이 짜장면 짬뽕 토끼 어깨 시계 계획 예고편 얘기 꿈나라 깜짝 꼬마 딸기 땀방울 똑똑이 뚜껑 빵집 뽀뽀 아빠 오빠 뿌리 쌍둥이 쓰레기 씨앗 짝꿍 쪽지 찌개 김치찌개 된장찌개 부대찌개 볶음밥 깍두기 껌 꽃다발 꿀잠 끝판왕 떡국 땅콩 또래 뜨개질 빨대 뻥튀기 쌀국수 쑥떡 짱구머리 쫄면 찜닭 예능 예술 세계 기계 계산기 계단 계절 폐활량 혜택 차례 은혜 까치 꾸러미 도깨비 코끼리 뚝배기 팥빵 꽈배기 깻잎 떼창 떨림 꾸벅 손뼉 메뚜기 번쩍 반짝반짝 살짝 진짜`,
      `급식 매점 야자 수행평가 모의고사 체육대회 동아리 축제 담임선생님 짝꿍 반장 자습실 쉬는시간 점심시간 하교 등교 지각 벼락치기 시간표 교복 체육복 실내화 졸업사진 소풍 방학 콘서트 응원봉 앨범 컴백 무대 직캠 안무 연습생 플레이리스트 힙합 발라드 밴드 버스킹 코인노래방 이어폰 떡볶이 마라탕 탕후루 치킨 피자 햄버거 붕어빵 버블티 아이스티 편의점 삼각김밥 컵라면 불닭 민트초코 두쫀쿠 게임 랭킹 승리 역전 레벨업 보스전 친구 단톡방 셀카 인생네컷 필터 영상편집 웹툰 드라마 정주행 예능 굿즈 생일파티 깜짝선물 용돈 알바 주말 늦잠 새벽감성 첫눈 벚꽃 바다여행 놀이공원 롤러코스터 스케이트보드 농구 축구 배드민턴 설렘 우정 청춘 비밀 고백 도전 꿈 진로 대학`,
      `알고리즘 프로그래밍 데이터베이스 인공지능 기계학습 딥러닝 신경망 빅데이터 운영체제 네트워크 프로토콜 서버 클라이언트 클라우드 암호화 복호화 개인정보 저작권 정보보안 이진수 십진수 십육진수 아스키코드 유니코드 압축 해상도 픽셀 표본화 양자화 부호화 변수 상수 자료형 정수형 실수형 문자열 리스트 딕셔너리 튜플 연산자 조건문 반복문 중첩반복문 함수 매개변수 반환값 전역변수 지역변수 재귀함수 클래스 객체 상속 모듈 라이브러리 디버깅 예외처리 오류메시지 컴파일러 인터프리터 순서도 의사코드 추상화 문제분해 패턴인식 자동화 시뮬레이션 센서 액추에이터 마이크로비트 피지컬컴퓨팅 사물인터넷 블루투스 와이파이 버블정렬 선택정렬 삽입정렬 이진탐색 순차탐색 스택 그래프 트리구조 시간복잡도 데이터시각화 산점도 히스토그램 결측치 이상치 훈련데이터 테스트데이터 지도학습 비지도학습 강화학습 회귀분석 군집화 분류모델 과적합 정확도 디지털윤리 가상현실 증강현실 메타버스 블록체인 웹브라우저 검색엔진 하이퍼링크 소프트웨어 하드웨어 중앙처리장치 주기억장치 보조기억장치 입출력장치`
    ],
    en: [
      `as all hash add ask dad sad gas has had hall fall glad flag flash glass salad half shall dash ash flask fad lad slash halls falls flags asks adds dads salads gala lass flasks`,
      `def del else self set str get read data test start assert false args kwargs tell letter reset restart least greater head tree great water west free fast street dark later heart tweet sweet red art star tea eat desert reward target large leader date grade health stage seat feet desk lake take shake where three earth weather feather theater`,
      `repeat strip await if elif while for or try with pass yield true type list tuple float key keys file split upper lower title write filter pop update result output loop default help repr path sort sorted isdigit iter stop step property happy world light story quiet people paper guitar paradise hero party play player style today power super hope sport trip group idol yellow pretty like life`,
      `bool dict from print text and in not import int len range return break continue class lambda none max min sum append insert remove index count join find replace random choice math module number string variable function boolean except finally async enumerate zip map reverse round input open close name main column matrix music dance dream concert camera friend summer coffee chicken movie magic moment memory champion birthday pizza amazing mixer galaxy universe rainbow`,
      `True False None Python Exception ValueError TypeError NameError IndexError KeyError ZeroDivisionError ImportError SyntaxError AttributeError FileNotFoundError IndentationError RuntimeError StopIteration OverflowError Counter DataFrame Series Turtle Korea Seoul Busan Jeju London Paris Canada Brazil France Spain Italy Africa Monday Tuesday Wednesday Thursday Friday Saturday Sunday January March April June July August October December English Korean Christmas Halloween Hello Thanks`,
      `school class friend lunch snack exam study homework teacher student uniform library soccer basketball badminton baseball swimming music concert album song dance stage singer rapper band guitar drum piano playlist headphone selfie photo video movie drama webtoon game player level ranking winner team victory chicken pizza burger noodle ramen coffee chocolate cookie candy bubble dessert party birthday present holiday weekend vacation travel beach camping festival hoodie sneakers fashion style dream future youth memory secret crush smile laugh happy lucky awesome amazing challenge energy power print input while range return import random list string number`,
      `print input import int float str bool list tuple dict set type len range if elif else for while in not and or def return class pass break continue try except finally with as from open min max sum sorted split append random True False None lambda global nonlocal assert raise yield extend insert remove reverse enumerate filter isdigit isalpha replace strip join format upper lower startswith endswith count index items values update randint choice shuffle sample sqrt datetime timedelta strftime turtle tkinter pandas numpy matplotlib pyplot sklearn dataframe groupby describe dropna fillna readline writelines algorithm program database network protocol server client browser internet software hardware keyboard monitor processor memory storage variable constant integer string boolean dictionary operator condition function parameter argument recursion object method inheritance module library package debugging exception compiler interpreter syntax semantic flowchart pseudocode abstraction automation simulation sensor actuator bluetooth encryption password firewall security privacy copyright binary decimal hexadecimal unicode pixel resolution compression sampling quantization encoding stack queue graph searching sorting complexity dataset training testing accuracy regression clustering classification overfitting neuron perceptron python javascript terminal directory download upload streaming metaverse blockchain robotics interface framework repository`
    ]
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

  const stageName = (lang, stage) => { const s = STAGES[stage-1]; return s ? (lang === 'en' && s.nameEn) || s.name : ''; };
  const wordList = (lang, stage) => WORDS[lang][stage-1].split(/\s+/).filter(Boolean);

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

  window.Taja={ KEYS, ROWS, FINGER, FINGER_NAMES, STAGES, WORDS, toKeys, label, wordList, stageName, teamNames };
})();
