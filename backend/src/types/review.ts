export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';
export type IssueCategory = 'bug' | 'security' | 'performance' | 'code_smell';

export interface RepoRequest {
  repoUrl: string;
  branch?: string;
  accessToken?: string;
}

export interface RepoSummary {
  repository: string;
  defaultBranch?: string;
  totalFilesAnalyzed: number;
  totalLinesOfCode: number;
  languagesDetected: string[];
  startedAt: string;
  finishedAt?: string;
}

export interface CodeLocation {
  filePath: string;
  startLine: number;
  endLine: number;
  functionName?: string;
  className?: string;
  codeBlock?: string;
}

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
  location: CodeLocation;
  component?: string;
  snippet?: string;
  confidence: number;
  sources: string[];
}

export interface CorrelationCluster {
  id: string;
  title: string;
  summary: string;
  issueIds: string[];
  affectedComponents: string[];
  repeatedPatterns: string[];
}

export interface ReviewMetrics {
  severityDistribution: Record<Severity, number>;
  totalIssues: number;
  overallRepositoryRiskScore: number;
  hotspots: Array<{ filePath: string; score: number; issueCount: number }>;
}

export interface StructuralElement {
  filePath: string;
  language: string;
  imports: string[];
  functions: Array<{ name: string; line: number }>;
  classes: Array<{ name: string; line: number }>;
  interfaces: Array<{ name: string; line: number }>;
  modules: string[];
}

export interface ReviewReport {
  reviewId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  repoSummary: RepoSummary;
  issueSummary: ReviewMetrics;
  findings: ReviewIssue[];
  correlations: CorrelationCluster[];
  structure: StructuralElement[];
  error?: string;
}

export interface SourceFile {
  path: string;
  absolutePath: string;
  language: string;
  content: string;
  lineCount: number;
}
