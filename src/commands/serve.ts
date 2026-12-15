import path from 'node:path';
import { createServer } from '../server/createServer.js';
import { loadOrCreateAnswers } from '../utils/answers.js';
import {
  buildCodegenPrompt,
  isAllConfirmed,
  writeCodegenPromptIfComplete,
} from '../utils/codegenPrompt.js';
import { fileExists, readJson } from '../utils/fs.js';
import { listenWithPortFallback } from '../utils/listen.js';
import { getLanIPv4 } from '../utils/network.js';
import { resolveQuestionsPath } from '../utils/resolveQuestions.js';
import type { QuestionsFile } from '../types.js';

export interface ServeCliOptions {
  questionsPath?: string;
  answersPath?: string;
  port?: number;
  host?: string;
}

export function runServe(options: ServeCliOptions): void {
  const resolved = resolveQuestionsPath(options.questionsPath);
  const questionsPath = resolved.path;

  if (!fileExists(questionsPath)) {
    console.error('找不到问题文件。已尝试：');
    for (const p of resolved.tried) console.error(`  - ${p}`);
    console.error('\n请先让 Cursor 生成 .cfq/questions.json，或指定正确路径：');
    console.error('  npx @oimgo/cfq .cfq/questions.json');
    console.error('\n可复制到 Cursor 的提示词见：.cfq/CURSOR_PROMPT.md');
    process.exitCode = 1;
    return;
  }

  const answersPath = path.resolve(
    process.cwd(),
    options.answersPath ?? path.join(path.dirname(questionsPath), 'answers.json'),
  );

  const preferredPort = options.port ?? 3789;
  const host = options.host ?? '0.0.0.0';
  const server = createServer({ questionsPath, answersPath, host, port: preferredPort });

  void listenWithPortFallback(server, host, preferredPort)
    .then(({ port }) => {
      const lan = getLanIPv4();
      console.log('cfq 已启动\n');
      console.log(`问题文件：${questionsPath}`);
      console.log(`回答文件：${answersPath}`);
      if (port !== preferredPort) {
        console.log(`端口 ${preferredPort} 已被占用，已自动切换到 ${port}`);
      }
      console.log();
      console.log(`本机访问：http://localhost:${port}`);
      if (lan.length) {
        for (const ip of lan) {
          console.log(`局域网访问：http://${ip}:${port}`);
        }
      } else {
        console.log('局域网访问：未能自动探测网卡 IP，请手动替换为本机局域网地址');
      }
      console.log();

      const q = readJson<QuestionsFile>(questionsPath);
      const a = loadOrCreateAnswers(answersPath, q);
      if (isAllConfirmed(a, q)) {
        const codegenPath = writeCodegenPromptIfComplete(answersPath, q, a);
        console.log('========== 全部问题已确认 ==========');
        if (codegenPath) console.log(`已写入：${codegenPath}`);
        console.log('---------- 复制到 Cursor Chat ----------');
        console.log(buildCodegenPrompt(q, a));
        console.log('=====================================\n');
      } else {
        console.log('等待产品确认...');
        console.log('全部确认后会写入 .cfq/CODEGEN_PROMPT.md，并在本控制台打印提示词。');
      }
      console.log('按 Ctrl+C 停止服务（回答已自动保存到 answers.json）');
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`启动失败：${message}`);
      process.exitCode = 1;
    });
}
