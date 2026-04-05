import path from 'node:path';
import fs from 'fs-extra';
import { globby } from 'globby';
import { SourceFile } from '../types/review.js';
import { DEFAULT_MAX_FILE_SIZE, DEFAULT_MAX_FILES, IGNORE_GLOBS, SUPPORTED_EXTENSIONS } from '../utils/constants.js';
import { countLines } from '../utils/text.js';

export async function scanSourceFiles(rootDir: string, maxFileSize = DEFAULT_MAX_FILE_SIZE, maxFiles = DEFAULT_MAX_FILES): Promise<SourceFile[]> {
  const patterns = Object.keys(SUPPORTED_EXTENSIONS).map((ext) => `**/*${ext}`);
  const files = await globby(patterns, { cwd: rootDir, gitignore: true, ignore: IGNORE_GLOBS, absolute: true });

  const selected = files.slice(0, maxFiles);
  const sourceFiles: SourceFile[] = [];

  for (const absolutePath of selected) {
    const stat = await fs.stat(absolutePath);
    if (stat.size > maxFileSize) continue;
    const content = await fs.readFile(absolutePath, 'utf8');
    const ext = path.extname(absolutePath).toLowerCase();
    sourceFiles.push({
      path: path.relative(rootDir, absolutePath),
      absolutePath,
      language: SUPPORTED_EXTENSIONS[ext] || 'Unknown',
      content,
      lineCount: countLines(content)
    });
  }

  return sourceFiles;
}
