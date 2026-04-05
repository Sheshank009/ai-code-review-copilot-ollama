import { CorrelationCluster } from '../types/review';

export function CorrelationPanel({ clusters }: { clusters: CorrelationCluster[] }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Correlated issue clusters</h2>
          <p>Repeated anti-patterns and linked architectural risks.</p>
        </div>
      </div>
      <div className="cluster-list">
        {clusters.map((cluster) => (
          <article className="cluster-card" key={cluster.id}>
            <h3>{cluster.title}</h3>
            <p>{cluster.summary}</p>
            <p><strong>Affected components:</strong> {cluster.affectedComponents.join(', ') || '—'}</p>
            <p><strong>Patterns:</strong> {cluster.repeatedPatterns.join(', ') || '—'}</p>
            <p><strong>Linked issues:</strong> {cluster.issueIds.length}</p>
          </article>
        ))}
        {!clusters.length && <p>No repeated clusters were detected in this run.</p>}
      </div>
    </section>
  );
}
