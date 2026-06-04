import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getGameSession, setGameSession } from '@/lib/kv';

const client = new Anthropic();

export async function POST(request: Request) {
  try {
    const { sessionId, question } = await request.json();

    if (!sessionId || !question?.trim()) {
      return NextResponse.json({ error: '잘못된 요청이에요.' }, { status: 400 });
    }

    const session = await getGameSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: '게임 세션을 찾을 수 없어요.' }, { status: 404 });
    }
    if (session.status !== 'playing') {
      return NextResponse.json({ error: '게임이 이미 끝났어요.' }, { status: 400 });
    }
    if (session.questionsUsed >= 10) {
      return NextResponse.json({ error: '질문 횟수를 모두 사용했어요.' }, { status: 400 });
    }

    const systemPrompt = `당신은 스무고개 게임의 AI입니다.
숨겨진 직업: ${session.job}
직업 설명: ${session.jobDescription}

반드시 아래 규칙을 따르세요:
1. 학생이 예/아니오로 대답할 수 있는 질문을 하면, 반드시 "예" 또는 "아니오" 중 하나만 답하세요.
2. 예/아니오로 판단할 수 없는 질문이면: "예/아니오로 대답할 수 있는 질문을 해주세요!" 라고만 답하세요.
3. 직업 이름(${session.job})을 절대 언급하지 마세요.
4. 부연설명, 힌트, 이모지를 절대 추가하지 마세요.
5. 답변은 반드시 "예", "아니오", "예/아니오로 대답할 수 있는 질문을 해주세요!" 세 가지 중 하나여야 합니다.`;

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 60,
      system: [
        {
          type: 'text',
          text: systemPrompt,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: question.trim() }],
    });

    const rawAnswer = (message.content[0] as { type: string; text: string }).text.trim();

    // Sanitize: only allow the three valid answers
    let answer: string;
    if (rawAnswer === '예') {
      answer = '예';
    } else if (rawAnswer === '아니오') {
      answer = '아니오';
    } else {
      answer = '예/아니오로 대답할 수 있는 질문을 해주세요!';
    }

    const newQuestionsUsed = session.questionsUsed + 1;
    const questionsLeft = 10 - newQuestionsUsed;

    await setGameSession(sessionId, { ...session, questionsUsed: newQuestionsUsed });

    return NextResponse.json({ answer, questionsLeft, noMoreQuestions: questionsLeft === 0 });
  } catch (err) {
    console.error('ask error:', err);
    return NextResponse.json({ error: 'AI 응답 중 오류가 발생했어요.' }, { status: 500 });
  }
}
