import { NextResponse } from 'next/server';
import { getActiveClasses, addActiveClass, getRanking } from '@/lib/kv';

const ADMIN_PASSWORD = '0000';

export async function GET() {
  try {
    const classes = await getActiveClasses();
    return NextResponse.json({ classes });
  } catch (err) {
    console.error('classes GET error:', err);
    return NextResponse.json({ error: '학급 목록을 불러오는 중 오류가 발생했어요.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { password, className } = await request.json();

    if (password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: '비밀번호가 틀렸어요.' }, { status: 401 });
    }
    if (!className?.trim()) {
      return NextResponse.json({ error: '학급 이름을 입력해주세요.' }, { status: 400 });
    }

    await addActiveClass(className.trim());
    const ranking = await getRanking(className.trim());
    return NextResponse.json({ success: true, ranking });
  } catch (err) {
    console.error('classes POST error:', err);
    return NextResponse.json({ error: '학급 추가 중 오류가 발생했어요.' }, { status: 500 });
  }
}
