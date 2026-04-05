import { parse } from '@babel/parser';
import { SourceFile, StructuralElement } from '../types/review.js';

export function buildStructure(files: SourceFile[]): StructuralElement[] {
  return files.map((file) => {
    if (['TypeScript', 'JavaScript'].includes(file.language)) {
      return parseJsTsFile(file);
    }
    return parseHeuristically(file);
  });
}

function parseJsTsFile(file: SourceFile): StructuralElement {
  const imports: string[] = [];
  const functions: Array<{ name: string; line: number }> = [];
  const classes: Array<{ name: string; line: number }> = [];
  const interfaces: Array<{ name: string; line: number }> = [];
  const modules: string[] = [];

  try {
    const ast = parse(file.content, {
      sourceType: 'unambiguous',
      plugins: ['typescript', 'jsx', 'decorators-legacy'],
      errorRecovery: true
    });

    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;
      switch (node.type) {
        case 'ImportDeclaration':
          if (node.source?.value) imports.push(String(node.source.value));
          break;
        case 'FunctionDeclaration':
          if (node.id?.name) functions.push({ name: node.id.name, line: node.loc?.start?.line ?? 1 });
          break;
        case 'VariableDeclarator':
          if (node.id?.name && ['ArrowFunctionExpression', 'FunctionExpression'].includes(node.init?.type)) {
            functions.push({ name: node.id.name, line: node.loc?.start?.line ?? 1 });
          }
          break;
        case 'ClassDeclaration':
          if (node.id?.name) classes.push({ name: node.id.name, line: node.loc?.start?.line ?? 1 });
          break;
        case 'TSInterfaceDeclaration':
          if (node.id?.name) interfaces.push({ name: node.id.name, line: node.loc?.start?.line ?? 1 });
          break;
        case 'ExportNamedDeclaration':
        case 'ExportDefaultDeclaration':
          modules.push(file.path);
          break;
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') walk(value);
      }
    };

    walk(ast.program);
  } catch {
    return parseHeuristically(file);
  }

  return {
    filePath: file.path,
    language: file.language,
    imports: unique(imports),
    functions,
    classes,
    interfaces,
    modules: unique(modules)
  };
}

function parseHeuristically(file: SourceFile): StructuralElement {
  const lines = file.content.split('\n');
  const imports: string[] = [];
  const functions: Array<{ name: string; line: number }> = [];
  const classes: Array<{ name: string; line: number }> = [];
  const interfaces: Array<{ name: string; line: number }> = [];
  const modules: string[] = [];

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (/^(import|from|require\()/.test(trimmed)) imports.push(trimmed);
    const fnMatch = trimmed.match(/(?:def|function|func|public|private|protected)?\s*([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
    if (fnMatch) functions.push({ name: fnMatch[1], line: index + 1 });
    const classMatch = trimmed.match(/\b(class|interface|struct|trait)\s+([A-Za-z_][A-Za-z0-9_]*)/);
    if (classMatch) {
      if (classMatch[1] === 'interface') interfaces.push({ name: classMatch[2], line: index + 1 });
      else classes.push({ name: classMatch[2], line: index + 1 });
    }
    if (/module|namespace|package /.test(trimmed)) modules.push(trimmed);
  });

  return {
    filePath: file.path,
    language: file.language,
    imports: unique(imports).slice(0, 30),
    functions,
    classes,
    interfaces,
    modules: unique(modules)
  };
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}
