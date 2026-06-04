'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

const CLASSES = ['1반', '2반', '3반', '4반', '5반', '6반', '7반', '8반', '9반'];
const ADMIN_PASSWORD = '0000';

interface RankingEntry {
  name: string;
  job: string;
  score: number;
  timestamp: number;
}

export default function AdminPage() {
  const [isAuthed, setIsAuthed] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const [activeClasses, setActiveClasses] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState('1반');
  const [customClass, setCustomClass] = useState('');
  const [rankings, setRankings] = useState<Record<string, RankingEntry[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [classRes, rankRes] = await Promise.all([
        fetch('/api/admin/classes'),
        fetch('/api/ranking'),
      ]);
      const classData = await classRes.json();
      const rankData = await rankRes.json();
      setActiveClasses(classData.classes ?? []);
      setRankings(rankData.rankings ?? {});
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    if (isAuthed) fetchData();
  }, [isAuthed, fetchData]);

  function handleLogin() {
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAuthed(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setPasswordInput('');
    }
  }

  async function handleStartClass(name: string) {
    if (!name.trim()) return;
    setIsLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: ADMIN_PASSWORD, className: name.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`✅ ${data.message}`);
        await fetchData();
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch {
      setMessage('❌ 오류가 발생했어요.');
    } finally {
      setIsLoading(false);
    }
  }

  const currentRanking = rankings[selectedClass] ?? [];

  if (!isAuthed) {
    return (
      <div className="bg-detective min-h-screen flex items-center justify-center p-5">
        <div className="w-full max-w-xs bg-[#0f0f1a] rounded-2xl p-6 card-border shadow-2xl">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🔐</div>
            <h1 className="text-xl font-black text-white">선생님 화면</h1>
            <p className="text-gray-500 text-xs mt-1">비밀번호를 입력하세요</p>
          </div>

          <input
            type="password"
            value={passwordInput}
            onChange={(e) => {
              setPasswordInput(e.target.value);
              setPasswordError(false);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="비밀번호"
            maxLength={4}
            className={`w-full bg-[#1a1a2e] text-white text-center text-2xl tracking-widest rounded-xl px-4 py-3 border mb-3 focus:outline-none transition-colors ${
              passwordError
                ? 'border-red-500 focus:border-red-500'
                : 'border-gray-700 focus:border-amber-400'
            }`}
          />

          {passwordError && (
            <p className="text-red-400 text-xs text-center mb-3">비밀번호가 틀렸어요.</p>
          )}

          <button
            onClick={handleLogin}
            className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl py-3 text-sm transition-all"
          >
            입장
          </button>

          <div className="mt-4 text-center">
            <Link href="/" className="text-gray-600 hover:text-gray-400 text-xs transition-colors">
              ← 학생 화면으로
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-detective min-h-screen p-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-black text-amber-400">🔐 선생님 화면</h1>
          <p className="text-gray-500 text-xs mt-0.5">진로 탐정단 관리</p>
        </div>
        <Link href="/" className="text-gray-600 hover:text-gray-400 text-xs transition-colors">
          ← 학생 화면
        </Link>
      </div>

      {/* Start Class Section */}
      <div className="bg-[#0f0f1a] rounded-2xl p-5 card-border mb-4">
        <h2 className="text-sm font-bold text-white mb-4">새 학급 시작 / 랭킹 초기화</h2>

        <div className="grid grid-cols-3 gap-2 mb-4">
          {CLASSES.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedClass(c)}
              className={`py-2 rounded-xl text-sm font-medium transition-all border ${
                selectedClass === c
                  ? 'bg-amber-500 text-black border-amber-500'
                  : activeClasses.includes(c)
                    ? 'bg-[#1a1a2e] text-amber-400 border-amber-500/30'
                    : 'bg-[#1a1a2e] text-gray-500 border-gray-800'
              }`}
            >
              {c}
              {activeClasses.includes(c) && selectedClass !== c && (
                <span className="block text-[10px] text-amber-600 -mt-0.5">진행중</span>
              )}
            </button>
          ))}
        </div>

        {/* Custom class input */}
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={customClass}
            onChange={(e) => setCustomClass(e.target.value)}
            placeholder="직접 입력 (예: A반)"
            maxLength={6}
            className="flex-1 bg-[#1a1a2e] text-white rounded-xl px-3 py-2 text-sm border border-gray-700 focus:border-amber-400 focus:outline-none placeholder-gray-600 transition-colors"
          />
          <button
            onClick={() => {
              if (customClass.trim()) {
                setSelectedClass(customClass.trim());
                setCustomClass('');
              }
            }}
            disabled={!customClass.trim()}
            className="bg-gray-800 text-gray-300 rounded-xl px-3 py-2 text-sm border border-gray-700 disabled:opacity-40 hover:bg-gray-700 transition-colors"
          >
            선택
          </button>
        </div>

        <button
          onClick={() => handleStartClass(selectedClass)}
          disabled={isLoading || !selectedClass}
          className="w-full bg-amber-500 hover:bg-amber-400 disabled:bg-gray-800 disabled:text-gray-600 text-black font-black rounded-xl py-3 text-sm transition-all"
          style={{ boxShadow: '0 0 15px #f59e0b33' }}
        >
          {isLoading ? '처리 중...' : `🚀 ${selectedClass} 게임 시작 / 초기화`}
        </button>

        {message && (
          <p className="text-xs text-center mt-3 text-gray-400">{message}</p>
        )}
      </div>

      {/* Active Classes Overview */}
      <div className="bg-[#0f0f1a] rounded-2xl p-5 card-border mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-white">진행 중인 학급</h2>
          <button
            onClick={fetchData}
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            새로고침 ↻
          </button>
        </div>

        {activeClasses.length === 0 ? (
          <p className="text-gray-600 text-sm text-center py-4">진행 중인 학급이 없어요</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {activeClasses.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedClass(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  selectedClass === c
                    ? 'bg-amber-500 text-black border-amber-500'
                    : 'bg-[#1a1a2e] text-amber-400 border-amber-500/30 hover:border-amber-500/60'
                }`}
              >
                {c} ({(rankings[c] ?? []).length}명)
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Ranking for selected class */}
      <div className="bg-[#0f0f1a] rounded-2xl p-5 card-border">
        <h2 className="text-sm font-bold text-white mb-4">
          {selectedClass} 랭킹{' '}
          <span className="text-gray-500 font-normal">({currentRanking.length}명)</span>
        </h2>

        {currentRanking.length === 0 ? (
          <p className="text-gray-600 text-sm text-center py-6">아직 기록이 없어요</p>
        ) : (
          <div className="space-y-2">
            {currentRanking.map((entry, idx) => (
              <div
                key={`${entry.name}-${entry.timestamp}`}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
                  idx === 0 ? 'rank-gold' : idx === 1 ? 'rank-silver' : idx === 2 ? 'rank-bronze' : 'bg-[#1a1a2e] border border-gray-800'
                }`}
              >
                <span className="text-lg w-7 text-center">
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{entry.name}</p>
                  <p className="text-gray-500 text-xs truncate">{entry.job}</p>
                </div>
                <span
                  className={`font-black text-base tabular-nums ${
                    idx === 0 ? 'text-amber-400' : idx < 3 ? 'text-gray-300' : 'text-gray-400'
                  }`}
                >
                  {entry.score}점
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
