import { useEffect, useMemo, useState } from 'react';
import { saveAnswer } from '../api';
import type { Answer, Question } from '../types';

interface Props {
  question: Question;
  answer?: Answer;
  onUpdated: (
    answers: Answer[],
    progress: { total: number; confirmed: number },
    extra?: { complete?: boolean },
  ) => void;
}

const CUSTOM_VALUE = '__custom__';

export function QuestionCard({ question, answer, onUpdated }: Props) {
  const initialSelected = answer?.selected ?? '';
  const isCustomInitial =
    !!initialSelected && !question.options.includes(initialSelected);

  const [choice, setChoice] = useState(
    isCustomInitial ? CUSTOM_VALUE : initialSelected,
  );
  const [customText, setCustomText] = useState(isCustomInitial ? initialSelected : '');
  const [comment, setComment] = useState(answer?.comment ?? '');
  const [saving, setSaving] = useState(false);
  const [hint, setHint] = useState<{ type: 'ok' | 'err' | ''; text: string }>({
    type: '',
    text: '',
  });

  useEffect(() => {
    const selected = answer?.selected ?? '';
    const custom = !!selected && !question.options.includes(selected);
    setChoice(custom ? CUSTOM_VALUE : selected);
    setCustomText(custom ? selected : '');
    setComment(answer?.comment ?? '');
  }, [answer?.selected, answer?.comment, answer?.status, question.options]);

  const resolvedSelected = useMemo(() => {
    if (choice === CUSTOM_VALUE) return customText.trim();
    return choice.trim();
  }, [choice, customText]);

  const status = answer?.status ?? 'pending';

  async function persist(nextStatus: 'pending' | 'confirmed') {
    if (nextStatus === 'confirmed' && !resolvedSelected) {
      setHint({ type: 'err', text: '请先选择或填写答案后再确认' });
      return;
    }

    setSaving(true);
    setHint({ type: '', text: '' });
    try {
      const result = await saveAnswer(question.id, {
        selected: resolvedSelected,
        comment: comment.trim(),
        status: nextStatus,
      });
      onUpdated(result.answers, result.progress, {
        complete: result.complete,
      });
      setHint({
        type: 'ok',
        text:
          nextStatus === 'confirmed'
            ? result.complete
              ? '全部已确认并保存'
              : '已确认并保存'
            : '草稿已自动保存',
      });
    } catch (err) {
      setHint({
        type: 'err',
        text: err instanceof Error ? err.message : '保存失败',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="card" id={`q-${question.id}`}>
      <div className="card-head">
        <div>
          <div className="card-id">{question.id}</div>
          <h2 className="card-title">{question.title}</h2>
        </div>
        <span className={`badge ${status}`}>
          {status === 'confirmed' ? '已确认' : '待确认'}
        </span>
      </div>

      <div className="section">
        <div className="section-label">问题背景</div>
        <div className="section-body">{question.context}</div>
      </div>

      <div className="section">
        <div className="section-label">后端推荐方案</div>
        <div className="section-body recommend">{question.recommendation}</div>
      </div>

      <div className="section">
        <div className="section-label">请选择答案</div>
        <div className="options" role="radiogroup" aria-label={question.title}>
          {question.options.map((opt) => (
            <label
              key={opt}
              className={`option ${choice === opt ? 'selected' : ''}`}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                checked={choice === opt}
                onChange={() => setChoice(opt)}
              />
              <span>{opt}</span>
            </label>
          ))}

          {question.allowCustom !== false && (
            <label
              className={`option ${choice === CUSTOM_VALUE ? 'selected' : ''}`}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                checked={choice === CUSTOM_VALUE}
                onChange={() => setChoice(CUSTOM_VALUE)}
              />
              <span>自定义回答</span>
            </label>
          )}
        </div>

        {choice === CUSTOM_VALUE && (
          <div className="custom-row">
            <input
              type="text"
              placeholder="填写你的业务结论"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="section">
        <div className="section-label">补充说明（可选）</div>
        <textarea
          className="comment-box"
          placeholder="补充边界、例外场景或与推荐方案的差异说明"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>

      <div className="actions">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={saving}
          onClick={() => void persist('pending')}
        >
          保存草稿
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving}
          onClick={() => void persist('confirmed')}
        >
          {status === 'confirmed' ? '更新确认' : '确认本条'}
        </button>
      </div>
      <div className={`save-hint ${hint.type}`}>{hint.text}</div>
    </article>
  );
}
