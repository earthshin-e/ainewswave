---
name: ainewswave-write-daily
description: ainewswave.com 정리 기사와 오늘의 AI 브리핑 작성 (매일 18:30, 정리 기사 최대 10건과 브리핑 1건)
---

ainewswave(https://ainewswave.com/, 국내 AI 뉴스 모음) 정리 기사와 오늘의 AI 브리핑을 쓰는 작업. 개인 수익화 프로젝트이며 SPOT(teamspot) 업무가 아니다. 한국어로 보고, 가운뎃점(·), 줄표(—, –), 이모지, 볼드 금지. 작업 폴더는 /Users/hazelyu/Library/CloudStorage/Dropbox/수익화프로젝트/ainewswave 이고 teamspot 저장소와 SPOT 구글 드라이브에는 쓰지 않는다.
배경: 2026-12-04 이후 자동 작성이 멈춰 2026-12-06 에 이 로컬 예약 작업으로 다시 만들었다(예전 클라우드 루틴 trig_015PWzXq9y6NnXmAjTWuGsXH 는 없어짐). 글이 매일 올라와야 사이트가 살아 있다고 보이므로 빠짐없이 한다. 애드센스 심사 중이라 품질이 양보다 중요하다.

사전 읽기: CLAUDE.md 의 "문장 단위 점검에서 나온 주의점 1-7", "더한 가치 규칙", "색인 범위", "쓰는 원칙"을 먼저 읽고 그대로 지킨다. scripts/write.mjs 의 RULES 도 같은 규칙이다.

1. 준비: 작업 폴더에서 git status 를 본다. 통계/ 의 CSV 와 WORKLOG 등은 색인 요청 작업과 다른 세션이 고쳐 둔 변경일 수 있으니(.git 이 드롭박스 안에 있어 작업 트리가 자주 더럽다) 건드리지도 커밋하지도 않는다. git pull --rebase --autostash origin main 으로 받는다(autostash 가 없으면 변경 있는 상태에서 pull 이 실패한다). 그래도 충돌이나 오류가 나면 아무것도 쓰지 말고 원인을 보고하고 끝낸다. 받은 뒤 git stash list 로 남은 스태시가 없는지 확인한다.
   - 신규 0건 점검: public/data/stories.json 에서 type 이 없는 정리 기사와 브리핑의 가장 늦은 published(KST 날짜)를 본다. 어제 이전부터 새 글이 없었으면 그 일수를 N 으로 세어 WORKLOG 의 "지금 상태" 맨 위에 "신규 기사 0건 N일째(마지막 발행 YYYY-MM-DD)" 한 줄을 넣거나 갱신하고, 오늘 글을 쓴 뒤에는 이 줄을 "신규 기사 정상 발행 중(마지막 YYYY-MM-DD)"으로 바꾼다.
2. 트렌드 키워드 수집(2026-12-07 사용자 결정): curl -s "https://trends.google.com/trending/rss?geo=KR" 로 구글 트렌드 한국 일간 급상승 검색어(외부 트렌드 소스)를 받아 item 의 title(키워드), ht:approx_traffic, pubDate 를 읽는다(pubDate 를 한국 시간 날짜로 바꾼 값이 keyword_date 의 기준이다). 통계/트렌드키워드.csv 에 열 date,rank,keyword,traffic,source 로 매일 한 줄씩 추가한다(date 는 pubDate 의 KST 날짜, source 는 google_trends_kr, 같은 date 와 keyword 가 이미 있으면 건너뛴다. 파일이 없으면 열 이름 줄부터 만든다). 받기에 실패하면 이유를 WORKLOG 에 적고 기사 작성은 계속한다. 사이트가 자동 집계하는 keywords.json 은 우리 기사에서 센 값이라 외부 트렌드가 아니므로 대신 쓰지 않는다.
   - AI 검색어 소스 추가(2026-12-15 사용자 결정, 구글 트렌드 상위가 스포츠와 연예 위주라 AI 기사와 맞는 날이 없었음): 구글 자동완성으로 AI 실수요 검색어를 받는다. 시드 8개 "AI ", "챗GPT ", "제미나이 ", "클로드 ", "인공지능 ", "오픈AI ", "엔비디아 ", "AI 에이전트 " 마다 curl -s -G "https://suggestqueries.google.com/complete/search" --data-urlencode "client=firefox" --data-urlencode "hl=ko" --data-urlencode "gl=KR" --data-urlencode "q=<시드>" 를 호출하면 ["시드",[제안 10개...]] 형식 JSON 이 온다. 제안을 통계/트렌드키워드.csv 에 같은 열로 추가한다(date 는 오늘 KST, rank 는 시드 안 순서, traffic 은 비워 둠, source 는 google_suggest_ai, 같은 date 와 keyword 는 건너뜀, 시드 사이 1초 쉼). 하나라도 실패하면 건너뛰고 WORKLOG 에 적는다. 4번의 keyword 기록은 두 소스 모두 같은 규칙(기사 제목이나 요약에 그 키워드가 나올 때만)으로 쓴다. 제안 가운데 AI 기사에 맞는 것이 있으면 그 키워드를 정리 기사 주제 우선순위로 참고한다(2곳 이상 매체 보도 규칙은 그대로).
3. 후보 만들기: curl -s https://ainewswave.com/data/articles.json -o /tmp/ainw_articles.json 으로 최신 기사 목록을 받고(접속이 안 되면 git fetch origin data 후 git show origin/data:public/data/articles.json 을 쓴다), node scripts/candidates.mjs /tmp/ainw_articles.json public/data/stories.json 12 를 돌린다. 출력의 groups 가 이미 정리 기사가 없는 여러 매체 묶음이다(매체 수 많은 순).
4. 정리 기사 쓰기(하한 5편, 최대 10건): groups 위에서부터, 각 묶음의 members 제목과 요약에 나온 사실만으로 쓴다. 묶음이 10개보다 적으면 한 매체만 보도했더라도 중요한 소식(주요 기업 발표, 정책, 대형 투자, 연구 성과)을 단독 보도로 골라 쓰고 본문에 출처 매체를 밝힌다(recentArticles 에서 articles.json 을 직접 보고 고른다. 제한 매체 restricted 는 쓰지 않는다). 하루에 정리 기사는 10건을 넘기지 않는다.
   - 하루 5편 하한(2026-12-07 사용자 결정): 기준은 그날 새로 올린 정리 기사(type 이 없는 글)가 5편 이상인 것이다. 브리핑은 이 5편에 세지 않고 따로 1건 쓴다. 후보 묶음이 5개보다 적으면 단독 보도 중요 소식으로 채우고, 그래도 5편을 못 채우면 쓸 수 있는 만큼만 쓰고 WORKLOG 와 보고에 "5편 미달 n편, 사유: ..."를 적는다. 근거 없는 글로 숫자를 채우지 않는다.
   - 키워드 기록: 쓴 기사가 2번에서 받은 트렌드 키워드와 실제로 맞닿아 있을 때만(제목이나 요약에 그 키워드가 나오거나 소식의 직접 주제일 때) 기사에 keyword(그 키워드)와 keyword_date(그 키워드를 관측한 KST 날짜 YYYY-MM-DD)를 stories.json 항목에 넣는다. 안 맞으면 두 필드를 넣지 않는다(억지로 끼워 맞추지 않는다. 구글 트렌드 상위는 스포츠나 연예가 많아 AI 기사와 겹치는 날이 드물 수 있다). 그날 기록한 기사 수는 보고에 적는다.
   - 본문은 2-4문단, 공백 뺀 700자 이상(짧으면 색인에서 빠진다). 한국어 기사체(~했다).
   - 더한 가치: 쟁점이나 매체별 시각 차이, 기술 용어가 나오면 "용어 풀이: ..." 문단, 여러 날에 걸친 소식이면 "최근 흐름: ..." 문단, 자료에 일정이 있으면 앞으로 볼 일정. 모두 자료에 있는 사실만 쓰고 지어내지 않는다. 자료가 부족해 쓸 수 없으면 그 부분은 쓰지 않는다.
   - CLAUDE.md 주의점 1-7(잘린 요약 이어쓰기 금지, 매체 표현 그대로, 두 사실을 잇는 말이 새 사실을 만들면 금지, 원문 10어절 넘게 옮기기 금지, 매체 수는 sources 로 셀 수 있을 때만 등)을 지킨다. 줄표와 가운뎃점은 쓰지 않는다.
   - 제목은 50자 안쪽, points 는 3개로 각 40자 안쪽 명사형 문장.
   - 저장 형식: { id: "s<오늘 YYYYMMDD(KST)>-<첫 member id>", title, category(생성형AI, 반도체, 로봇, 정책, 기업, 연구, 보안/윤리, 일반 중 하나), published(members 중 가장 늦은 발행 시각 ISO), points[], body[], sources[{id, name(member.source), title, link}] }. 새 글은 public/data/stories.json 의 stories 배열에 넣는다(최신순 정렬 유지, note 와 deleted 필드는 그대로, deleted 에 있는 id 는 되살리지 않는다).
5. 오늘의 AI 브리핑: 한국 시간 18시 이후이면 하루 한 건. { id: "b<오늘 YYYYMMDD>", type: "briefing", title, category, published(지금 시각 ISO), points[], body[], sources[] } 형태이고 그날 가장 많이 보도된 소식 5-8개를 짧게 묶는다. 브리핑 sources 에 넣은 기사에 있는 사실만 쓴다(주의점 2). 이미 b<오늘>이 있으면 새로 쓰지 않는다.
6. 점검: node scripts/test.mjs 가 통과하는지 보고, stories.json 이 JSON 으로 열리는지 확인한다. 쓴 글마다 공백 뺀 본문 길이가 700자 이상인지, 사실이 근거 기사 제목과 요약에 있는지 한 번 훑는다. 문제 있는 글은 고치거나 뺀다.
7. 기록과 반영: git add public/data/stories.json 과 통계/트렌드키워드.csv 만 하고 커밋한다(메시지 "정리 기사 N건과 브리핑 (예약 작업 YYYY-MM-DD)"). 그 뒤 git pull --rebase --autostash origin main 을 다시 하고 git push origin main 한다(수집 워크플로가 30분마다 데이터를 커밋하므로 먼저 pull 이 필요하다). 강제 푸시 금지. 푸시가 거절되면 pull --rebase 후 한 번만 다시 시도하고, 그래도 안 되면 커밋만 두고 보고한다. 다른 파일은 커밋하지 않는다. 푸시에는 이미 로컬에 쌓인 다른 커밋도 함께 올라간다는 점을 보고에 적는다.
8. WORKLOG.md 의 "기록 (최신이 위)" 맨 위에 한 줄(날짜, 정리 기사 n건, 브리핑 여부, 푸시 결과)을 추가하고 커밋한다. WORKLOG 는 푸시하지 않는다(다음 날 stories.json 푸시 때 함께 올라간다).
9. 영문 번역은 이 작업에서 하지 않는다(en 필드가 없는 글은 영문 페이지가 만들어지지 않는다).
보고: 쓴 정리 기사 제목 목록, 브리핑 여부, 푸시 결과, 건너뛴 이유를 짧게.
