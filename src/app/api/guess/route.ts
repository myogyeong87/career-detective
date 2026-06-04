import { NextResponse } from 'next/server';
import { getGameSession, setGameSession, saveScore } from '@/lib/kv';

function normalize(s: string): string {
  return s.replace(/\s/g, '').toLowerCase();
}

export async function POST(request: Request) {
  try {
    const { sessionId, guess } = await request.json();

    if (!sessionId || !guess?.trim()) {
      return NextResponse.json({ error: '잘못된 요청이에요.' }, { status: 400 });
    }

    const session = await getGameSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: '게임 세션을 찾을 수 없어요.' }, { status: 404 });
    }
    if (session.status !== 'playing') {
      return NextResponse.json({ error: '게임이 이미 끝났어요.' }, { status: 400 });
    }

    const isCorrect = normalize(guess) === normalize(session.job);

    if (isCorrect) {
      const score = Math.max(
        0,
        250 - session.questionsUsed * 10 - (session.hintUsed ? 50 : 0),
      );

      await setGameSession(sessionId, { ...session, status: 'won' });
      await saveScore(session.className, {
        name: session.name,
        job: session.job,
        score,
        timestamp: Date.now(),
      });

      return NextResponse.json({ correct: true, score, job: session.job });
    }

    return NextResponse.json({ correct: false, message: '틀렸어요! 계속 질문해봐요' });
  } catch (err) {
    console.error('guess error:', err);
    return NextResponse.json({ error: '정답 확인 중 오류가 발생했어요.' }, { status: 500 });
  }
}
