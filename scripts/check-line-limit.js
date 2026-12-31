#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const TARGET_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.py',
  '.sql',
  '.css',
]);

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.venv',
  'venv',
  '__pycache__',
]);

const WARN_LIMIT = 700;
const MAX_LIMIT = 1000;

function collectCodeFiles(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        collectCodeFiles(fullPath, results);
      }
    } else if (entry.isFile() && TARGET_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      results.push(fullPath);
    }
  }
  return results;
}

function countLines(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.length === 0) return 0;
  return content.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').length;
}

function main() {
  const rootDir = path.resolve(process.argv[2] || process.cwd());
  const files = collectCodeFiles(rootDir).sort();
  const warnings = [];
  const failures = [];
  let maxFile = null;

  for (const filePath of files) {
    const relPath = path.relative(rootDir, filePath).split(path.sep).join('/');
    const lines = countLines(filePath);

    if (!maxFile || lines > maxFile.lines) {
      maxFile = { path: relPath, lines };
    }

    if (lines > MAX_LIMIT) {
      failures.push({ path: relPath, lines });
    } else if (lines > WARN_LIMIT) {
      warnings.push({ path: relPath, lines });
    }
  }

  for (const item of warnings) {
    console.warn(`WARN: ${item.path} (${item.lines} baris > batas peringatan ${WARN_LIMIT})`);
  }

  for (const item of failures) {
    console.error(`FAIL: ${item.path} (${item.lines} baris > batas keras ${MAX_LIMIT})`);
  }

  const maxInfo = maxFile ? `${maxFile.path} (${maxFile.lines} baris)` : '-';
  console.log(
    `Ringkasan: ${files.length} file kode diperiksa | terbesar: ${maxInfo} | peringatan: ${warnings.length} | gagal: ${failures.length}`
  );

  if (failures.length > 0) {
    process.exit(1);
  }
}

main();
