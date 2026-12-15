import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchSession } from './api';
import { QuestionCard } from './components/QuestionCard';
import type { Answer, Session } from './types';

type Filter = 'all' | 'pending' | 'confirmed';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSession();
      setSession(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const answerMap = useMemo(() => {
    const map = new Map<string, Answer>();
    session?.answers.forEach((a) => map.set(a.questionId, a));
    return map;
  }, [session?.answers]);

  const visibleQuestions = useMemo(() => {
    if (!session) return [];
    return session.questions.filter((q) => {
      const status = answerMap.get(q.id)?.status ?? 'pending';
      if (filter === 'all') return true;
      return status === filter;
    });
  }, [session, answerMap, filter]);

  const progress = session?.progress ?? { total: 0, confirmed: 0 };
  const percent =
    progress.total === 0 ? 0 : Math.round((progress.confirmed / progress.total) * 100);
  function handleUpdated(
    answers: Answer[],
    nextProgress: { total: number; confirmed: number },
    extra?: { complete?: boolean },
  ) {
    setSession((prev) =>
      prev
        ? {
            ...prev,
            answers,
            progress: nextProgress,
            updatedAt: new Date().toISOString(),
            complete: extra?.complete ?? prev.complete,
          }
        : prev,
    );
  }

  if (loading) {
    return (
      <div className="app-shell">
        <div className="state-panel">正在加载需求确认会话…</div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="app-shell">
        <div className="error-panel">
          <h2>无法加载会话</h2>
          <p>{error || '未知错误'}</p>
          <button type="button" className="btn btn-primary" onClick={() => void load()}>
            重试
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">cfq</div>
          <h1>{session.title}</h1>
          {session.description ? <p>{session.description}</p> : null}
        </div>
        <div className="progress-panel" aria-label="确认进度">
          <div className="progress-label">
            <span>确认进度</span>
            <span>
              {progress.confirmed}/{progress.total}（{percent}%）
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </header>

      <div className="toolbar">
        <div className="filters" role="tablist" aria-label="筛选">
          {(
            [
              ['all', '全部'],
              ['pending', '待确认'],
              ['confirmed', '已确认'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`chip ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="toolbar-actions">
          <a className="btn btn-ghost" href="/api/export/answers" download="answers.json">
            下载 answers.json
          </a>
          <a className="btn btn-primary" href="/api/export/qa" download>
            下载问答结果
          </a>
        </div>
      </div>

      <div className="question-list">
        {visibleQuestions.length === 0 ? (
          <div className="empty">当前筛选下没有问题</div>
        ) : (
          visibleQuestions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              answer={answerMap.get(q.id)}
              onUpdated={handleUpdated}
            />
          ))
        )}
      </div>
    </div>
  );
}
