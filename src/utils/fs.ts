import fs from 'node:fs';
import path from 'node:path';

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

export function readText(filePath: string): string {
  return fs.readFileSync(filePath, 'utf8');
}

export function writeText(filePath: string, content: string): void {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content, 'utf8');
}

export function readJson<T>(filePath: string): T {
  return JSON.parse(readText(filePath)) as T;
}

export function writeJson(filePath: string, data: unknown): void {
  writeText(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

/** Copy file only if destination does not exist (unless force). */
export function copyIfMissing(src: string, dest: string, force = false): boolean {
  if (!force && fileExists(dest)) return false;
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
  return true;
}

/** Always overwrite destination with source. */
export function copyForce(src: string, dest: string): void {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

export function listFiles(dir: string): string[] {
  if (!fileExists(dir)) return [];
  return fs.readdirSync(dir).filter((name) => {
    const full = path.join(dir, name);
    return fs.statSync(full).isFile();
  });
}

/** True if file looks like an untouched cfq stock template (safe to upgrade). */
export function isManagedOrStockTemplate(content: string): boolean {
  if (content.includes('<!-- cfq:managed -->')) return true;
  // legacy thin templates from early versions
  if (content.includes('（在此补充）')) return true;
  return false;
}
