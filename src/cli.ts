#!/usr/bin/env node
import { runInit } from './commands/init.js';
import { runRules } from './commands/rules.js';
import { runServe } from './commands/serve.js';
import { readPackageMeta } from './utils/pkg.js';

function printHelp(): void {
  console.log(`cfq — 需求澄清与规则沉淀工具

用法：
  npx @oimgo/cfq init                     初始化 .cfq 与 Cursor 规则
  npx @oimgo/cfq questions.json           启动确认页（自动找 .cfq/questions.json）
  npx @oimgo/cfq serve                    同上（默认 .cfq/questions.json）
  npx @oimgo/cfq rules                    查看固定规则
  npx @oimgo/cfq rules add <type>         新增规则文件
  npx @oimgo/cfq rules open               打开规则目录
  npx @oimgo/cfq rules show <type>        打印规则内容
  npx @oimgo/cfq --help                   显示帮助
  npx @oimgo/cfq --version                显示版本

选项：
  --port <n>          服务端口（默认 3789）
  --host <addr>       监听地址（默认 0.0.0.0）
  --answers <path>    指定 answers.json 路径

规则类型：business | database | api | development

说明：
  .cfq/ 始终创建在当前工作目录，与 CLI 安装位置无关。
  确认页静态资源已打包进 npm 包，无需单独启动前端。`);
}

function printVersion(): void {
  const { name, version } = readPackageMeta();
  console.log(`${name} ${version}`);
}

function parseArgs(argv: string[]): {
  command: string;
  rest: string[];
  port?: number;
  host?: string;
  answers?: string;
  help?: boolean;
  version?: boolean;
} {
  const args = [...argv];
  let port: number | undefined;
  let host: string | undefined;
  let answers: string | undefined;
  let help = false;
  let version = false;
  const rest: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help' || a === '-h') {
      help = true;
      continue;
    }
    if (a === '--version' || a === '-v' || a === '-V') {
      version = true;
      continue;
    }
    if (a === '--port') {
      port = Number(args[++i]);
      continue;
    }
    if (a === '--host') {
      host = args[++i];
      continue;
    }
    if (a === '--answers') {
      answers = args[++i];
      continue;
    }
    if (a.startsWith('--port=')) {
      port = Number(a.slice('--port='.length));
      continue;
    }
    if (a.startsWith('--host=')) {
      host = a.slice('--host='.length);
      continue;
    }
    if (a.startsWith('--answers=')) {
      answers = a.slice('--answers='.length);
      continue;
    }
    rest.push(a);
  }

  const command = rest[0] ?? '';
  return { command, rest: rest.slice(1), port, host, answers, help, version };
}

function looksLikeJsonPath(value: string): boolean {
  return value.endsWith('.json');
}

function main(): void {
  const { command, rest, port, host, answers, help, version } = parseArgs(
    process.argv.slice(2),
  );

  if (version || command === 'version') {
    printVersion();
    return;
  }

  if (help || command === 'help' || command === '') {
    printHelp();
    return;
  }

  if (command === 'init') {
    runInit();
    return;
  }

  if (command === 'rules') {
    runRules(rest);
    return;
  }

  if (command === 'serve') {
    runServe({
      questionsPath: rest[0],
      answersPath: answers,
      port,
      host,
    });
    return;
  }

  // Shorthand: npx @oimgo/cfq questions.json（自动回退到 .cfq/questions.json）
  if (looksLikeJsonPath(command)) {
    runServe({
      questionsPath: command,
      answersPath: answers,
      port,
      host,
    });
    return;
  }

  console.error(`未知命令：${command}\n`);
  printHelp();
  process.exitCode = 1;
}

main();
