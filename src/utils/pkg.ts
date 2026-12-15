import fs from 'node:fs';
import path from 'node:path';
import { packageRoot } from './paths.js';

export interface PackageMeta {
  name: string;
  version: string;
}

export function readPackageMeta(): PackageMeta {
  const pkgPath = path.join(packageRoot(), 'package.json');
  const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as PackageMeta;
  return { name: raw.name, version: raw.version };
}
