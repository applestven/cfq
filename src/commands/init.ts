import path from 'node:path';
import {
  copyForce,
  ensureDir,
  fileExists,
  isManagedOrStockTemplate,
  readText,
  writeJson,
  writeText,
} from '../utils/fs.js';
import {
  cursorRulesDir,
  defaultAnswersPath,
  defaultQuestionsPath,
  reqReviewDir,
  rulesDir,
  templatesDir,
} from '../utils/paths.js';
import { RULE_TYPES } from '../types.js';
import { readPackageMeta } from '../utils/pkg.js';

export function runInit(cwd = process.cwd()): void {
  const tpl = templatesDir();
  const rr = reqReviewDir(cwd);
  const rules = rulesDir(cwd);
  const cursor = cursorRulesDir(cwd);
  const { version } = readPackageMeta();

  ensureDir(rules);
  ensureDir(cursor);
  ensureDir(path.join(rules, '_defaults'));

  const created: string[] = [];
  const updated: string[] = [];
  const kept: string[] = [];

  // rules: create / upgrade managed stock; never wipe customized user rules
  for (const type of RULE_TYPES) {
    const src = path.join(tpl, 'rules', `${type}.md`);
    const dest = path.join(rules, `${type}.md`);
    const upstream = path.join(rules, '_defaults', `${type}.md`);
    copyForce(src, upstream); // always refresh reference copy

    if (!fileExists(dest)) {
      copyForce(src, dest);
      created.push(`.cfq/rules/${type}.md`);
      continue;
    }

    const existing = readText(dest);
    if (isManagedOrStockTemplate(existing)) {
      copyForce(src, dest);
      updated.push(`.cfq/rules/${type}.md`);
    } else {
      kept.push(`.cfq/rules/${type}.md（已定制，保留；最新默认见 _defaults/${type}.md）`);
    }
  }

  // tool files: always sync to current package version
  const mdcSrc = path.join(tpl, 'cursor', 'cfq.mdc');
  const mdcDest = path.join(cursor, 'cfq.mdc');
  const mdcExisted = fileExists(mdcDest);
  copyForce(mdcSrc, mdcDest);
  (mdcExisted ? updated : created).push('.cursor/rules/cfq.mdc');

  const promptSrc = path.join(tpl, 'CURSOR_PROMPT.md');
  const promptDest = path.join(rr, 'CURSOR_PROMPT.md');
  const promptExisted = fileExists(promptDest);
  copyForce(promptSrc, promptDest);
  (promptExisted ? updated : created).push('.cfq/CURSOR_PROMPT.md');

  // project data: never overwrite
  const questionsPath = defaultQuestionsPath(cwd);
  if (!fileExists(questionsPath)) {
    writeText(questionsPath, readText(path.join(tpl, 'questions.example.json')));
    created.push('.cfq/questions.json');
  } else {
    kept.push('.cfq/questions.json（保留，不覆盖）');
  }

  const answersPath = defaultAnswersPath(cwd);
  if (!fileExists(answersPath)) {
    writeJson(answersPath, { answers: [], updatedAt: new Date().toISOString() });
    created.push('.cfq/answers.json');
  } else {
    kept.push('.cfq/answers.json（保留，不覆盖）');
  }

  writeJson(path.join(rr, 'meta.json'), {
    package: '@oimgo/cfq',
    version,
    updatedAt: new Date().toISOString(),
  });
  updated.push('.cfq/meta.json');

  console.log(`cfq 初始化完成（@oimgo/cfq@${version}）\n`);
  console.log(`项目目录：${rr}\n`);

  if (created.length) {
    console.log('已创建：');
    for (const f of created) console.log(`  + ${f}`);
    console.log();
  }
  if (updated.length) {
    console.log('已更新到当前版本：');
    for (const f of updated) console.log(`  ↑ ${f}`);
    console.log();
  }
  if (kept.length) {
    console.log('已保留（不影响现有使用）：');
    for (const f of kept) console.log(`  · ${f}`);
    console.log();
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('下一步：把下面这段复制到 Cursor Chat');
  console.log('（把 源需求.md 换成你的实际需求文档）');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log(`请阅读 .cfq/rules/ 下的固定规则，并分析需求文档「源需求.md」。
只提出真正影响开发的问题（业务模糊、规则缺失、异常/边界、多种解释、与规则冲突），
不要问纯技术细节。覆盖写入 .cfq/questions.json，字段包含：
title、description、questions[{id,title,context,recommendation,options,allowCustom}]。
写完后告诉我问题数量。`);
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('生成 questions.json 后启动确认页：');
  console.log('  npx @oimgo/cfq questions.json');
  console.log('产品确认完成后阅读：.cfq/answers.json');
  console.log('完整提示词备份：.cfq/CURSOR_PROMPT.md');
  console.log('\n提示：可随时再次执行 npx @oimgo/cfq init 升级模板，不会清空 answers/questions。');
}
