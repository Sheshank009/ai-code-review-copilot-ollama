import { CorrelationCluster, ReviewIssue } from '../types/review.js';
import { nanoid } from 'nanoid';

export function buildCorrelationClusters(issues: ReviewIssue[]): CorrelationCluster[] {
  const groups = new Map<string, ReviewIssue[]>();

  for (const issue of issues) {
    const key = `${issue.category}:${issue.title}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(issue);
  }

  const clusters: CorrelationCluster[] = [];
  for (const [key, group] of groups) {
    if (group.length < 2) continue;
    const [category, title] = key.split(':');
    clusters.push({
      id: nanoid(8),
      title: `Repeated ${category} pattern: ${title}`,
      summary: `This issue pattern appears ${group.length} times across the repository and may indicate a systemic problem.`,
      issueIds: group.map((item) => item.id),
      affectedComponents: [...new Set(group.map((item) => item.component).filter(Boolean) as string[])],
      repeatedPatterns: [...new Set(group.flatMap((item) => item.tags))]
    });
  }

  return clusters;
}
