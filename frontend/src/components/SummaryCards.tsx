import { ReviewReport } from '../types/review';

export function SummaryCards({ report }: { report: ReviewReport }) {
  return (
    <div className="summary-grid">
      <article className="card">
        <h3>Repository risk</h3>
        <strong>{report.issueSummary.overallRepositoryRiskScore}/100</strong>
        <p>{report.repoSummary.totalFilesAnalyzed} files analyzed</p>
      </article>
      <article className="card">
        <h3>Total issues</h3>
        <strong>{report.issueSummary.totalIssues}</strong>
        <p>{report.repoSummary.totalLinesOfCode.toLocaleString()} lines scanned</p>
      </article>
      <article className="card">
        <h3>Languages</h3>
        <strong>{report.repoSummary.languagesDetected.join(', ') || '—'}</strong>
        <p>{report.repoSummary.repository}</p>
      </article>
      <article className="card">
        <h3>Severity distribution</h3>
        <ul className="distribution-list">
          {Object.entries(report.issueSummary.severityDistribution).map(([severity, count]) => (
            <li key={severity}><span>{severity}</span><strong>{count}</strong></li>
          ))}
        </ul>
      </article>
    </div>
  );
}
