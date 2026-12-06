export interface RecentProjectEntry {
  title: string;
  filePath: string;
  updatedAt: string;
}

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

export interface ElectronBridge {
  openProjectDialog: () => Promise<{ filePath: string; content: string } | null>;
  saveProjectDialog: (defaultName: string) => Promise<string | null>;
  saveProjectFile: (payload: { filePath: string; content: string; title?: string }) => Promise<{ ok: boolean; filePath: string }>;
  readProjectFile: (filePath: string) => Promise<{ filePath: string; content: string }>;
  getRecentProjects: () => Promise<RecentProjectEntry[]>;
  pickAssetFile: (kind: 'image' | 'audio' | 'any') => Promise<{ filePath: string; fileName: string; dataUrl: string } | null>;
  readAssetDataUrl: (filePath: string) => Promise<string | null>;
  exportSaveFile: (payload: {
    defaultName: string;
    content: string;
    filters?: Array<{ name: string; extensions: string[] }>;
  }) => Promise<{ ok: boolean; filePath: string } | null>;
  importPickTextFile: (
    filters?: Array<{ name: string; extensions: string[] }>
  ) => Promise<{ filePath: string; fileName: string; content: string } | null>;
  toggleFullscreen: () => Promise<boolean>;
  getAppMeta: () => Promise<{ name: string; version: string; config: StudioConfig }>;
  saveStudioConfig: (config: StudioConfig) => Promise<StudioConfig>;
  checkForUpdates: (repoOverride?: string) => Promise<UpdateCheckResult>;
  openExternalUrl: (url: string) => Promise<boolean>;
}

declare global {
  const __APP_VERSION__: string;
  interface Window {
    electronAPI?: ElectronBridge;
  }
}

export {};
