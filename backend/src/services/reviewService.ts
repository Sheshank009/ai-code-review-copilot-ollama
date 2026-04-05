import fs from 'fs-extra';
import { nanoid } from 'nanoid';
import { RepoRequest, ReviewReport, ReviewIssue } from '../types/review.js';
import { cloneRepository } from './githubService.js';
import { scanSourceFiles } from './fileScanner.js';
import { buildStructure } from './parserService.js';
import { runStaticAnalysis } from './staticAnalysisService.js';
import { enrichIssuesWithLlm } from './ollamaService.js';
import { buildCorrelationClusters } from './correlationService.js';
import { reviewStore } from './store.js';
import { buildSeverityDistribution, calculateRepoRiskScore } from '../utils/scoring.js';

export async function startReview(request: RepoRequest): Promise<ReviewReport> {
  const reviewId = nanoid(10);

  const initial: ReviewReport = {
    reviewId,
    status: 'queued',
    repoSummary: {
      repository: request.repoUrl,
      totalFilesAnalyzed: 0,
      totalLinesOfCode: 0,
      languagesDetected: [],
      startedAt: new Date().toISOString()
    },
    issueSummary: {
      severityDistribution: {
        Critical: 0,
        High: 0,
        Medium: 0,
        Low: 0,
        Informational: 0
      },
      totalIssues: 0,
      overallRepositoryRiskScore: 0,
      hotspots: []
    },
    findings: [],
    correlations: [],
    structure: []
  };

  await reviewStore.set(initial);

  void processReview(reviewId, request).catch((error) => {
    console.error('processReview crashed:', error);
  });

  return initial;
}

async function processReview(reviewId: string, request: RepoRequest): Promise<void> {
  await reviewStore.update(reviewId, { status: 'running' });

  let repoDir = '';

  try {
    const { repoDir: dir } = await cloneRepository(
      request.repoUrl,
      request.branch,
      request.accessToken || process.env.GITHUB_TOKEN
    );
    repoDir = dir;

    const files = await scanSourceFiles(
      repoDir,
      Number(process.env.MAX_FILE_SIZE_BYTES || 250000),
      Number(process.env.MAX_FILES || 250)
    );

    const structure = buildStructure(files);

    let findings: ReviewIssue[] = runStaticAnalysis(files, structure);
    findings = await enrichIssuesWithLlm(findings, files);
    findings.sort((a, b) => severityScore(b.severity) - severityScore(a.severity));

    const severityDistribution = buildSeverityDistribution(findings);
    const hotspots = buildHotspots(findings);

    const existing = await reviewStore.get(reviewId);
    const startedAt = existing?.repoSummary.startedAt || new Date().toISOString();

    await reviewStore.update(reviewId, {
      status: 'completed',
      repoSummary: {
        repository: request.repoUrl,
        totalFilesAnalyzed: files.length,
        totalLinesOfCode: files.reduce((sum, file) => sum + file.lineCount, 0),
        languagesDetected: [...new Set(files.map((file) => file.language))],
        startedAt,
        finishedAt: new Date().toISOString()
      },
      issueSummary: {
        severityDistribution,
        totalIssues: findings.length,
        overallRepositoryRiskScore: calculateRepoRiskScore(findings),
        hotspots
      },
      findings,
      correlations: buildCorrelationClusters(findings),
      structure
    });
  } catch (error) {
    await reviewStore.update(reviewId, {
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown review error'
    });
  } finally {
    if (repoDir) {
      await fs.remove(repoDir).catch(() => undefined);
    }
  }
}

function severityScore(value: ReviewIssue['severity']): number {
  return { Critical: 5, High: 4, Medium: 3, Low: 2, Informational: 1 }[value];
}

function buildHotspots(findings: ReviewIssue[]) {
  const map = new Map<string, { issueCount: number; score: number }>();

  for (const issue of findings) {
    const current = map.get(issue.location.filePath) || { issueCount: 0, score: 0 };
    current.issueCount += 1;
    current.score += severityScore(issue.severity) * 10;
    map.set(issue.location.filePath, current);
  }

  return [...map.entries()]
    .map(([filePath, value]) => ({ filePath, ...value }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}