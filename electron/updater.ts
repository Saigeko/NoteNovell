import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

export interface StudioConfig {
  authorName: string;
  githubRepo: string;
  autoCheckUpdates: boolean;
  skippedVersion?: string;
}

export interface UpdateCheckResult {
  status: 'update-available' | 'up-to-date' | 'not-configured' | 'no-releases' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseName?: string;
  releaseNotes?: string;
  releaseUrl?: string;
  downloadAssetUrl?: string;
  publishedAt?: string;
  repo?: string;
  errorMessage?: string;
}

function parseSemver(raw: string): { major: number; minor: number; patch: number; pre: string } | null {
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4] || ''
  };
}

function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return a.localeCompare(b);
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && !pb.pre) return -1;
  return pa.pre.localeCompare(pb.pre);
}

export function normalizeRepo(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i);
  const raw = urlMatch ? urlMatch[1] : trimmed;
  return raw.replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
}

export async function readStudioConfig(userDataDir: string, defaults: StudioConfig): Promise<StudioConfig> {
  const configPath = path.join(userDataDir, 'studio-config.json');
  try {
    if (!existsSync(configPath)) return defaults;
    const raw = await fs.readFile(configPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      authorName: defaults.authorName,
      githubRepo: defaults.githubRepo,
      autoCheckUpdates: typeof parsed.autoCheckUpdates === 'boolean' ? parsed.autoCheckUpdates : defaults.autoCheckUpdates,
      skippedVersion: typeof parsed.skippedVersion === 'string' ? parsed.skippedVersion : undefined
    };
  } catch {
    return defaults;
  }
}

export async function writeStudioConfig(userDataDir: string, config: StudioConfig): Promise<StudioConfig> {
  const configPath = path.join(userDataDir, 'studio-config.json');
  const sanitized: StudioConfig = {
    authorName: 'Terminal11',
    githubRepo: 'Saigeko/NoteNovell',
    autoCheckUpdates: Boolean(config.autoCheckUpdates),
    skippedVersion: config.skippedVersion
  };
  await fs.writeFile(configPath, JSON.stringify(sanitized, null, 2), 'utf-8');
  return sanitized;
}

export async function checkGithubLatestRelease(
  repoInput: string,
  currentVersion: string
): Promise<UpdateCheckResult> {
  const repo = normalizeRepo(repoInput);
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    return { status: 'not-configured', currentVersion, repo };
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        'User-Agent': `NoteNovell-Studio/${currentVersion}`,
        Accept: 'application/vnd.github+json'
      },
      signal: AbortSignal.timeout(8000)
    });

    if (res.status === 404) {
      return { status: 'no-releases', currentVersion, repo };
    }
    if (!res.ok) {
      return {
        status: 'error',
        currentVersion,
        repo,
        errorMessage: `GitHub API HTTP ${res.status}`
      };
    }

    const data = (await res.json()) as {
      tag_name?: string;
      name?: string;
      body?: string;
      html_url?: string;
      published_at?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    const latestVersion = data.tag_name || data.name || '';
    if (!latestVersion) {
      return { status: 'no-releases', currentVersion, repo };
    }

    const assets = Array.isArray(data.assets) ? data.assets : [];
    const preferredAsset =
      assets.find((a) => /\.(exe|msi|zip|AppImage|dmg)$/i.test(a.name || '')) || assets[0];

    const isNewer = compareSemver(latestVersion, currentVersion) > 0;
    return {
      status: isNewer ? 'update-available' : 'up-to-date',
      currentVersion,
      latestVersion,
      releaseName: data.name || latestVersion,
      releaseNotes: data.body || '',
      releaseUrl: data.html_url || `https://github.com/${repo}/releases`,
      downloadAssetUrl: preferredAsset?.browser_download_url,
      publishedAt: data.published_at,
      repo
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion,
      repo,
      errorMessage: err instanceof Error ? err.message : 'Network error'
    };
  }
}
