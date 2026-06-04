import { NextResponse } from 'next/server';
import { getGameSession, setGameSession } from '@/lib/kv';

export async function POST(request: Request) {
  try {
    const { sessionId } = await request.json();

    const session = await getGameSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: '게임 세션을 찾을 수 없어요.' }, { status: 404 });
    }
    if (session.status !== 'playing') {
      return NextResponse.json({ error: '게임이 이미 끝났어요.' }, { status: 400 });
    }
    if (session.hintUsed) {
      return NextResponse.json({ error: '힌트는 1번만 사용할 수 있어요.' }, { status: 400 });
    }

    await setGameSession(sessionId, { ...session, hintUsed: true });

    const firstChar = session.job[0];
    return NextResponse.json({ hint: `첫 글자는 '${firstChar}'예요!` });
  } catch (err) {
    console.error('hint error:', err);
    return NextResponse.json({ error: '힌트를 가져오는 중 오류가 발생했어요.' }, { status: 500 });
  }
}
