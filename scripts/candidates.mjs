// 정리 기사 후보 묶음을 JSON 으로 출력합니다(글쓰기 예약 작업이 씁니다. API 키 없이 Claude 가 직접 글을 쓰는 운영용).
// 사용법: node scripts/candidates.mjs <articles.json 경로> [stories.json 경로] [최대 묶음 수]
// 규칙은 scripts/write.mjs 와 같습니다: 최근 48시간, 제한 매체 제외, 제목 두 글자 겹침 0.45 이상, 서로 다른 2개 매체 이상, 이미 정리 기사 근거로 쓴 기사 제외.
import { readFile } from 'node:fs/promises';

const [artPath, storyPath = 'public/data/stories.json', maxArg = '12'] = process.argv.slice(2);
if (!artPath) { console.error('사용법: node scripts/candidates.mjs <articles.json> [stories.json] [최대 묶음 수]'); process.exit(1); }
const readJson = async (f, d) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return d; } };
const { articles = [] } = await readJson(artPath, {});
const { stories = [] } = await readJson(storyPath, {});

const grams = (t) => { const s = t.replace(/\[[^\]]*\]|[^0-9A-Za-z가-힣]/g, '').toLowerCase(); const g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g; };
const sim = (a, b) => { if (a.size < 6 || b.size < 6) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.min(a.size, b.size); };

const since = Date.now() - 48 * 3600000;
const recent = articles.filter((a) => !a.restricted && new Date(a.published).getTime() >= since);
const G = new Map(recent.map((a) => [a.id, grams(a.title)]));
const covered = new Set(stories.flatMap((s) => (s.sources || []).map((x) => x.id)));
const used = new Set(), groups = [];
for (const a of recent) {
  if (used.has(a.id)) continue;
  const members = [a];
  for (const b of recent) if (b !== a && !used.has(b.id) && sim(G.get(a.id), G.get(b.id)) >= 0.45) members.push(b);
  members.forEach((m) => used.add(m.id));
  const outlets = new Set(members.map((m) => m.sourceId)).size;
  if (outlets >= 2) groups.push({ outlets, alreadyCovered: members.some((m) => covered.has(m.id)), members });
}
groups.sort((p, q) => q.outlets - p.outlets);
const pick = groups.filter((g) => !g.alreadyCovered).slice(0, Number(maxArg));
console.log(JSON.stringify({
  generatedAt: new Date().toISOString(),
  recentArticles: recent.length,
  groupsTotal: groups.length,
  groupsNotCovered: groups.filter((g) => !g.alreadyCovered).length,
  groups: pick.map((g) => ({ outlets: g.outlets, members: g.members.map((m) => ({ id: m.id, source: m.source, sourceId: m.sourceId, title: m.title, summary: m.summary || '', published: m.published, link: m.link, category: m.category })) })),
}, null, 2));
