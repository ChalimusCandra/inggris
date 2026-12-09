import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const modulesTsPath = path.join(rootDir, 'src', 'data', 'modules.ts');
const content = fs.readFileSync(modulesTsPath, 'utf8');

const idMatches = [...content.matchAll(/moduleId:\s*(\d+)/g)].map((m) => Number(m[1]));
const expectedIds = [1, 2, 3, 4, 5, 6, 7, 8];

if (JSON.stringify(idMatches) !== JSON.stringify(expectedIds)) {
  console.error('Module IDs mismatch:', idMatches);
  process.exit(1);
}

const sourceMatches = [...content.matchAll(/'(modul\/[^']+)'/g)].map((m) => m[1]);
const missingFiles = sourceMatches.filter((relPath) => !fs.existsSync(path.join(rootDir, relPath)));

if (missingFiles.length > 0) {
  console.error('Missing source files referenced in src/data/modules.ts:', missingFiles);
  process.exit(1);
}

console.log(`Verified ${idMatches.length} modules and ${sourceMatches.length} source file references.`);
