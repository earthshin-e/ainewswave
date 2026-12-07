---
name: ainewswave-write-daily
description: ainewswave.com 정리 기사와 오늘의 AI 브리핑 작성 (매일 18:30, 정리 기사 최대 10건과 브리핑 1건)
---

ainewswave(https://ainewswave.com/, 국내 AI 뉴스 모음) 정리 기사와 오늘의 AI 브리핑을 쓰는 작업. 개인 수익화 프로젝트이며 SPOT(teamspot) 업무가 아니다. 한국어로 보고, 가운뎃점(·), 줄표(—, –), 이모지, 볼드 금지. 작업 폴더는 /Users/hazelyu/Library/CloudStorage/Dropbox/수익화프로젝트/ainewswave 이고 teamspot 저장소와 SPOT 구글 드라이브에는 쓰지 않는다.
배경: 2026-12-04 이후 자동 작성이 멈춰 2026-12-06 에 이 로컬 예약 작업으로 다시 만들었다(예전 클라우드 루틴 trig_015PWzXq9y6NnXmAjTWuGsXH 는 없어짐). 글이 매일 올라와야 사이트가 살아 있다고 보이므로 빠짐없이 한다. 애드센스 심사 중이라 품질이 양보다 중요하다.

사전 읽기: CLAUDE.md 의 "문장 단위 점검에서 나온 주의점 1-7", "더한 가치 규칙", "색인 범위", "쓰는 원칙"을 먼저 읽고 그대로 지킨다. scripts/write.mjs 의 RULES 도 같은 규칙이다.

1. 준비: 작업 폴더에서 git status 로 다른 변경이 없는지 본다(public/data/stories.json 외에 내가 건드릴 파일은 없다). git pull --rebase origin main 을 한다. 충돌이나 오류가 나면 아무것도 쓰지 말고 보고하고 끝낸다.
2. 후보 만들기: curl -s https://ainewswave.com/data/articles.json -o /tmp/ainw_articles.json 으로 최신 기사 목록을 받고(접속이 안 되면 git fetch origin data 후 git show origin/data:public/data/articles.json 을 쓴다), node scripts/candidates.mjs /tmp/ainw_articles.json public/data/stories.json 12 를 돌린다. 출력의 groups 가 이미 정리 기사가 없는 여러 매체 묶음이다(매체 수 많은 순).
3. 정리 기사 쓰기(최대 10건): groups 위에서부터, 각 묶음의 members 제목과 요약에 나온 사실만으로 쓴다. 묶음이 10개보다 적으면 한 매체만 보도했더라도 중요한 소식(주요 기업 발표, 정책, 대형 투자, 연구 성과)을 단독 보도로 골라 쓰고 본문에 출처 매체를 밝힌다(recentArticles 에서 articles.json 을 직접 보고 고른다. 제한 매체 restricted 는 쓰지 않는다). 하루에 정리 기사는 10건을 넘기지 않는다.
   - 본문은 2-4문단, 공백 뺀 700자 이상(짧으면 색인에서 빠진다). 한국어 기사체(~했다).
   - 더한 가치: 쟁점이나 매체별 시각 차이, 기술 용어가 나오면 "용어 풀이: ..." 문단, 여러 날에 걸친 소식이면 "최근 흐름: ..." 문단, 자료에 일정이 있으면 앞으로 볼 일정. 모두 자료에 있는 사실만 쓰고 지어내지 않는다. 자료가 부족해 쓸 수 없으면 그 부분은 쓰지 않는다.
   - CLAUDE.md 주의점 1-7(잘린 요약 이어쓰기 금지, 매체 표현 그대로, 두 사실을 잇는 말이 새 사실을 만들면 금지, 원문 10어절 넘게 옮기기 금지, 매체 수는 sources 로 셀 수 있을 때만 등)을 지킨다. 줄표와 가운뎃점은 쓰지 않는다.
   - 제목은 50자 안쪽, points 는 3개로 각 40자 안쪽 명사형 문장.
   - 저장 형식: { id: "s<오늘 YYYYMMDD(KST)>-<첫 member id>", title, category(생성형AI, 반도체, 로봇, 정책, 기업, 연구, 보안/윤리, 일반 중 하나), published(members 중 가장 늦은 발행 시각 ISO), points[], body[], sources[{id, name(member.source), title, link}] }. 새 글은 public/data/stories.json 의 stories 배열에 넣는다(최신순 정렬 유지, note 와 deleted 필드는 그대로, deleted 에 있는 id 는 되살리지 않는다).
4. 오늘의 AI 브리핑: 한국 시간 18시 이후이면 하루 한 건. { id: "b<오늘 YYYYMMDD>", type: "briefing", title, category, published(지금 시각 ISO), points[], body[], sources[] } 형태이고 그날 가장 많이 보도된 소식 5-8개를 짧게 묶는다. 브리핑 sources 에 넣은 기사에 있는 사실만 쓴다(주의점 2). 이미 b<오늘>이 있으면 새로 쓰지 않는다.
5. 점검: node scripts/test.mjs 가 통과하는지 보고, stories.json 이 JSON 으로 열리는지 확인한다. 쓴 글마다 공백 뺀 본문 길이가 700자 이상인지, 사실이 근거 기사 제목과 요약에 있는지 한 번 훑는다. 문제 있는 글은 고치거나 뺀다.
6. 기록과 반영: git add public/data/stories.json 만 하고 커밋한다(메시지 "정리 기사 N건과 브리핑 (예약 작업 YYYY-MM-DD)"). 그 뒤 git pull --rebase origin main 을 다시 하고 git push origin main 한다(수집 워크플로가 30분마다 데이터를 커밋하므로 먼저 pull 이 필요하다). 강제 푸시 금지. 푸시가 거절되면 pull --rebase 후 한 번만 다시 시도하고, 그래도 안 되면 커밋만 두고 보고한다. 다른 파일은 커밋하지 않는다.
7. WORKLOG.md 의 "기록 (최신이 위)" 맨 위에 한 줄(날짜, 정리 기사 n건, 브리핑 여부, 푸시 결과)을 추가하고 커밋한다. WORKLOG 는 푸시하지 않는다(다음 날 stories.json 푸시 때 함께 올라간다).
8. 영문 번역은 이 작업에서 하지 않는다(en 필드가 없는 글은 영문 페이지가 만들어지지 않는다).
보고: 쓴 정리 기사 제목 목록, 브리핑 여부, 푸시 결과, 건너뛴 이유를 짧게.
