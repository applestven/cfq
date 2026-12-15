import path from 'node:path';
import type { AnswersFile, QuestionsFile } from '../types.js';
import { writeText } from './fs.js';

export function isAllConfirmed(answers: AnswersFile, questions: QuestionsFile): boolean {
  if (!questions.questions.length) return false;
  const byId = new Map(answers.answers.map((a) => [a.questionId, a]));
  return questions.questions.every((q) => byId.get(q.id)?.status === 'confirmed');
}

export function buildCodegenPrompt(
  questions: QuestionsFile,
  answers: AnswersFile,
): string {
  const byId = new Map(answers.answers.map((a) => [a.questionId, a]));
  const lines: string[] = [];

  lines.push(
    `根据 .cfq/answers.json、.cfq/questions.json、源需求文档以及 .cfq/rules/ 固定规则，直接完成本需求的代码编写。不要只给方案，立即开始改代码。`,
  );
  lines.push('');
  lines.push(`需求：${questions.title}`);
  if (questions.description) {
    lines.push(`说明：${questions.description}`);
  }
  lines.push('');
  lines.push('必读材料（按优先级）：');
  lines.push('1. `.cfq/answers.json` — 产品已确认结论（仅 status=confirmed 生效）');
  lines.push('2. `.cfq/questions.json` — 问题背景与选项上下文');
  lines.push('3. 源需求文档（如 `源需求.md` 或 docs 下对应需求说明，按实际路径读取）');
  lines.push('4. `.cfq/rules/`（business / database / api / development）');
  lines.push('5. `.cursor/rules/cfq.mdc`');
  lines.push('');
  lines.push('已确认结论摘要（必须遵守）：');

  for (const q of questions.questions) {
    const a = byId.get(q.id);
    const comment = a?.comment?.trim();
    lines.push(
      `- ${q.id} ${q.title} → ${a?.selected || '（缺失）'}${comment ? `；补充：${comment}` : ''}`,
    );
  }

  lines.push('');
  lines.push('执行要求：');
  lines.push('- 立即在当前项目中落地实现，按现有代码结构与风格修改/新增文件。');
  lines.push('- 严格按 answers.json 已确认结论实现，禁止猜测未确认业务条件。');
  lines.push('- 与固定规则冲突时先指出冲突点，再继续能安全推进的部分。');
  lines.push('- 纯技术细节自行决定；改动聚焦本需求，不做无关重构。');
  lines.push('- 需要接口/表结构/状态流转时，一并补齐到可运行程度。');
  lines.push('- 完成后简要说明改了哪些文件、如何验证。');
  lines.push('');
  lines.push('现在开始编写代码。');

  return lines.join('\n');
}

/** Write .cfq/CODEGEN_PROMPT.md next to answers.json when all confirmed. */
export function writeCodegenPromptIfComplete(
  answersPath: string,
  questions: QuestionsFile,
  answers: AnswersFile,
): string | null {
  if (!isAllConfirmed(answers, questions)) return null;
  const prompt = buildCodegenPrompt(questions, answers);
  const out = path.join(path.dirname(answersPath), 'CODEGEN_PROMPT.md');
  writeText(
    out,
    `# Cursor 编码提示（复制后直接开始写代码）\n\n> 整段复制到 Cursor Chat，Agent 会按 answers.json + 源需求开始改代码\n\n---\n\n${prompt}\n`,
  );
  return out;
}
