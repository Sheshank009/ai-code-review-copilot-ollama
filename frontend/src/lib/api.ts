import { ReviewReport } from '../types/review';

export async function createReview(payload: { repoUrl: string; branch?: string; accessToken?: string }): Promise<ReviewReport> {
  const response = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error('Failed to start review');
  return response.json();
}

export async function fetchReview(id: string): Promise<ReviewReport> {
  const response = await fetch(`/api/reviews/${id}`);
  if (!response.ok) throw new Error('Failed to fetch review');
  return response.json();
}
