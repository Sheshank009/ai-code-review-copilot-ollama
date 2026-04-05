import { nanoid } from 'nanoid';
import { ReviewIssue, SourceFile, StructuralElement, IssueCategory, Severity } from '../types/review.js';
import { getSnippet, normalizeWhitespace } from '../utils/text.js';

interface RuleContext {
  file: SourceFile;
  structure?: StructuralElement;
}

interface RuleMatch {
  title: string;
  description: string;
  whyItMatters: string;
  remediation: string;
  impact: string;
  severity: Severity;
  category: IssueCategory;
  line: number;
  endLine?: number;
  tags: string[];
  confidence: number;
  sources: string[];
}

export function runStaticAnalysis(files: SourceFile[], structures: StructuralElement[]): ReviewIssue[] {
  const issues: ReviewIssue[] = [];
  const structureMap = new Map(structures.map((s) => [s.filePath, s]));

  for (const file of files) {
    const context: RuleContext = { file, structure: structureMap.get(file.path) };
    const matches = [
      ...findHardcodedSecrets(context),
      ...findUnsafeEval(context),
      ...findSqlInjectionRisks(context),
      ...findConsoleLoggingSecrets(context),
      ...findLongFunctions(context),
      ...findDeepNesting(context),
      ...findTodoFixme(context),
      ...findNPlusOnePatterns(context),
      ...findMissingErrorHandling(context),
      ...findBlockingPatterns(context)
    ];

    for (const match of matches) {
      issues.push({
        id: nanoid(10),
        severity: match.severity,
        category: match.category,
        title: match.title,
        description: match.description,
        whyItMatters: match.whyItMatters,
        remediation: match.remediation,
        impact: match.impact,
        tags: match.tags,
        confidence: match.confidence,
        sources: match.sources,
        location: {
          filePath: file.path,
          startLine: match.line,
          endLine: match.endLine ?? match.line,
          functionName: nearestFunction(context.structure, match.line),
          className: nearestClass(context.structure, match.line),
          codeBlock: getSnippet(file.content, match.line, match.endLine ?? match.line)
        },
        component: file.path.split('/')[0],
        snippet: getSnippet(file.content, match.line, match.endLine ?? match.line)
      });
    }
  }

  return dedupeIssues(issues);
}

function lineNumberAt(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

function nearestFunction(structure: StructuralElement | undefined, line: number): string | undefined {
  if (!structure?.functions.length) return undefined;
  return structure.functions.filter((f) => f.line <= line).sort((a, b) => b.line - a.line)[0]?.name;
}

function nearestClass(structure: StructuralElement | undefined, line: number): string | undefined {
  if (!structure?.classes.length) return undefined;
  return structure.classes.filter((c) => c.line <= line).sort((a, b) => b.line - a.line)[0]?.name;
}

function findHardcodedSecrets({ file }: RuleContext): RuleMatch[] {
  const regex = /(api[_-]?key|secret|token|password)\s*[:=]\s*['\"][^'\"]{8,}['\"]/gi;
  return findRegexMatches(file, regex, () => ({
    title: 'Possible hardcoded secret',
    description: 'A secret-looking value appears directly in source code.',
    whyItMatters: 'Hardcoded credentials can leak through source control, logs, or build artifacts.',
    remediation: 'Move credentials to environment variables or a secret manager and rotate exposed values.',
    impact: 'Increases the likelihood of credential exposure and unauthorized access.',
    severity: 'High',
    category: 'security',
    tags: ['secret', 'credentials', 'security'],
    confidence: 0.92,
    sources: ['regex:hardcoded_secret']
  }));
}

function findUnsafeEval({ file }: RuleContext): RuleMatch[] {
  const regex = /\b(eval|new Function)\s*\(/g;
  return findRegexMatches(file, regex, () => ({
    title: 'Dynamic code execution pattern',
    description: 'The code uses dynamic evaluation.',
    whyItMatters: 'Dynamic evaluation can introduce remote code execution and makes reasoning about behavior harder.',
    remediation: 'Replace dynamic evaluation with safe parsing or explicit control flow.',
    impact: 'Creates avoidable security and maintainability risk.',
    severity: 'Critical',
    category: 'security',
    tags: ['eval', 'rce', 'security'],
    confidence: 0.95,
    sources: ['regex:eval']
  }));
}

function findSqlInjectionRisks({ file }: RuleContext): RuleMatch[] {
  const regex = /(SELECT|INSERT|UPDATE|DELETE)[\s\S]{0,120}(\+|\$\{|%s|format\()/gi;
  return findRegexMatches(file, regex, () => ({
    title: 'Possible SQL injection risk',
    description: 'A query string appears to be assembled dynamically using string interpolation or concatenation.',
    whyItMatters: 'Unsanitized input in dynamic queries can let attackers modify or expose data.',
    remediation: 'Use parameterized queries, prepared statements, or query builders with bound parameters.',
    impact: 'May enable data leakage, corruption, or privilege escalation.',
    severity: 'Critical',
    category: 'security',
    tags: ['sql', 'injection', 'database'],
    confidence: 0.88,
    sources: ['regex:sql_injection']
  }));
}

function findConsoleLoggingSecrets({ file }: RuleContext): RuleMatch[] {
  const regex = /(console\.log|print|logger\.(info|debug|warn))\([^\n]{0,120}(token|secret|password|authorization)/gi;
  return findRegexMatches(file, regex, () => ({
    title: 'Sensitive data may be logged',
    description: 'Logging appears to include secret-related fields.',
    whyItMatters: 'Application logs often travel to shared systems and persist longer than intended.',
    remediation: 'Redact or omit secrets before logging.',
    impact: 'Can expose credentials or sensitive user data through observability pipelines.',
    severity: 'High',
    category: 'security',
    tags: ['logging', 'secret', 'privacy'],
    confidence: 0.84,
    sources: ['regex:sensitive_logging']
  }));
}

function findLongFunctions({ file, structure }: RuleContext): RuleMatch[] {
  if (!structure?.functions.length) return [];
  const lines = file.content.split('\n');
  return structure.functions.flatMap((fn, idx) => {
    const start = fn.line;
    const next = structure.functions[idx + 1]?.line ?? lines.length;
    const length = next - start;
    if (length < 80) return [];
    return [{
      title: 'Excessive function length',
      description: `Function \`${fn.name}\` appears unusually long (${length} lines).`,
      whyItMatters: 'Long functions are harder to test, review, and modify safely.',
      remediation: 'Split this function into focused helper functions and isolate side effects.',
      impact: 'Raises maintenance cost and defect likelihood.',
      severity: length > 140 ? 'High' : 'Medium',
      category: 'code_smell',
      line: start,
      endLine: next,
      tags: ['maintainability', 'long-function'],
      confidence: 0.82,
      sources: ['heuristic:function_length']
    } satisfies RuleMatch];
  });
}

function findDeepNesting({ file }: RuleContext): RuleMatch[] {
  const issues: RuleMatch[] = [];
  const lines = file.content.split('\n');
  lines.forEach((line, index) => {
    const indentation = line.match(/^\s*/)?.[0].length ?? 0;
    if (indentation >= 12 && /(if|for|while|switch|try|catch)/.test(line)) {
      issues.push({
        title: 'Deep nesting detected',
        description: 'This block appears deeply nested.',
        whyItMatters: 'Deep nesting increases cognitive load and makes control flow harder to verify.',
        remediation: 'Use guard clauses, extract functions, or simplify conditional logic.',
        impact: 'Higher complexity increases maintenance and review effort.',
        severity: indentation >= 20 ? 'High' : 'Medium',
        category: 'code_smell',
        line: index + 1,
        tags: ['nesting', 'complexity'],
        confidence: 0.76,
        sources: ['heuristic:deep_nesting']
      });
    }
  });
  return issues;
}

function findTodoFixme({ file }: RuleContext): RuleMatch[] {
  const regex = /(TODO|FIXME|HACK|XXX)/g;
  return findRegexMatches(file, regex, (matchText) => ({
    title: 'Outstanding implementation note',
    description: `Developer marker found: ${normalizeWhitespace(matchText)}.`,
    whyItMatters: 'Unresolved notes often indicate missing validation, unfinished edge cases, or technical debt.',
    remediation: 'Review whether this note should be resolved before shipping or tracked explicitly.',
    impact: 'May hide incomplete logic or deferred risk.',
    severity: 'Low',
    category: 'code_smell',
    tags: ['todo', 'technical-debt'],
    confidence: 0.62,
    sources: ['regex:todo']
  }));
}

function findNPlusOnePatterns({ file }: RuleContext): RuleMatch[] {
  const regex = /(for|foreach|map|forEach)[\s\S]{0,120}(fetch\(|axios\.|prisma\.|sequelize\.|query\()/gi;
  return findRegexMatches(file, regex, () => ({
    title: 'Potential repeated I/O inside loop',
    description: 'A loop appears to trigger database or network work repeatedly.',
    whyItMatters: 'Repeated I/O in loops can cause N+1 performance issues and poor scalability.',
    remediation: 'Batch requests, prefetch data, or refactor to use set-based operations.',
    impact: 'May significantly slow large workloads and increase infrastructure cost.',
    severity: 'High',
    category: 'performance',
    tags: ['n+1', 'loop', 'performance'],
    confidence: 0.78,
    sources: ['regex:repeated_io']
  }));
}

function findMissingErrorHandling({ file }: RuleContext): RuleMatch[] {
  const regex = /await\s+[A-Za-z0-9_$.]+\([^)]*\)/g;
  return findRegexMatches(file, regex, () => ({
    title: 'Awaited operation may lack explicit error handling',
    description: 'An awaited call was found; review whether failures are caught and surfaced properly.',
    whyItMatters: 'Unhandled async errors can crash requests or leave inconsistent state.',
    remediation: 'Wrap fragile async work in try/catch or central error handling with meaningful recovery.',
    impact: 'Can reduce runtime stability and observability.',
    severity: 'Medium',
    category: 'bug',
    tags: ['async', 'exceptions'],
    confidence: 0.55,
    sources: ['heuristic:await_without_context']
  })).slice(0, 3);
}

function findBlockingPatterns({ file }: RuleContext): RuleMatch[] {
  const regex = /(readFileSync|writeFileSync|execSync|spawnSync|sleep\()/g;
  return findRegexMatches(file, regex, () => ({
    title: 'Blocking operation detected',
    description: 'A synchronous or blocking operation appears in code.',
    whyItMatters: 'Blocking operations can stall event loops or reduce concurrency.',
    remediation: 'Prefer asynchronous I/O or move heavy work to background processing.',
    impact: 'Can hurt throughput and responsiveness under load.',
    severity: 'Medium',
    category: 'performance',
    tags: ['blocking', 'sync-io'],
    confidence: 0.81,
    sources: ['regex:blocking_calls']
  }));
}

function findRegexMatches(file: SourceFile, regex: RegExp, factory: (matchText: string) => Omit<RuleMatch, 'line'>): RuleMatch[] {
  const matches: RuleMatch[] = [];
  for (const match of file.content.matchAll(regex)) {
    const index = match.index ?? 0;
    matches.push({
      line: lineNumberAt(file.content, index),
      ...factory(match[0])
    });
  }
  return matches.slice(0, 20);
}

function dedupeIssues(issues: ReviewIssue[]): ReviewIssue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = `${issue.location.filePath}:${issue.location.startLine}:${issue.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
