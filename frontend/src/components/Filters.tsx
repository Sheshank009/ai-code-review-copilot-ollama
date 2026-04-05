import { IssueCategory, Severity } from '../types/review';

interface Props {
  severities: Severity[];
  categories: IssueCategory[];
  files: string[];
  filters: {
    severity: string;
    category: string;
    file: string;
    search: string;
  };
  onChange: (next: Props['filters']) => void;
}

export function Filters({ severities, categories, files, filters, onChange }: Props) {
  return (
    <section className="panel filters-row">
      <label>
        Severity
        <select value={filters.severity} onChange={(e) => onChange({ ...filters, severity: e.target.value })}>
          <option value="">All</option>
          {severities.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label>
        Category
        <select value={filters.category} onChange={(e) => onChange({ ...filters, category: e.target.value })}>
          <option value="">All</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label>
        File
        <select value={filters.file} onChange={(e) => onChange({ ...filters, file: e.target.value })}>
          <option value="">All</option>
          {files.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <label>
        Search
        <input value={filters.search} onChange={(e) => onChange({ ...filters, search: e.target.value })} placeholder="title, tag, path" />
      </label>
    </section>
  );
}
