export interface Question {
  id: string;
  title: string;
  context: string;
  recommendation: string;
  options: string[];
  allowCustom?: boolean;
}

export interface QuestionsFile {
  title: string;
  description?: string;
  questions: Question[];
}

export type AnswerStatus = 'pending' | 'confirmed';

export interface Answer {
  questionId: string;
  selected: string;
  comment: string;
  status: AnswerStatus;
  updatedAt?: string;
}

export interface AnswersFile {
  title?: string;
  updatedAt?: string;
  answers: Answer[];
}

export const RULE_TYPES = ['business', 'database', 'api', 'development'] as const;
export type RuleType = (typeof RULE_TYPES)[number];
