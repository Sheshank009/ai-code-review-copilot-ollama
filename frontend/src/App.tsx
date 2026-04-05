import { useEffect, useMemo, useState } from 'react';
import { createReview, fetchReview } from './lib/api';
import { RepoForm } from './components/RepoForm';
import { SummaryCards } from './components/SummaryCards';
import { Filters } from './components/Filters';
import { IssueList } from './components/IssueList';
import { CorrelationPanel } from './components/CorrelationPanel';
import { ReviewReport } from './types/review';
import './styles.css';

export default function App() {
  const [report, setReport] = useState<ReviewReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ severity: '', category: '', file: '', search: '' });

  useEffect(() => {
    if (!report || !['queued', 'running'].includes(report.status)) return;
    const timer = window.setInterval(async () => {
      const next = await fetchReview(report.reviewId);
      setReport(next);
      if (['completed', 'failed'].includes(next.status)) window.clearInterval(timer);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [report]);

const filteredIssues = useMemo(() => {
  const findings = report?.findings ?? [];

  return findings.filter((issue) => {
    const haystack = `${issue.title} ${issue.location.filePath} ${issue.tags.join(' ')}`.toLowerCase();
    return (!filters.severity || issue.severity === filters.severity)
      && (!filters.category || issue.category === filters.category)
      && (!filters.file || issue.location.filePath === filters.file)
      && (!filters.search || haystack.includes(filters.search.toLowerCase()));
  });
}, [report, filters]);

  async function handleSubmit(payload: { repoUrl: string; branch?: string; accessToken?: string }) {
    setLoading(true);
    try {
      const created = await createReview(payload);
      setReport(created);
      setFilters({ severity: '', category: '', file: '', search: '' });
    } finally {
      setLoading(false);
    }
  }
const uniqueSeverities = [...new Set((report?.findings ?? []).map((item) => item.severity))];
const uniqueCategories = [...new Set((report?.findings ?? []).map((item) => item.category))];
const uniqueFiles = [...new Set((report?.findings ?? []).map((item) => item.location.filePath))];

  return (
    <div className="page-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">AI-Powered Code Review Copilot</p>
          <h1>Repository-wide code review with static checks + Qwen3</h1>
          <p className="hero-copy">Built to match the uploaded PDF spec: repository ingestion, code mapping, bug/security/performance analysis, severity scoring, correlated findings, and inline suggestions.</p>
        </div>
      </header>

      <RepoForm onSubmit={handleSubmit} loading={loading} />

      {report && (
        <section className="panel status-panel">
          <strong>Status:</strong> <span className={`status status-${report.status}`}>{report.status}</span>
          {report.error && <p className="error-text">{report.error}</p>}
        </section>
      )}

      {report?.status === 'completed' && (
        <>
          <SummaryCards report={report} />
          <Filters
            severities={uniqueSeverities}
            categories={uniqueCategories}
            files={uniqueFiles}
            filters={filters}
            onChange={setFilters}
          />
          <IssueList issues={filteredIssues} />
          <CorrelationPanel clusters={report.correlations} />
        </>
      )}
    </div>
  );
}
