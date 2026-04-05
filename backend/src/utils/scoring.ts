import { ReviewIssue, Severity } from '../types/review.js';
import { SEVERITY_WEIGHTS } from './constants.js';

export function severityRank(severity: Severity): number {
  return SEVERITY_WEIGHTS[severity];
}

export function calculateRepoRiskScore(issues: ReviewIssue[]): number {
  if (!issues.length) return 0;
  const weighted = issues.reduce((sum, issue) => sum + severityRank(issue.severity) * issue.confidence, 0);
  const normalized = weighted / issues.length;
  return Math.min(100, Math.round(normalized));
}

export function buildSeverityDistribution(issues: ReviewIssue[]): Record<Severity, number> {
  const base: Record<Severity, number> = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
    Informational: 0
  };
  for (const issue of issues) base[issue.severity] += 1;
  return base;
}
