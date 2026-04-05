export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';
export type IssueCategory = 'bug' | 'security' | 'performance' | 'code_smell';

export interface ReviewIssue {
  id: string;
  severity: Severity;
  category: IssueCategory;
  title: string;
  description: string;
  whyItMatters: string;
  remediation: string;
  impact: string;
  tags: string[];
  component?: string;
  snippet?: string;
  confidence: number;
  location: {
    filePath: string;
    startLine: number;
    endLine: number;
    functionName?: string;
    className?: string;
    codeBlock?: string;
  };
}

export interface CorrelationCluster {
  id: string;
  title: string;
  summary: string;
  issueIds: string[];
  affectedComponents: string[];
  repeatedPatterns: string[];
}

export interface ReviewReport {
  reviewId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  repoSummary: {
    repository: string;
    totalFilesAnalyzed: number;
    totalLinesOfCode: number;
    languagesDetected: string[];
    startedAt: string;
    finishedAt?: string;
  };
  issueSummary: {
    severityDistribution: Record<Severity, number>;
    totalIssues: number;
    overallRepositoryRiskScore: number;
    hotspots: Array<{ filePath: string; score: number; issueCount: number }>;
  };
  findings: ReviewIssue[];
  correlations: CorrelationCluster[];
  error?: string;
}
