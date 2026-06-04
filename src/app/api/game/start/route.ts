import { NextResponse } from 'next/server';
import { getRandomJob } from '@/lib/jobs';
import { setGameSession, getActiveClasses } from '@/lib/kv';

export async function POST(request: Request) {
  try {
    const { name, className } = await request.json();

    if (!name?.trim() || !className?.trim()) {
      return NextResponse.json({ error: '이름과 학급을 입력해주세요.' }, { status: 400 });
    }

    const activeClasses = await getActiveClasses();
    if (!activeClasses.includes(className)) {
      return NextResponse.json(
        { error: '선생님이 아직 이 학급의 게임을 시작하지 않았어요.' },
        { status: 400 },
      );
    }

    const job = getRandomJob();
    const sessionId = crypto.randomUUID();

    await setGameSession(sessionId, {
      job: job.name,
      jobDescription: job.description,
      name: name.trim(),
      className,
      questionsUsed: 0,
      hintUsed: false,
      status: 'playing',
    });

    return NextResponse.json({ sessionId, questionsLeft: 10 });
  } catch (err) {
    console.error('game/start error:', err);
    return NextResponse.json({ error: '게임을 시작하는 중 오류가 발생했어요.' }, { status: 500 });
  }
}
