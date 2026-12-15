import path from 'node:path';
import { fileExists } from './fs.js';
import { defaultQuestionsPath } from './paths.js';

/**
 * Resolve questions.json path with friendly fallbacks:
 * 1. explicit path as given
 * 2. if basename-only like questions.json → try .cfq/questions.json
 * 3. default .cfq/questions.json
 */
export function resolveQuestionsPath(
  input: string | undefined,
  cwd = process.cwd(),
): { path: string; tried: string[] } {
  const tried: string[] = [];

  const candidates: string[] = [];
  if (input) {
    candidates.push(path.resolve(cwd, input));
    // bare filename → also try under .cfq/
    if (!input.includes('/') && !input.includes('\\')) {
      candidates.push(path.resolve(cwd, '.cfq', input));
    }
  }
  candidates.push(defaultQuestionsPath(cwd));

  for (const p of candidates) {
    if (!tried.includes(p)) tried.push(p);
    if (fileExists(p)) return { path: p, tried };
  }

  return { path: tried[0] ?? defaultQuestionsPath(cwd), tried };
}
