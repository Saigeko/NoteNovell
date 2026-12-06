import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openProjectDialog: () => ipcRenderer.invoke('project:open-dialog'),
  saveProjectDialog: (defaultName: string) => ipcRenderer.invoke('project:save-dialog', defaultName),
  saveProjectFile: (payload: { filePath: string; content: string; title?: string }) =>
    ipcRenderer.invoke('project:save-file', payload),
  readProjectFile: (filePath: string) => ipcRenderer.invoke('project:read-file', filePath),
  getRecentProjects: () => ipcRenderer.invoke('project:get-recent'),
  pickAssetFile: (kind: 'image' | 'audio' | 'any') => ipcRenderer.invoke('asset:pick-file', kind),
  readAssetDataUrl: (filePath: string) => ipcRenderer.invoke('asset:read-data-url', filePath),
  exportSaveFile: (payload: {
    defaultName: string;
    content: string;
    filters?: Array<{ name: string; extensions: string[] }>;
  }) => ipcRenderer.invoke('export:save-file', payload),
  importPickTextFile: (filters?: Array<{ name: string; extensions: string[] }>) =>
    ipcRenderer.invoke('import:pick-text-file', filters),
  toggleFullscreen: () => ipcRenderer.invoke('app:toggle-fullscreen'),
  getAppMeta: () => ipcRenderer.invoke('app:get-meta'),
  saveStudioConfig: (config: {
    authorName: string;
    githubRepo: string;
    autoCheckUpdates: boolean;
    skippedVersion?: string;
  }) => ipcRenderer.invoke('updater:save-config', config),
  checkForUpdates: (repoOverride?: string) => ipcRenderer.invoke('updater:check', repoOverride),
  openExternalUrl: (url: string) => ipcRenderer.invoke('updater:open-external', url)
});
