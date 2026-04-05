import { ReviewIssue, SourceFile } from '../types/review.js';
import { safeJsonParse, truncate } from '../utils/text.js';

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'https://dev-ollama.guidizy.com';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen3';

export async function enrichIssuesWithLlm(issues: ReviewIssue[], files: SourceFile[]): Promise<ReviewIssue[]> {
  const topIssues = [...issues]
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 12);

  const sourceMap = new Map(files.map((file) => [file.path, file]));

  for (const issue of topIssues) {
    const file = sourceMap.get(issue.location.filePath);
    if (!file) continue;

    try {
      const prompt = buildPrompt(issue, file);
      const response = await fetch(`${OLLAMA_BASE_URL.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          prompt,
          stream: false,
          format: 'json'
        })
      });

      if (!response.ok) continue;
      const data = await response.json() as { response?: string };
      const parsed = safeJsonParse<{ description?: string; whyItMatters?: string; remediation?: string; impact?: string }>(data.response || '{}', {});

      issue.description = parsed.description || issue.description;
      issue.whyItMatters = parsed.whyItMatters || issue.whyItMatters;
      issue.remediation = parsed.remediation || issue.remediation;
      issue.impact = parsed.impact || issue.impact;
      issue.sources = [...new Set([...issue.sources, 'ollama:qwen3'])];
    } catch {
      // fall back to static issue details
    }
  }

  return issues;
}

function buildPrompt(issue: ReviewIssue, file: SourceFile): string {
  return [
    'You are an expert secure code reviewer.',
    'Return strict JSON only with keys: description, whyItMatters, remediation, impact.',
    `Issue title: ${issue.title}`,
    `Category: ${issue.category}`,
    `Severity: ${issue.severity}`,
    `File path: ${issue.location.filePath}`,
    `Snippet:\n${truncate(issue.snippet || '', 1600)}`,
    `File excerpt:\n${truncate(file.content, 3000)}`
  ].join('\n\n');
}
