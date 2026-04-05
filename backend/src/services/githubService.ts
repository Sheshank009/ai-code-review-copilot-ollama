import path from "node:path";
import os from "node:os";
import fs from "fs-extra";
import { nanoid } from "nanoid";
import AdmZip from "adm-zip";

export async function cloneRepository(
  repoUrl: string,
  branch?: string,
  accessToken?: string
): Promise<{ repoDir: string; repositoryName: string }> {
  const { owner, repo, repositoryName } = parseGitHubRepoUrl(repoUrl);

  const tempRoot = path.join(os.tmpdir(), `review-${nanoid(8)}`);
  const zipPath = path.join(tempRoot, "repo.zip");
  const extractRoot = path.join(tempRoot, "extracted");

  await fs.ensureDir(tempRoot);
  await fs.ensureDir(extractRoot);

  const branchCandidates = branch ? [branch] : ["main", "master"];

  let lastError: unknown;

  for (const candidateBranch of branchCandidates) {
    try {
      const zipUrl = buildGitHubZipUrl(owner, repo, candidateBranch);

      const response = await fetch(zipUrl, {
        headers: buildGitHubHeaders(accessToken),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to download repository archive (${response.status} ${response.statusText}) for branch "${candidateBranch}"`
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      await fs.writeFile(zipPath, Buffer.from(arrayBuffer));

      const zip = new AdmZip(zipPath);
      zip.extractAllTo(extractRoot, true);

      const extractedEntries = await fs.readdir(extractRoot);
      if (extractedEntries.length === 0) {
        throw new Error("Repository archive extracted, but no files were found");
      }

      // GitHub archives usually extract into a single top-level folder like repo-main
      const repoDir = path.join(extractRoot, extractedEntries[0]);

      const exists = await fs.pathExists(repoDir);
      if (!exists) {
        throw new Error("Extracted repository directory not found");
      }

      return { repoDir, repositoryName };
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(
    `Unable to fetch repository archive for ${repoUrl}. ${
      lastError instanceof Error ? lastError.message : "Unknown error"
    }`
  );
}

function parseGitHubRepoUrl(repoUrl: string): {
  owner: string;
  repo: string;
  repositoryName: string;
} {
  const cleaned = repoUrl.trim().replace(/\.git$/, "");
  const match = cleaned.match(
    /^https:\/\/github\.com\/([^/]+)\/([^/]+)$/
  );

  if (!match) {
    throw new Error(
      "Only standard GitHub HTTPS repository URLs are supported"
    );
  }

  const owner = match[1];
  const repo = match[2];
  const repositoryName = repo;

  return { owner, repo, repositoryName };
}

function buildGitHubZipUrl(owner: string, repo: string, branch: string): string {
  return `https://github.com/${owner}/${repo}/archive/refs/heads/${encodeURIComponent(branch)}.zip`;
}

function buildGitHubHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": "ai-code-review-copilot",
    Accept: "application/vnd.github+json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return headers;
}