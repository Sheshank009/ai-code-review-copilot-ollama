export function getSnippet(content: string, startLine: number, endLine: number): string {
  const lines = content.split('\n');
  return lines.slice(Math.max(0, startLine - 2), Math.min(lines.length, endLine + 1)).join('\n');
}

export function countLines(content: string): number {
  return content.split('\n').length;
}

export function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function truncate(value: string, max = 8000): string {
  return value.length <= max ? value : `${value.slice(0, max)}\n...[truncated]`;
}

export function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}
