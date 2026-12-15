import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolve the installed package root (works for local build and npx/npm install).
 * Walk upward from this file until package.json with name "@oimgo/cfq" is found.
 */
export function packageRoot(): string {
  let dir = __dirname;
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(dir, 'package.json');
    if (fs.existsSync(candidate)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(candidate, 'utf8')) as { name?: string };
        if (pkg.name === '@oimgo/cfq') return dir;
      } catch {
        // continue walking
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  // Fallback: dist/utils → package root
  return path.resolve(__dirname, '../..');
}

/** Built-in templates shipped inside the npm package */
export function templatesDir(): string {
  return path.join(packageRoot(), 'templates');
}

/** Prebuilt React confirmation UI shipped inside the npm package */
export function webDistDir(): string {
  return path.join(packageRoot(), 'web', 'dist');
}

/** User project data dir — always relative to process.cwd(), never the package install dir */
export function reqReviewDir(cwd = process.cwd()): string {
  return path.join(cwd, '.cfq');
}

export function rulesDir(cwd = process.cwd()): string {
  return path.join(reqReviewDir(cwd), 'rules');
}

export function cursorRulesDir(cwd = process.cwd()): string {
  return path.join(cwd, '.cursor', 'rules');
}

export function defaultQuestionsPath(cwd = process.cwd()): string {
  return path.join(reqReviewDir(cwd), 'questions.json');
}

export function defaultAnswersPath(cwd = process.cwd()): string {
  return path.join(reqReviewDir(cwd), 'answers.json');
}
