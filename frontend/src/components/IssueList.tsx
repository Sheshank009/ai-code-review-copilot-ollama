import { ReviewIssue } from '../types/review';

export function IssueList({ issues }: { issues: ReviewIssue[] }) {
  return (
    <div className="issue-list">
      {issues.map((issue) => (
        <article className="panel issue-card" key={issue.id}>
          <div className="issue-top-row">
            <div>
              <div className="badge-row">
                <span className={`severity severity-${issue.severity.toLowerCase()}`}>{issue.severity}</span>
                <span className="category-chip">{issue.category}</span>
              </div>
              <h3>{issue.title}</h3>
              <p className="muted">
                {issue.location.filePath}:{issue.location.startLine}
                {issue.location.functionName ? ` • ${issue.location.functionName}()` : ''}
                {issue.location.className ? ` • ${issue.location.className}` : ''}
              </p>
            </div>
            <div className="confidence-box">Confidence {Math.round(issue.confidence * 100)}%</div>
          </div>
          <p>{issue.description}</p>
          <div className="detail-grid">
            <section>
              <h4>Why it matters</h4>
              <p>{issue.whyItMatters}</p>
            </section>
            <section>
              <h4>Recommended fix</h4>
              <p>{issue.remediation}</p>
            </section>
            <section>
              <h4>Impact</h4>
              <p>{issue.impact}</p>
            </section>
            <section>
              <h4>Tags</h4>
              <div className="tag-row">{issue.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}</div>
            </section>
          </div>
          {issue.snippet && (
            <div>
              <h4>Inline suggestion context</h4>
              <pre>{issue.snippet}</pre>
            </div>
          )}
        </article>
      ))}
      {!issues.length && <div className="panel"><p>No issues matched the current filters.</p></div>}
    </div>
  );
}
