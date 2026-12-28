# 타자 빗물 대작전 (Claude용 메모)

목적: 고1 정보 수업(약 30명)에서 자판을 외우지 않는 학생에게 연습 동기를 주는 5분 팀전 산성비.

## 파일
- index.html + js/student.js: 학생 / teacher.html + js/teacher.js: 교사(전광판, 방·팀·결과·기록)
- js/game.js: 산성비 엔진 / js/words.js: 자판·단계·낱말·팀 이름 / js/store.js: Firebase와 체험 저장소 / js/sound.js: 음악 4곡(직접 합성) / js/scene.js: 네온 도시 배경
- database.rules.json: 보안 규칙(교사 이메일 두 군데) / js/config.js: Firebase 값, 비어 있으면 체험 모드

## 기술 결정
- 수업마다 방 생성 + 4자리 코드. 데이터: rooms/{코드}/{meta, live, result, players/{uid}/{nick, team, online, stats}}
- 팀 배정·평균 계산·종료는 교사 화면이 맡는다. 학생은 자기 stats만 쓰고, 팀 평균(live)만 읽는다.
- 입력은 input이 아니라 keydown의 event.code로 받아 직접 판정한다(한글 입력기 문제와 한/영 상태를 피함). 게임 시작 때 입력창 초점을 반드시 뺀다.
- 점수는 1인당 평균. 개인 순위표는 띄우지 않는다(느린 학생 배려).
- 기록은 교사 브라우저 localStorage(taja-history)에만 저장.
- 학생/교사 Firebase 앱 이름을 나눠 같은 브라우저에서도 로그인이 섞이지 않게 함.

## 현황 (2026-12-28)
완료: 필수 기능 전부. 보안 규칙 25개 경우와 모의 서버 31명 접속 시험 통과(중복 닉네임, 이동, 내보내기, 새로고침 복구, 늦은 입장, 교사 새로고침).
설정: Firebase 프로젝트 sematyping 연결값 입력, 교사가 규칙 게시함(반 목록 1~5반). 
2차 수정(2026-12-28): 글자 단계를 없애고 7단계 모두 낱말로, 영문에 파이썬 낱말, 음악 4곡, 네온 도시 배경. 교사가 학교 밖에서 실제 작동 확인, https://jinissam.github.io/typing/ 에 배포.
주의: js·css를 고치면 html의 ?v= 숫자를 올린다(브라우저 저장본 문제). 게임 칸 배경에는 글자 간판을 넣지 않는다(칠 낱말과 헷갈림).
3차: 연속 성공 보상을 5개 단위 4단계로(game.js REWARDS), 학생 효과음 선택 기능. 4차: 연속마다 실수 한 번 봐주기(game.js slip).
5차: 혼자 연습(student.js, solo 변수). Firebase 저장소는 입장할 때만 만들어 혼자 연습이 동시 접속을 쓰지 않게 함. 기록은 taja-solo-best.
6차: 대기 화면 타자 요령 그림(img/tips.webp).
미확인: 학교망, 윈도우 실제 한글 키보드, 컴퓨터실 스피커에서의 음악 느낌, 5분 난이도 체감.
다음 작업 후보: 단계별 난이도 조정(수업 후), 짧은 문장 단계(띄어쓰기 지원 필요), 반별 누적 승점.

## 검증 방법
config.js가 비어 있을 때 teacher.html을 열면 가상 학생으로 전 과정을 확인할 수 있다. config에 testDb, testAuth를 넣으면 모의 서버에 연결된다.
