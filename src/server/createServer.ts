import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';
import type { Answer, AnswersFile, QuestionsFile } from '../types.js';
import { loadOrCreateAnswers, upsertAnswer } from '../utils/answers.js';
import {
  buildCodegenPrompt,
  isAllConfirmed,
  writeCodegenPromptIfComplete,
} from '../utils/codegenPrompt.js';
import { fileExists, readJson, readText } from '../utils/fs.js';
import { webDistDir } from '../utils/paths.js';

export interface ServeOptions {
  questionsPath: string;
  answersPath: string;
  host?: string;
  port?: number;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  const raw = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(raw);
}

function sendText(res: http.ServerResponse, status: number, text: string, type: string): void {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function progressOf(answers: AnswersFile): { total: number; confirmed: number } {
  const total = answers.answers.length;
  const confirmed = answers.answers.filter((a) => a.status === 'confirmed').length;
  return { total, confirmed };
}

export function createServer(options: ServeOptions): http.Server {
  const staticRoot = webDistDir();

  if (!fileExists(options.questionsPath)) {
    throw new Error(`找不到问题文件：${options.questionsPath}`);
  }

  const questions = readJson<QuestionsFile>(options.questionsPath);
  if (!Array.isArray(questions.questions)) {
    throw new Error('questions.json 格式错误：缺少 questions 数组');
  }

  // Ensure answers file exists and stays aligned
  loadOrCreateAnswers(options.answersPath, questions);

  const server = http.createServer(async (req, res) => {
    try {
      const method = req.method ?? 'GET';
      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

      if (method === 'GET' && url.pathname === '/api/session') {
        const q = readJson<QuestionsFile>(options.questionsPath);
        const a = loadOrCreateAnswers(options.answersPath, q);
        const complete = isAllConfirmed(a, q);
        if (complete) {
          writeCodegenPromptIfComplete(options.answersPath, q, a);
        }
        sendJson(res, 200, {
          title: q.title,
          description: q.description ?? '',
          questions: q.questions,
          answers: a.answers,
          progress: progressOf(a),
          updatedAt: a.updatedAt,
          questionsReadonly: true,
          complete,
        });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/answers') {
        const q = readJson<QuestionsFile>(options.questionsPath);
        const a = loadOrCreateAnswers(options.answersPath, q);
        sendJson(res, 200, a);
        return;
      }

      // Download Q&A export (questions + answers)
      if (method === 'GET' && url.pathname === '/api/export/qa') {
        const q = readJson<QuestionsFile>(options.questionsPath);
        const a = loadOrCreateAnswers(options.answersPath, q);
        const byId = new Map(a.answers.map((item) => [item.questionId, item]));
        const exportBody = {
          title: q.title,
          description: q.description ?? '',
          exportedAt: new Date().toISOString(),
          progress: progressOf(a),
          items: q.questions.map((question) => {
            const ans = byId.get(question.id);
            return {
              id: question.id,
              title: question.title,
              context: question.context,
              recommendation: question.recommendation,
              options: question.options,
              selected: ans?.selected ?? '',
              comment: ans?.comment ?? '',
              status: ans?.status ?? 'pending',
              updatedAt: ans?.updatedAt,
            };
          }),
          answers: a.answers,
          questions: q.questions,
        };
        const raw = `${JSON.stringify(exportBody, null, 2)}\n`;
        const filename = `cfq-qa-${Date.now()}.json`;
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-store',
        });
        res.end(raw);
        return;
      }

      // Download raw answers.json
      if (method === 'GET' && url.pathname === '/api/export/answers') {
        const q = readJson<QuestionsFile>(options.questionsPath);
        const a = loadOrCreateAnswers(options.answersPath, q);
        const raw = `${JSON.stringify(a, null, 2)}\n`;
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="answers.json"',
          'Cache-Control': 'no-store',
        });
        res.end(raw);
        return;
      }

      if (method === 'PUT' && url.pathname.startsWith('/api/answers/')) {
        const questionId = decodeURIComponent(url.pathname.slice('/api/answers/'.length));
        if (!questionId) {
          sendJson(res, 400, { error: '缺少 questionId' });
          return;
        }

        const q = readJson<QuestionsFile>(options.questionsPath);
        const exists = q.questions.some((item) => item.id === questionId);
        if (!exists) {
          sendJson(res, 404, { error: `未知问题：${questionId}` });
          return;
        }

        const raw = await readBody(req);
        let body: Partial<Answer>;
        try {
          body = JSON.parse(raw) as Partial<Answer>;
        } catch {
          sendJson(res, 400, { error: 'JSON 解析失败' });
          return;
        }

        const selected = typeof body.selected === 'string' ? body.selected.trim() : '';
        const comment = typeof body.comment === 'string' ? body.comment : '';
        const status = body.status === 'confirmed' ? 'confirmed' : 'pending';

        if (status === 'confirmed' && !selected) {
          sendJson(res, 400, { error: '确认前必须选择或填写答案' });
          return;
        }

        const next = upsertAnswer(options.answersPath, q, {
          questionId,
          selected,
          comment,
          status,
        });

        const progress = progressOf(next);
        const complete = isAllConfirmed(next, q);
        const codegenPath = complete
          ? writeCodegenPromptIfComplete(options.answersPath, q, next)
          : null;

        if (complete && codegenPath) {
          const prompt = buildCodegenPrompt(q, next);
          console.log('\n========== 全部问题已确认 ==========');
          console.log(`已写入：${codegenPath}`);
          console.log('---------- 复制到 Cursor Chat ----------');
          console.log(prompt);
          console.log('=====================================\n');
        }

        sendJson(res, 200, {
          answer: next.answers.find((a) => a.questionId === questionId),
          answers: next.answers,
          progress,
          updatedAt: next.updatedAt,
          complete,
        });
        return;
      }

      // Block write access to raw questions
      if (url.pathname.startsWith('/api/questions') && method !== 'GET') {
        sendJson(res, 403, { error: 'questions.json 只读，不允许产品修改原始问题' });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/questions') {
        sendJson(res, 200, readJson(options.questionsPath));
        return;
      }

      // Static assets from web build
      if (method === 'GET' || method === 'HEAD') {
        await serveStatic(staticRoot, url.pathname, res, method === 'HEAD');
        return;
      }

      sendJson(res, 404, { error: 'Not Found' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      sendJson(res, 500, { error: message });
    }
  });

  // Caller is responsible for listen (supports port fallback).
  return server;
}

async function serveStatic(
  root: string,
  pathname: string,
  res: http.ServerResponse,
  headOnly: boolean,
): Promise<void> {
  if (!fileExists(root)) {
    sendText(
      res,
      503,
      '前端尚未构建。请在工具目录执行：npm run build',
      'text/plain; charset=utf-8',
    );
    return;
  }

  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  // Prevent path traversal
  const safeRel = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(root, safeRel);

  if (!filePath.startsWith(root)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (!fileExists(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback
    filePath = path.join(root, 'index.html');
  }

  if (!fileExists(filePath)) {
    sendText(res, 404, 'Not Found', 'text/plain; charset=utf-8');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] ?? 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=3600',
  });
  if (headOnly) {
    res.end();
    return;
  }

  const binary = ['.png', '.ico', '.woff', '.woff2', '.jpg', '.jpeg', '.gif', '.webp'];
  if (binary.includes(ext)) {
    res.end(fs.readFileSync(filePath));
    return;
  }
  res.end(readText(filePath));
}
