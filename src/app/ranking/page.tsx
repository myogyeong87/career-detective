'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface RankingEntry {
  name: string;
  job: string;
  score: number;
  timestamp: number;
}

export default function RankingPage() {
  const [classes, setClasses] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchRanking = useCallback(
    async (className: string) => {
      if (!className) return;
      setIsLoading(true);
      try {
        const res = await fetch(`/api/ranking?class=${encodeURIComponent(className)}`);
        const data = await res.json();
        setRanking(data.ranking ?? []);
        setLastUpdated(new Date());
      } catch {
        /* silent */
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // Load active classes
  useEffect(() => {
    fetch('/api/ranking')
      .then((r) => r.json())
      .then((d) => {
        const cls: string[] = d.classes ?? [];
        setClasses(cls);
        if (cls.length > 0) {
          setSelectedClass(cls[0]);
        }
      })
      .catch(() => {});
  }, []);

  // Load ranking when class changes
  useEffect(() => {
    if (selectedClass) fetchRanking(selectedClass);
  }, [selectedClass, fetchRanking]);

  // Auto-refresh every 10s
  useEffect(() => {
    if (!selectedClass) return;
    const id = setInterval(() => fetchRanking(selectedClass), 10000);
    return () => clearInterval(id);
  }, [selectedClass, fetchRanking]);

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="bg-detective min-h-screen p-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="text-center mb-6 pt-4">
        <div className="text-5xl mb-2">🏆</div>
        <h1
          className="text-3xl font-black text-amber-400 mb-1"
          style={{ textShadow: '0 0 15px #f59e0b88' }}
        >
          랭킹
        </h1>
        <p className="text-gray-500 text-xs">10초마다 자동 갱신</p>
      </div>

      {/* Class tabs */}
      {classes.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
          {classes.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedClass(c)}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                selectedClass === c
                  ? 'bg-amber-500 text-black border-amber-500 shadow-lg'
                  : 'bg-[#0f0f1a] text-gray-400 border-gray-800 hover:border-amber-500/40 hover:text-amber-400'
              }`}
              style={selectedClass === c ? { boxShadow: '0 0 12px #f59e0b55' } : {}}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-600">
          <p className="text-4xl mb-3">🔍</p>
          <p className="text-sm">아직 시작된 학급이 없어요</p>
        </div>
      )}

      {/* Ranking list */}
      {selectedClass && (
        <div className="space-y-2">
          {isLoading && ranking.length === 0 && (
            <div className="text-center py-8 text-gray-600 text-sm">불러오는 중...</div>
          )}

          {!isLoading && ranking.length === 0 && (
            <div className="text-center py-12">
              <p className="text-5xl mb-3">📭</p>
              <p className="text-gray-500 text-sm">{selectedClass}에 아직 기록이 없어요</p>
              <p className="text-gray-700 text-xs mt-1">첫 번째 탐정이 되어보세요!</p>
            </div>
          )}

          {ranking.map((entry, idx) => {
            const isTop3 = idx < 3;
            return (
              <div
                key={`${entry.name}-${entry.timestamp}`}
                className={`flex items-center gap-3 rounded-2xl px-4 py-4 transition-all animate-fade-in ${
                  idx === 0
                    ? 'rank-gold'
                    : idx === 1
                      ? 'rank-silver'
                      : idx === 2
                        ? 'rank-bronze'
                        : 'bg-[#0f0f1a] border border-gray-800/80'
                }`}
                style={
                  idx === 0
                    ? { boxShadow: '0 0 20px #f59e0b22' }
                    : idx === 1
                      ? { boxShadow: '0 0 15px #9ca3af11' }
                      : {}
                }
              >
                {/* Rank */}
                <div className="w-10 text-center flex-shrink-0">
                  {isTop3 ? (
                    <span className="text-2xl">{medals[idx]}</span>
                  ) : (
                    <span className="text-gray-500 font-bold text-lg">{idx + 1}</span>
                  )}
                </div>

                {/* Name & Job */}
                <div className="flex-1 min-w-0">
                  <p
                    className={`font-bold text-base truncate ${
                      idx === 0
                        ? 'text-amber-300'
                        : idx < 3
                          ? 'text-gray-200'
                          : 'text-gray-300'
                    }`}
                  >
                    {entry.name}
                  </p>
                  <p className="text-gray-500 text-xs truncate">{entry.job}</p>
                </div>

                {/* Score */}
                <div className="text-right flex-shrink-0">
                  <span
                    className={`font-black text-xl tabular-nums ${
                      idx === 0
                        ? 'text-amber-400'
                        : idx === 1
                          ? 'text-gray-300'
                          : idx === 2
                            ? 'text-orange-400'
                            : 'text-gray-400'
                    }`}
                    style={
                      idx === 0
                        ? { textShadow: '0 0 10px #f59e0b88' }
                        : {}
                    }
                  >
                    {entry.score}
                  </span>
                  <p className="text-gray-600 text-xs">점</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div className="mt-8 pb-6 text-center space-y-3">
        {lastUpdated && (
          <p className="text-gray-700 text-xs">
            마지막 갱신: {lastUpdated.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        )}
        <Link
          href="/"
          className="inline-block text-gray-500 hover:text-amber-400 text-sm transition-colors"
        >
          ← 게임 하러 가기
        </Link>
      </div>
    </div>
  );
}
