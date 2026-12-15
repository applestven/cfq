import { exec } from 'node:child_process';
import path from 'node:path';
import { RULE_TYPES, type RuleType } from '../types.js';
import { copyIfMissing, fileExists, listFiles, readText } from '../utils/fs.js';
import { rulesDir, templatesDir } from '../utils/paths.js';

function printUsage(): void {
  console.log(`用法：
  npx @oimgo/cfq rules              列出规则文件
  npx @oimgo/cfq rules add <type>   新增/补全规则文件
  npx @oimgo/cfq rules open         打开规则目录
  npx @oimgo/cfq rules show <type>  打印某类规则内容

规则类型：${RULE_TYPES.join(' | ')}`);
}

export function runRules(args: string[], cwd = process.cwd()): void {
  const sub = args[0];

  if (!sub) {
    listRules(cwd);
    return;
  }

  if (sub === 'add') {
    const type = args[1] as RuleType | undefined;
    if (!type || !RULE_TYPES.includes(type)) {
      console.error(`请指定规则类型：${RULE_TYPES.join(' | ')}`);
      process.exitCode = 1;
      return;
    }
    addRule(type, cwd);
    return;
  }

  if (sub === 'open') {
    openRules(cwd);
    return;
  }

  if (sub === 'show') {
    const type = args[1] as RuleType | undefined;
    if (!type || !RULE_TYPES.includes(type)) {
      console.error(`请指定规则类型：${RULE_TYPES.join(' | ')}`);
      process.exitCode = 1;
      return;
    }
    showRule(type, cwd);
    return;
  }

  printUsage();
  process.exitCode = 1;
}

function listRules(cwd: string): void {
  const dir = rulesDir(cwd);
  if (!fileExists(dir)) {
    console.log('尚未初始化。请先运行：npx @oimgo/cfq init');
    return;
  }

  const files = listFiles(dir).filter((f) => f.endsWith('.md'));
  console.log(`固定规则目录：${dir}\n`);
  if (!files.length) {
    console.log('(空)');
    return;
  }
  for (const f of files) {
    console.log(`  - ${f}`);
  }
  console.log('\n提示：长期规则请人工编辑上述 Markdown；不要自动写入全部确认结果。');
}

function addRule(type: RuleType, cwd: string): void {
  const src = path.join(templatesDir(), 'rules', `${type}.md`);
  const dest = path.join(rulesDir(cwd), `${type}.md`);
  if (!fileExists(src)) {
    console.error(`模板不存在：${src}`);
    process.exitCode = 1;
    return;
  }
  const created = copyIfMissing(src, dest);
  if (created) {
    console.log(`已创建：${dest}`);
  } else {
    console.log(`已存在：${dest}`);
  }
}

function showRule(type: RuleType, cwd: string): void {
  const dest = path.join(rulesDir(cwd), `${type}.md`);
  if (!fileExists(dest)) {
    console.error(`规则不存在：${dest}\n可运行：npx @oimgo/cfq rules add ${type}`);
    process.exitCode = 1;
    return;
  }
  console.log(readText(dest));
}

function openRules(cwd: string): void {
  const dir = rulesDir(cwd);
  if (!fileExists(dir)) {
    console.error('尚未初始化。请先运行：npx @oimgo/cfq init');
    process.exitCode = 1;
    return;
  }

  const platform = process.platform;
  const cmd =
    platform === 'win32'
      ? `explorer "${dir}"`
      : platform === 'darwin'
        ? `open "${dir}"`
        : `xdg-open "${dir}"`;

  exec(cmd, (err) => {
    if (err) {
      console.log(`规则目录：${dir}`);
      console.error('无法自动打开资源管理器，请手动访问上述路径。');
      return;
    }
    console.log(`已打开：${dir}`);
  });
}
