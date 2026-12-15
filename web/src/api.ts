import type { Answer, AnswerStatus, Session } from './types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `请求失败 ${res.status}`);
  }
  return data;
}

export function fetchSession(): Promise<Session> {
  return request<Session>('/api/session');
}

export function saveAnswer(
  questionId: string,
  payload: {
    selected: string;
    comment: string;
    status: AnswerStatus;
  },
): Promise<{
  answer: Answer;
  answers: Answer[];
  progress: { total: number; confirmed: number };
  updatedAt?: string;
  complete?: boolean;
}> {
  return request(`/api/answers/${encodeURIComponent(questionId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
