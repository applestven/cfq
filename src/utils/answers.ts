import type { Answer, AnswersFile, QuestionsFile } from '../types.js';
import { fileExists, readJson, writeJson } from './fs.js';

export function emptyAnswers(questions: QuestionsFile): AnswersFile {
  return {
    title: questions.title,
    updatedAt: new Date().toISOString(),
    answers: questions.questions.map((q) => ({
      questionId: q.id,
      selected: '',
      comment: '',
      status: 'pending',
    })),
  };
}

export function loadOrCreateAnswers(
  answersPath: string,
  questions: QuestionsFile,
): AnswersFile {
  if (!fileExists(answersPath)) {
    const created = emptyAnswers(questions);
    writeJson(answersPath, created);
    return created;
  }

  const existing = readJson<AnswersFile>(answersPath);
  const byId = new Map(existing.answers.map((a) => [a.questionId, a]));

  // Keep answers aligned with current questions; never drop confirmed answers for known ids.
  const merged: Answer[] = questions.questions.map((q) => {
    const prev = byId.get(q.id);
    if (prev) return prev;
    return {
      questionId: q.id,
      selected: '',
      comment: '',
      status: 'pending',
    };
  });

  const next: AnswersFile = {
    title: questions.title,
    updatedAt: existing.updatedAt ?? new Date().toISOString(),
    answers: merged,
  };

  writeJson(answersPath, next);
  return next;
}

export function upsertAnswer(
  answersPath: string,
  questions: QuestionsFile,
  patch: Pick<Answer, 'questionId' | 'selected' | 'comment' | 'status'>,
): AnswersFile {
  const current = loadOrCreateAnswers(answersPath, questions);
  const now = new Date().toISOString();
  const idx = current.answers.findIndex((a) => a.questionId === patch.questionId);

  const nextAnswer: Answer = {
    questionId: patch.questionId,
    selected: patch.selected,
    comment: patch.comment,
    status: patch.status,
    updatedAt: now,
  };

  if (idx >= 0) {
    current.answers[idx] = nextAnswer;
  } else {
    current.answers.push(nextAnswer);
  }

  current.updatedAt = now;
  writeJson(answersPath, current);
  return current;
}
