import { NextResponse } from 'next/server';
import { resetRanking, addActiveClass } from '@/lib/kv';

const ADMIN_PASSWORD = '0000';

export async function POST(request: Request) {
  try {
    const { password, className } = await request.json();

    if (password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: '비밀번호가 틀렸어요.' }, { status: 401 });
    }
    if (!className?.trim()) {
      return NextResponse.json({ error: '학급 이름을 입력해주세요.' }, { status: 400 });
    }

    const name = className.trim();
    await resetRanking(name);
    await addActiveClass(name);

    return NextResponse.json({ success: true, message: `${name} 랭킹이 초기화되었어요.` });
  } catch (err) {
    console.error('reset error:', err);
    return NextResponse.json({ error: '초기화 중 오류가 발생했어요.' }, { status: 500 });
  }
}
