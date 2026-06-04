'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import Link from 'next/link';

type AppView = 'home' | 'game' | 'result';

interface ChatMessage {
  id: number;
  role: 'user' | 'ai' | 'system';
  text: string;
}

interface GameState {
  sessionId: string;
  questionsLeft: number;
  hintUsed: boolean;
  noMoreQuestions: boolean;
}

export default function HomePage() {
  const [view, setView] = useState<AppView>('home');

  // Home state
  const [playerName, setPlayerName] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [activeClasses, setActiveClasses] = useState<string[]>([]);
  const [isStarting, setIsStarting] = useState(false);

  // Game state
  const [game, setGame] = useState<GameState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showGuessModal, setShowGuessModal] = useState(false);
  const [guessText, setGuessText] = useState('');

  // Result state
  const [isWin, setIsWin] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [finalJob, setFinalJob] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const guessInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/admin/classes')
      .then((r) => r.json())
      .then((d) => setActiveClasses(d.classes ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (showGuessModal) {
      setTimeout(() => guessInputRef.current?.focus(), 50);
    }
  }, [showGuessModal]);

  const pushMessage = (role: ChatMessage['role'], text: string) => {
    setMessages((prev) => [...prev, { id: Date.now() + Math.random(), role, text }]);
  };

  function calcScore(questionsUsed: number, hintUsed: boolean) {
    return Math.max(0, 250 - questionsUsed * 10 - (hintUsed ? 50 : 0));
  }

  // ─── Handlers ────────────────────────────────────────────────────────────────

  async function handleStart() {
    if (!playerName.trim()) return;
    if (!selectedClass) return;
    setIsStarting(true);
    try {
      const res = await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName.trim(), className: selectedClass }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error ?? '게임 시작 오류');
        return;
      }
      setGame({ sessionId: data.sessionId, questionsLeft: 10, hintUsed: false, noMoreQuestions: false });
      setMessages([
        {
          id: 1,
          role: 'system',
          text: '🔍 수사 시작! 예/아니오로 대답할 수 있는 질문을 해보세요.',
        },
      ]);
      setView('game');
    } catch {
      alert('오류가 발생했어요. 다시 시도해주세요.');
    } finally {
      setIsStarting(false);
    }
  }

  async function handleAsk(e: FormEvent) {
    e.preventDefault();
    if (!inputText.trim() || !game || isSending || game.noMoreQuestions) return;

    const q = inputText.trim();
    setInputText('');
    setIsSending(true);
    pushMessage('user', q);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: game.sessionId, question: q }),
      });
      const data = await res.json();

      if (!res.ok) {
        pushMessage('system', data.error ?? '오류가 발생했어요.');
        return;
      }

      pushMessage('ai', data.answer);
      setGame((g) =>
        g
          ? {
              ...g,
              questionsLeft: data.questionsLeft,
              noMoreQuestions: data.noMoreQuestions ?? false,
            }
          : g,
      );

      if (data.noMoreQuestions) {
        pushMessage('system', '❗ 질문 횟수를 모두 사용했어요! 정답 맞히기를 시도해보세요.');
      }
    } catch {
      pushMessage('system', '오류가 발생했어요.');
    } finally {
      setIsSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  async function handleHint() {
    if (!game || game.hintUsed || isSending) return;
    setIsSending(true);
    try {
      const res = await fetch('/api/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: game.sessionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushMessage('system', data.error ?? '힌트 오류');
        return;
      }
      setGame((g) => (g ? { ...g, hintUsed: true } : g));
      pushMessage('system', `💡 힌트: ${data.hint}  (-50점)`);
    } catch {
      pushMessage('system', '오류가 발생했어요.');
    } finally {
      setIsSending(false);
    }
  }

  async function handleGuess() {
    if (!guessText.trim() || !game || isSending) return;
    const g = guessText.trim();
    setIsSending(true);
    try {
      const res = await fetch('/api/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: game.sessionId, guess: g }),
      });
      const data = await res.json();

      if (!res.ok) {
        pushMessage('system', data.error ?? '오류가 발생했어요.');
        setShowGuessModal(false);
        return;
      }

      setShowGuessModal(false);
      setGuessText('');

      if (data.correct) {
        pushMessage('system', `🎉 정답! "${data.job}" 맞아요! 최종 점수: ${data.score}점`);
        setIsWin(true);
        setFinalScore(data.score);
        setFinalJob(data.job);
        setTimeout(() => setView('result'), 1800);
      } else {
        pushMessage('system', data.message);
      }
    } catch {
      pushMessage('system', '오류가 발생했어요.');
    } finally {
      setIsSending(false);
    }
  }

  function handleGiveUp() {
    setIsWin(false);
    setFinalScore(0);
    setFinalJob('');
    setView('result');
  }

  function handleRestart() {
    setView('home');
    setGame(null);
    setMessages([]);
    setInputText('');
    setGuessText('');
    setIsWin(false);
    setFinalScore(0);
    setFinalJob('');
  }

  // ─── Views ───────────────────────────────────────────────────────────────────

  if (view === 'home') {
    return (
      <div className="bg-detective min-h-screen flex flex-col items-center justify-center p-5">
        {/* Logo */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="text-7xl mb-3 drop-shadow-lg">🔍</div>
          <h1
            className="text-4xl font-black text-amber-400 tracking-tight mb-1"
            style={{ textShadow: '0 0 20px #f59e0b88' }}
          >
            진로 탐정단
          </h1>
          <p className="text-gray-500 text-sm">스무고개로 직업을 맞혀라!</p>
        </div>

        {/* Card */}
        <div className="w-full max-w-sm bg-[#0f0f1a] rounded-2xl p-6 card-border shadow-2xl animate-slide-up">
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1.5 font-medium">탐정 이름</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleStart()}
                placeholder="이름을 입력하세요"
                maxLength={10}
                className="w-full bg-[#1a1a2e] text-white rounded-xl px-4 py-3 text-sm border border-gray-700 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400/50 placeholder-gray-600 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1.5 font-medium">학급 선택</label>
              {activeClasses.length === 0 ? (
                <div className="w-full bg-[#1a1a2e] text-gray-600 rounded-xl px-4 py-3 text-sm border border-gray-700 flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gray-700 animate-pulse" />
                  선생님이 게임을 시작하기를 기다리는 중...
                </div>
              ) : (
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full bg-[#1a1a2e] text-white rounded-xl px-4 py-3 text-sm border border-gray-700 focus:border-amber-400 focus:outline-none appearance-none cursor-pointer transition-colors"
                >
                  <option value="">학급을 선택하세요</option>
                  {activeClasses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              onClick={handleStart}
              disabled={isStarting || !playerName.trim() || !selectedClass}
              className="w-full bg-amber-500 hover:bg-amber-400 active:bg-amber-600 disabled:bg-gray-800 disabled:text-gray-600 text-black font-black rounded-xl py-3.5 text-sm transition-all duration-150 shadow-lg disabled:shadow-none"
              style={
                playerName.trim() && selectedClass
                  ? { boxShadow: '0 0 20px #f59e0b55' }
                  : {}
              }
            >
              {isStarting ? '시작하는 중...' : '🔍 수사 시작!'}
            </button>
          </div>
        </div>

        <div className="flex gap-5 mt-6 text-xs">
          <Link href="/ranking" className="text-gray-500 hover:text-amber-400 transition-colors">
            🏆 랭킹 보기
          </Link>
          <Link href="/admin" className="text-gray-700 hover:text-gray-500 transition-colors">
            선생님 화면
          </Link>
        </div>
      </div>
    );
  }

  if (view === 'game' && game) {
    const questionsUsed = 10 - game.questionsLeft;
    const currentScore = calcScore(questionsUsed, game.hintUsed);

    return (
      <div className="bg-detective min-h-screen flex flex-col max-w-lg mx-auto relative">
        {/* Header */}
        <div className="bg-[#0f0f1a]/95 backdrop-blur border-b border-gray-800/80 px-4 py-3 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            {/* Question counter */}
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-xs">질문</span>
              <span className="text-white font-bold text-sm tabular-nums">
                {questionsUsed}
                <span className="text-gray-600">/10</span>
              </span>
              <div className="flex gap-0.5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      i < questionsUsed ? 'bg-amber-500' : 'bg-gray-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Score + hint */}
            <div className="flex items-center gap-2">
              <span
                className="text-green-400 font-black text-lg tabular-nums"
                style={{ textShadow: '0 0 8px #10b98177' }}
              >
                {currentScore}
              </span>
              <span className="text-gray-600 text-xs">점</span>
              <button
                onClick={handleHint}
                disabled={game.hintUsed || isSending}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
                  game.hintUsed
                    ? 'border-gray-800 text-gray-700 cursor-not-allowed'
                    : 'border-amber-500/40 text-amber-400 hover:bg-amber-500/10 active:bg-amber-500/20'
                }`}
              >
                {game.hintUsed ? '힌트사용' : '💡 힌트'}
              </button>
            </div>
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide pb-32">
          {messages.map((msg) => {
            if (msg.role === 'system') {
              return (
                <div key={msg.id} className="flex justify-center animate-fade-in">
                  <span className="bg-gray-900/80 text-gray-400 text-xs rounded-full px-3 py-1 border border-gray-800">
                    {msg.text}
                  </span>
                </div>
              );
            }
            if (msg.role === 'ai') {
              return (
                <div key={msg.id} className="flex items-end gap-2 animate-slide-up">
                  <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-base flex-shrink-0">
                    🔍
                  </div>
                  <div className="bg-[#1a1a2e] text-white rounded-2xl rounded-bl-none px-4 py-2.5 text-sm max-w-[75%] border border-gray-800">
                    {msg.text}
                  </div>
                </div>
              );
            }
            return (
              <div key={msg.id} className="flex justify-end animate-slide-up">
                <div className="bg-amber-600 text-white rounded-2xl rounded-br-none px-4 py-2.5 text-sm max-w-[75%]">
                  {msg.text}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-end gap-2 animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-base flex-shrink-0">
                🔍
              </div>
              <div className="bg-[#1a1a2e] rounded-2xl rounded-bl-none px-4 py-3 border border-gray-800">
                <div className="flex gap-1 items-center">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce-dot"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom input area */}
        <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-[#0f0f1a]/95 backdrop-blur border-t border-gray-800/80 p-3 z-10">
          <form onSubmit={handleAsk} className="flex gap-2 mb-2">
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                game.noMoreQuestions
                  ? '질문 횟수 소진! 정답 맞히기를 눌러보세요'
                  : '예/아니오 질문을 입력하세요...'
              }
              disabled={isSending || game.noMoreQuestions}
              className="flex-1 bg-[#1a1a2e] text-white rounded-xl px-4 py-2.5 text-sm border border-gray-700 focus:border-amber-400 focus:outline-none placeholder-gray-600 disabled:opacity-40 transition-colors"
            />
            <button
              type="submit"
              disabled={isSending || !inputText.trim() || game.noMoreQuestions}
              className="bg-amber-500 hover:bg-amber-400 active:bg-amber-600 disabled:bg-gray-800 disabled:text-gray-600 text-black font-bold rounded-xl px-4 py-2.5 text-sm transition-all"
            >
              전송
            </button>
          </form>

          <div className="flex gap-2">
            <button
              onClick={() => setShowGuessModal(true)}
              disabled={isSending}
              className="flex-1 bg-[#1a1a2e] hover:bg-[#252540] active:bg-[#1a1a2e] text-amber-400 border border-amber-500/30 rounded-xl py-2.5 text-sm font-medium transition-all"
            >
              🎯 정답 맞히기
            </button>
            {game.noMoreQuestions && (
              <button
                onClick={handleGiveUp}
                className="bg-gray-800 hover:bg-gray-700 text-gray-400 border border-gray-700 rounded-xl px-4 py-2.5 text-sm transition-all"
              >
                포기
              </button>
            )}
          </div>
        </div>

        {/* Guess Modal */}
        {showGuessModal && (
          <div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-20 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowGuessModal(false)}
          >
            <div className="bg-[#0f0f1a] rounded-2xl p-6 w-full max-w-xs border border-amber-500/30 shadow-2xl animate-slide-up">
              <h3 className="text-white font-bold mb-1 text-base">정답 맞히기</h3>
              <p className="text-gray-500 text-xs mb-4">직업 이름을 정확히 입력하세요</p>
              <input
                ref={guessInputRef}
                type="text"
                value={guessText}
                onChange={(e) => setGuessText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGuess()}
                placeholder="예) 소방관"
                className="w-full bg-[#1a1a2e] text-white rounded-xl px-4 py-3 text-sm border border-gray-700 focus:border-amber-400 focus:outline-none mb-3 placeholder-gray-600 transition-colors"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowGuessModal(false);
                    setGuessText('');
                  }}
                  className="flex-1 bg-gray-800 text-gray-400 rounded-xl py-2.5 text-sm hover:bg-gray-700 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={handleGuess}
                  disabled={!guessText.trim() || isSending}
                  className="flex-1 bg-amber-500 text-black font-bold rounded-xl py-2.5 text-sm disabled:opacity-40 hover:bg-amber-400 transition-all"
                >
                  확인
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Result view
  return (
    <div className="bg-detective min-h-screen flex flex-col items-center justify-center p-5">
      <div className="text-center mb-8 animate-slide-up">
        <div className="text-7xl mb-4">{isWin ? '🎉' : '😢'}</div>
        <h2 className="text-2xl font-black text-white mb-3">
          {isWin ? '정답 맞혔어요!' : '아쉽네요!'}
        </h2>

        {isWin ? (
          <>
            <p className="text-gray-400 text-sm mb-1">맞힌 직업</p>
            <p className="text-amber-400 text-xl font-bold mb-4">{finalJob}</p>
            <div
              className="text-5xl font-black text-green-400"
              style={{ textShadow: '0 0 20px #10b98177' }}
            >
              {finalScore}점
            </div>
          </>
        ) : (
          <p className="text-gray-500 text-sm">0점 — 다음에 도전해봐요!</p>
        )}
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs animate-fade-in">
        <Link
          href="/ranking"
          className="bg-amber-500 hover:bg-amber-400 text-black font-black text-center rounded-xl py-3.5 text-sm transition-all shadow-lg"
          style={{ boxShadow: '0 0 20px #f59e0b44' }}
        >
          🏆 랭킹 보기
        </Link>
        <button
          onClick={handleRestart}
          className="bg-[#1a1a2e] text-gray-300 font-medium text-center rounded-xl py-3.5 text-sm border border-gray-700 hover:border-gray-600 transition-colors"
        >
          다시 도전하기
        </button>
      </div>
    </div>
  );
}
