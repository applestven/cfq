export interface Question {
  id: string;
  title: string;
  context: string;
  recommendation: string;
  options: string[];
  allowCustom?: boolean;
}

export type AnswerStatus = 'pending' | 'confirmed';

export interface Answer {
  questionId: string;
  selected: string;
  comment: string;
  status: AnswerStatus;
  updatedAt?: string;
}

export interface Session {
  title: string;
  description: string;
  questions: Question[];
  answers: Answer[];
  progress: { total: number; confirmed: number };
  updatedAt?: string;
  questionsReadonly: boolean;
  complete?: boolean;
}
