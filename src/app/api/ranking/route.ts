import { NextResponse } from 'next/server';
import { getRanking, getActiveClasses } from '@/lib/kv';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const className = searchParams.get('class');

    if (className) {
      const ranking = await getRanking(className);
      return NextResponse.json({ ranking });
    }

    const classes = await getActiveClasses();
    const allRankings: Record<string, Awaited<ReturnType<typeof getRanking>>> = {};

    await Promise.all(
      classes.map(async (c) => {
        allRankings[c] = await getRanking(c);
      }),
    );

    return NextResponse.json({ rankings: allRankings, classes });
  } catch (err) {
    console.error('ranking error:', err);
    return NextResponse.json({ error: '랭킹을 불러오는 중 오류가 발생했어요.' }, { status: 500 });
  }
}
