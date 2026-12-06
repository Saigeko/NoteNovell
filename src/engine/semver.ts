export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string;
}

export function parseSemver(raw: string): ParsedSemver | null {
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] || ''
  };
}

/**
 * Returns > 0 if `a` is newer than `b`, < 0 if `a` is older, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) {
    return a.localeCompare(b);
  }
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;

  // Release version is newer than prerelease (e.g. 1.0.0 > 1.0.0-beta.1)
  if (!pa.prerelease && pb.prerelease) return 1;
  if (pa.prerelease && !pb.prerelease) return -1;
  return pa.prerelease.localeCompare(pb.prerelease);
}

export function isUpdateNewer(latestTag: string, currentVersion: string): boolean {
  return compareSemver(latestTag, currentVersion) > 0;
}

export function normalizeGithubRepo(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i);
  const raw = urlMatch ? urlMatch[1] : trimmed;
  return raw.replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
}
