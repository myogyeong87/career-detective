import { kv } from '@vercel/kv';

export interface GameSession {
  job: string;
  jobDescription: string;
  name: string;
  className: string;
  questionsUsed: number;
  hintUsed: boolean;
  status: 'playing' | 'won';
}

export interface RankingEntry {
  name: string;
  job: string;
  score: number;
  timestamp: number;
}

// ─── Game Session ────────────────────────────────────────────────────────────

export async function getGameSession(sessionId: string): Promise<GameSession | null> {
  return kv.get<GameSession>(`game:${sessionId}`);
}

export async function setGameSession(sessionId: string, session: GameSession): Promise<void> {
  await kv.set(`game:${sessionId}`, session, { ex: 7200 });
}

// ─── Active Classes ───────────────────────────────────────────────────────────

export async function getActiveClasses(): Promise<string[]> {
  const classes = await kv.get<string[]>('classes:active');
  return classes ?? [];
}

export async function addActiveClass(className: string): Promise<void> {
  const classes = await getActiveClasses();
  if (!classes.includes(className)) {
    classes.push(className);
    classes.sort();
    await kv.set('classes:active', classes);
  }
}

// ─── Rankings ─────────────────────────────────────────────────────────────────

export async function getRanking(className: string): Promise<RankingEntry[]> {
  const ranking = await kv.get<RankingEntry[]>(`ranking:${className}`);
  return ranking ?? [];
}

export async function saveScore(className: string, entry: RankingEntry): Promise<void> {
  const ranking = await getRanking(className);
  const existingIdx = ranking.findIndex((r) => r.name === entry.name);

  if (existingIdx >= 0) {
    if (entry.score > ranking[existingIdx].score) {
      ranking[existingIdx] = entry;
    }
  } else {
    ranking.push(entry);
  }

  ranking.sort((a, b) => b.score - a.score);
  await kv.set(`ranking:${className}`, ranking);
}

export async function resetRanking(className: string): Promise<void> {
  await kv.del(`ranking:${className}`);
}
