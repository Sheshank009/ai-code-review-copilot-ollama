import { FormEvent, useState } from 'react';

interface Props {
  onSubmit: (payload: { repoUrl: string; branch?: string; accessToken?: string }) => Promise<void>;
  loading: boolean;
}

export function RepoForm({ onSubmit, loading }: Props) {
  const [repoUrl, setRepoUrl] = useState('https://github.com/vercel/swr');
  const [branch, setBranch] = useState('main');
  const [accessToken, setAccessToken] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit({ repoUrl, branch: branch || undefined, accessToken: accessToken || undefined });
  };

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <div className="panel-header">
        <div>
          <h2>Submit repository</h2>
          <p>Paste a public GitHub URL or add a token for private access.</p>
        </div>
      </div>
      <div className="form-grid">
        <label>
          Repository URL
          <input value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/owner/repo" />
        </label>
        <label>
          Branch
          <input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="main" />
        </label>
        <label>
          Optional access token
          <input value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="ghp_..." type="password" />
        </label>
      </div>
      <button className="primary-button" disabled={loading} type="submit">
        {loading ? 'Starting review...' : 'Analyze repository'}
      </button>
    </form>
  );
}
