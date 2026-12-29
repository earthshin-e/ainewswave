// 운영 상태 점검: 문제가 있으면 한 줄씩 출력합니다. 워크플로가 출력이 있으면 Slack 으로 알립니다.
// 사용법: node scripts/health.mjs
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async (f) => { try { return JSON.parse(await readFile(path.join(root, f), 'utf8')); } catch { return null; } };
const problems = [];
const now = Date.now();
const kstHour = new Date(now + 9 * 3600000).getUTCHours();

const art = await read('public/data/articles.json');
if (!art) problems.push('articles.json 을 읽지 못했습니다.');
else {
  const failed = (art.status || []).filter((s) => !s.ok);
  const total = (art.status || []).length;
  if (total && failed.length / total > 0.3) problems.push(`피드 ${total}곳 중 ${failed.length}곳 수집 실패: ${failed.slice(0, 10).map((f) => f.name).join(', ')}`);
  const newest = Math.max(...(art.articles || []).map((a) => new Date(a.published).getTime()), 0);
  if (now - newest > 12 * 3600000) problems.push(`가장 최근 기사가 ${Math.round((now - newest) / 3600000)}시간 전입니다. 수집이 멈췄을 수 있습니다.`);
}

// 매일 22시(한국 시간) 일일 루틴 예약 작업이 정리 기사를 썼는지 봅니다(2026-12-22, 12/29 일일 루틴 22시 통일에 맞춰 기준을 22시에서 23시로 변경). 한국 시간 23시 이후에 오늘 날짜로 공개된 정리 기사나 브리핑이 하나도 없으면 알립니다.
// 같은 날 알림이 반복되지 않도록 보낸 날짜를 public/data/nowrite-alert.json 에 남기고, 워크플로가 다음 실행 때 직전 배포본에서 이어 받습니다.
const st = await read('public/data/stories.json');
if (st && kstHour >= 23) {
  const kstDay = (t) => new Date(new Date(t).getTime() + 9 * 3600000).toISOString().slice(0, 10);
  const today = kstDay(now);
  const wroteToday = (st.stories || []).some((s) => s.published && kstDay(s.published) === today);
  const sent = await read('public/data/nowrite-alert.json');
  if (!wroteToday && sent?.date !== today) {
    problems.push(`오늘(${today}) 공개된 정리 기사나 브리핑이 아직 없습니다. 22시 예약 작업(daily-2200-ainewswave)이 돌지 않았을 수 있습니다. Mac 이 꺼져 있었는지 확인하세요.`);
    await writeFile(path.join(root, 'public/data/nowrite-alert.json'), JSON.stringify({ date: today }));
  }
}

// 매일 예약 작업이 쓰는 기사별 핵심 요약이 끊기지 않았는지 봅니다. 최근 24시간 기사 중 요약이 붙은 비율이 저녁 9시 이후 20% 미만이면 경고합니다.
if (art && kstHour >= 21) {
  const day = (art.articles || []).filter((x) => now - new Date(x.published) < 24 * 3600000);
  const withP = day.filter((x) => x.points && x.points.length).length;
  if (day.length >= 20 && withP / day.length < 0.2) problems.push(`최근 24시간 기사 ${day.length}건 중 핵심 요약이 붙은 기사가 ${withP}건뿐입니다. 예약 작업(https://claude.ai/code/routines/trig_015PWzXq9y6NnXmAjTWuGsXH)과 public/data/points.json 을 확인하세요.`);
}

for (const p of problems) console.log(`- ${p}`);
