const fs = require('node:fs/promises');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');
const TARGET_DIRS = ['client/src', 'server/src'];
const ALLOWED_EXTENSIONS = new Set(['.js', '.jsx', '.css']);
const ALLOWLIST = new Set(['server/src/data/demoSeed.js']);
const MAX_LINES = 400;

async function collectFiles(dirPath) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (entry.isFile() && ALLOWED_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const violations = [];
  let checkedCount = 0;

  for (const relDir of TARGET_DIRS) {
    const absDir = path.join(repoRoot, relDir);
    const files = await collectFiles(absDir);
    for (const absFile of files) {
      const relFile = path.relative(repoRoot, absFile).split(path.sep).join('/');
      if (ALLOWLIST.has(relFile)) continue;

      const content = await fs.readFile(absFile, 'utf8');
      const lines = content === '' ? 0 : content.split(/\r\n|\r|\n/).length;
      checkedCount += 1;

      if (lines > MAX_LINES) {
        violations.push({ file: relFile, lines });
      }
    }
  }

  if (violations.length > 0) {
    console.error(`File size check failed (${MAX_LINES}-line limit exceeded):`);
    for (const v of violations) {
      console.error(`  - ${v.file}: ${v.lines} lines`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(
    `File size check passed: ${checkedCount} files in client/src and server/src are <= ${MAX_LINES} lines.`,
  );
}

main();
