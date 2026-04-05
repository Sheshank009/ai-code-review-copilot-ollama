# AI-Powered Code Review Copilot

It ingests a GitHub repository, performs structural and heuristic static analysis, augments findings with Qwen3 through a self-hosted Ollama endpoint, scores severity, builds issue correlations, and presents results in a React UI.


## Stack
- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- LLM: Self-hosted Ollama via `https://dev-ollama.guidizy.com/`
- Model: `qwen3`

## Features implemented
- GitHub repository URL submission
- Repository clone/download and source-file discovery
- Multi-language file scanning
- Structural extraction for files, functions, classes, imports, interfaces/modules where possible
- Heuristic static checks for bugs, security, maintainability, and performance
- Qwen3 augmentation to improve issue explanations and remediation suggestions
- Severity scoring and repository risk score
- Correlation clustering for repeated/systemic issues
- Review status polling
- UI filters by severity, category, file, and component
- Inline code suggestions and impacted snippets

## Quick start

### 1) Install
```bash
npm install
npm run install:all
```

### 2) Configure backend env
Create `backend/.env`:
```env
PORT=4000
OLLAMA_BASE_URL=https://dev-ollama.guidizy.com
OLLAMA_MODEL=qwen3
GITHUB_TOKEN=
MAX_FILE_SIZE_BYTES=250000
MAX_FILES=250
ALLOWED_ORIGIN=http://localhost:5173
```

### 3) Run locally
```bash
npm run dev
```
Frontend: `http://localhost:5173`
Backend: `http://localhost:4000`

## Notes
- Public GitHub repositories work out of the box.
- For private repositories, set `GITHUB_TOKEN` or pass `accessToken` in the request body.
- Ollama calls are made server-side so your frontend never talks directly to the model endpoint.
- This version uses real static heuristics plus selective LLM enrichment. It is intentionally production-friendly and avoids sending an entire large repo to the model at once.

## API
### `POST /api/reviews`
Request body:
```json
{
  "repoUrl": "https://github.com/owner/repo",
  "branch": "main",
  "accessToken": "optional"
}
```

### `GET /api/reviews/:id`
Returns current review status and report.

### `GET /api/health`
Simple health endpoint.
