import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  BarChart3,
  BookOpen,
  FileCode2,
  FolderOpen,
  GitBranch,
  Globe2,
  HelpCircle,
  Home,
  Package,
  Play,
  Redo2,
  Save,
  ScrollText,
  Search,
  Settings,
  Undo2,
  Users
} from 'lucide-react';
import { useProjectStore } from './store/useProjectStore';
import { createTranslator } from './i18n/translations';
import { lintProject } from './engine/linter';
import { WorkspaceTab } from './types/project';
import { APP_META } from './config/appMeta';
import { StudioConfig, UpdateCheckResult } from './types/electron';
import { isUpdateNewer, normalizeGithubRepo } from './engine/semver';
import { StoryGraphView } from './components/StoryGraphView';
import { ScriptEditorView } from './components/ScriptEditorView';
import { PlaytestView } from './components/PlaytestView';
import { LinterView } from './components/LinterView';
import { CharactersView } from './components/CharactersView';
import { LoreTimelineView } from './components/LoreTimelineView';
import { AssetsView } from './components/AssetsView';
import { AnalyticsView } from './components/AnalyticsView';
import { LocalizationView } from './components/LocalizationView';
import { ExportImportView } from './components/ExportImportView';
import { GlobalSearchModal, ProjectSettingsModal, WelcomeModal } from './components/Modals';
import { AboutUpdateModal, UpdateBanner } from './components/UpdateModal';
import { BrandIcon } from './components/BrandIcon';
import { FullGuideModal, InteractiveTourOverlay } from './components/GuideSystem';

export const App: React.FC = () => {
  const {
    uiLang,
    setUiLang,
    activeTab,
    setActiveTab,
    zenMode,
    setZenMode,
    setShowWelcome,
    setSearchOpen,
    setSettingsOpen,
    setAboutOpen,
    setGuideOpen,
    project,
    currentFilePath,
    isDirty,
    markSaved,
    loadProject,
    undo,
    redo,
    historyPast,
    historyFuture
  } = useProjectStore();

  const t = createTranslator(uiLang);

  const [appVersion, setAppVersion] = useState<string>(APP_META.version);
  const [studioConfig, setStudioConfig] = useState<StudioConfig>({
    authorName: APP_META.defaultAuthor,
    githubRepo: APP_META.defaultGithubRepo,
    autoCheckUpdates: true
  });
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const checkForUpdates = async (repoOverride?: string, ver = appVersion, cfg = studioConfig) => {
    setCheckingUpdates(true);
    try {
      let res: UpdateCheckResult;
      if (window.electronAPI) {
        res = await window.electronAPI.checkForUpdates(repoOverride);
      } else {
        const repo = normalizeGithubRepo(repoOverride ?? cfg.githubRepo);
        if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
          res = { status: 'not-configured', currentVersion: ver, repo };
        } else {
          const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
            headers: { Accept: 'application/vnd.github+json' }
          });
          if (r.status === 404) {
            res = { status: 'no-releases', currentVersion: ver, repo };
          } else if (!r.ok) {
            res = { status: 'error', currentVersion: ver, repo, errorMessage: `HTTP ${r.status}` };
          } else {
            const data = await r.json();
            const latest = data.tag_name || data.name || '';
            res = {
              status: latest && isUpdateNewer(latest, ver) ? 'update-available' : 'up-to-date',
              currentVersion: ver,
              latestVersion: latest,
              releaseName: data.name || latest,
              releaseNotes: data.body || '',
              releaseUrl: data.html_url,
              publishedAt: data.published_at,
              repo
            };
          }
        }
      }
      setUpdateInfo(res);
      if (res.status === 'update-available' && res.latestVersion && res.latestVersion === cfg.skippedVersion) {
        setBannerDismissed(true);
      } else if (res.status === 'update-available') {
        setBannerDismissed(false);
      }
    } catch (err) {
      setUpdateInfo({
        status: 'error',
        currentVersion: ver,
        errorMessage: err instanceof Error ? err.message : 'Network error'
      });
    } finally {
      setCheckingUpdates(false);
    }
  };

  useEffect(() => {
    let active = true;
    const initMeta = async () => {
      if (window.electronAPI) {
        try {
          const meta = await window.electronAPI.getAppMeta();
          if (!active) return;
          setAppVersion(meta.version);
          setStudioConfig(meta.config);
          if (meta.config.autoCheckUpdates) {
            await checkForUpdates(meta.config.githubRepo, meta.version, meta.config);
          }
        } catch {
          // ignore
        }
      }
    };
    initMeta();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveStudioConfig = async (next: StudioConfig) => {
    setStudioConfig(next);
    if (window.electronAPI) {
      const saved = await window.electronAPI.saveStudioConfig(next);
      setStudioConfig(saved);
    }
  };

  const handleSkipVersion = async (ver: string) => {
    setBannerDismissed(true);
    await handleSaveStudioConfig({ ...studioConfig, skippedVersion: ver });
  };

  const handleOpenExternal = (url: string) => {
    if (window.electronAPI) {
      window.electronAPI.openExternalUrl(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const issues = useMemo(() => lintProject(project, uiLang), [project, uiLang]);
  const errorAndWarnCount = useMemo(
    () => issues.filter((i) => i.severity === 'error' || i.severity === 'warning').length,
    [issues]
  );

  const handleSave = async (forceDialog = false) => {
    const content = JSON.stringify(project, null, 2);
    if (!window.electronAPI) {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.settings.title.replace(/\s+/g, '_')}.notenovell`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    let targetPath = forceDialog ? null : currentFilePath;
    if (!targetPath) {
      targetPath = await window.electronAPI.saveProjectDialog(
        `${project.settings.title.replace(/[^\wа-яА-ЯёЁ-]+/g, '_')}.notenovell`
      );
    }
    if (!targetPath) return;

    await window.electronAPI.saveProjectFile({
      filePath: targetPath,
      content,
      title: project.settings.title
    });
    markSaved(targetPath);
  };

  const handleOpen = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.openProjectDialog();
    if (!res) return;
    try {
      const parsed = JSON.parse(res.content);
      loadProject(parsed, res.filePath);
    } catch {
      alert(uiLang === 'ru' ? 'Ошибка чтения файла проекта' : 'Failed to parse project file');
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave(e.shiftKey);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'TEXTAREA' && tag !== 'INPUT') {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'TEXTAREA' && tag !== 'INPUT') {
          e.preventDefault();
          redo();
        }
      } else if (e.key === 'F11') {
        e.preventDefault();
        setZenMode(!zenMode);
        window.electronAPI?.toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zenMode, project, currentFilePath]);

  const navItems: Array<{ id: WorkspaceTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'graph', label: t('tabGraph'), icon: <GitBranch size={15} /> },
    { id: 'script', label: t('tabScript'), icon: <ScrollText size={15} /> },
    { id: 'playtest', label: t('tabPlaytest'), icon: <Play size={15} /> },
    {
      id: 'linter',
      label: t('tabLinter'),
      icon: <AlertTriangle size={15} color={errorAndWarnCount > 0 ? '#f59e0b' : '#10b981'} />,
      badge: errorAndWarnCount
    },
    { id: 'characters', label: t('tabCharacters'), icon: <Users size={15} /> },
    { id: 'lore', label: t('tabLore'), icon: <BookOpen size={15} /> },
    { id: 'assets', label: t('tabAssets'), icon: <Package size={15} /> },
    { id: 'analytics', label: t('tabAnalytics'), icon: <BarChart3 size={15} /> },
    { id: 'localization', label: t('tabLocalization'), icon: <Globe2 size={15} /> },
    { id: 'export', label: t('tabExport'), icon: <FileCode2 size={15} /> }
  ];

  return (
    <div className="studio-shell">
      {/* Top Studio Bar */}
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowWelcome(true)}
            title="Home / Templates"
          >
            <Home size={14} color="#818cf8" />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <BrandIcon size={20} />
            <strong style={{ fontSize: 13.5 }}>{project.settings.title}</strong>
            <span className={`badge ${isDirty ? 'badge-warn' : 'badge-ok'}`} style={{ fontSize: 10 }}>
              {isDirty ? t('unsaved') : t('saved')}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          style={{ width: 290, justifyContent: 'flex-start', color: 'var(--text-muted)' }}
          onClick={() => setSearchOpen(true)}
        >
          <Search size={13} /> {t('searchPlaceholder')}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="btn btn-sm" disabled={historyPast.length === 0} onClick={undo} title={t('undo')}>
            <Undo2 size={13} />
          </button>
          <button type="button" className="btn btn-sm" disabled={historyFuture.length === 0} onClick={redo} title={t('redo')}>
            <Redo2 size={13} />
          </button>
          <button type="button" className="btn btn-sm" onClick={handleOpen}>
            <FolderOpen size={13} /> {t('openProject')}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSave(false)}>
            <Save size={13} /> {t('saveProject')}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setSettingsOpen(true)} title={t('projectSettings')}>
            <Settings size={13} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setGuideOpen(true)}
            title={uiLang === 'ru' ? 'Полный гайд и обучение' : 'Complete Guide & Tour'}
          >
            <HelpCircle size={13} color="#38bdf8" />
            <span>{uiLang === 'ru' ? 'Гайд' : 'Guide'}</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${updateInfo?.status === 'update-available' ? 'btn-primary' : ''}`}
            onClick={() => setAboutOpen(true)}
            title={uiLang === 'ru' ? 'Версия, авторство и обновления' : 'Version, Author & Updates'}
          >
            {updateInfo?.status === 'update-available' && <ArrowUpCircle size={13} />}
            <span>v{appVersion}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setUiLang(uiLang === 'ru' ? 'en' : 'ru')}
            style={{ fontWeight: 700 }}
          >
            {uiLang.toUpperCase()}
          </button>
        </div>
      </header>

      <UpdateBanner
        updateInfo={updateInfo}
        dismissed={bannerDismissed}
        onOpenModal={() => setAboutOpen(true)}
        onDismiss={() => setBannerDismissed(true)}
        onSkipVersion={handleSkipVersion}
      />

      {/* Main Studio Body */}
      <div className="studio-body">
        {!zenMode && (
          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="badge badge-warn" style={{ fontSize: 10, padding: '1px 6px' }}>
                    {item.badge}
                  </span>
                )}
              </button>
            ))}

            <div
              onClick={() => setAboutOpen(true)}
              style={{
                marginTop: 'auto',
                padding: '10px 8px',
                fontSize: 11,
                color: 'var(--text-muted)',
                borderTop: '1px solid var(--border-subtle)',
                cursor: 'pointer'
              }}
              title={uiLang === 'ru' ? 'Нажмите для проверки обновлений' : 'Click to check updates'}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                {APP_META.name} v{appVersion}
              </div>
              <div>
                {uiLang === 'ru' ? 'Автор:' : 'by'} {studioConfig.authorName}
              </div>
              <div>{project.nodes.length} nodes • {project.variables.length} vars</div>
            </div>
          </nav>
        )}

        <main className="main-workspace">
          {activeTab === 'graph' && <StoryGraphView />}
          {activeTab === 'script' && <ScriptEditorView />}
          {activeTab === 'playtest' && <PlaytestView />}
          {activeTab === 'linter' && <LinterView />}
          {activeTab === 'characters' && <CharactersView />}
          {activeTab === 'lore' && <LoreTimelineView />}
          {activeTab === 'assets' && <AssetsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'localization' && <LocalizationView />}
          {activeTab === 'export' && <ExportImportView />}
        </main>
      </div>

      <WelcomeModal
        authorName={studioConfig.authorName}
        appVersion={appVersion}
        onOpenAbout={() => setAboutOpen(true)}
      />
      <GlobalSearchModal />
      <ProjectSettingsModal />
      <AboutUpdateModal
        config={studioConfig}
        appVersion={appVersion}
        updateInfo={updateInfo}
        checking={checkingUpdates}
        onSaveConfig={handleSaveStudioConfig}
        onCheckUpdates={(repo) => checkForUpdates(repo)}
        onOpenExternal={handleOpenExternal}
        onSkipVersion={handleSkipVersion}
      />
      <FullGuideModal />
      <InteractiveTourOverlay />
    </div>
  );
};
