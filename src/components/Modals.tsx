import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FilePlus2, FolderOpen, Search, Sparkles, X } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { RecentProjectEntry } from '../types/electron';
import { ProjectSettings } from '../types/project';
import { APP_META } from '../config/appMeta';
import { BrandIcon } from './BrandIcon';

interface WelcomeModalProps {
  authorName: string;
  appVersion: string;
  onOpenAbout: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ authorName, appVersion, onOpenAbout }) => {
  const {
    uiLang,
    setUiLang,
    showWelcome,
    setShowWelcome,
    createNewProject,
    openDemoProject,
    loadProject,
    setGuideOpen,
    startTour
  } = useProjectStore();

  const t = createTranslator(uiLang);
  const [recent, setRecent] = useState<RecentProjectEntry[]>([]);

  useEffect(() => {
    if (!showWelcome || !window.electronAPI) return;
    window.electronAPI.getRecentProjects().then(setRecent).catch(() => {});
  }, [showWelcome]);

  if (!showWelcome) return null;

  const handleOpenDialog = async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.openProjectDialog();
    if (!res) return;
    try {
      const parsed = JSON.parse(res.content);
      loadProject(parsed, res.filePath);
    } catch {
      alert(uiLang === 'ru' ? 'Не удалось прочитать файл проекта.' : 'Invalid project file.');
    }
  };

  const handleOpenRecent = async (filePath: string) => {
    if (!window.electronAPI) return;
    try {
      const res = await window.electronAPI.readProjectFile(filePath);
      const parsed = JSON.parse(res.content);
      loadProject(parsed, res.filePath);
    } catch {
      alert(uiLang === 'ru' ? 'Файл не найден или повреждён.' : 'File not found or corrupted.');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-panel" style={{ width: 'min(860px, 95vw)', padding: 26, gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <BrandIcon size={28} />
              <h1 style={{ margin: 0, fontSize: 22 }}>{t('welcomeTitle')}</h1>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5, maxWidth: 640 }}>
              {t('welcomeSubtitle')}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${uiLang === 'ru' ? 'btn-primary' : ''}`}
              onClick={() => setUiLang('ru')}
            >
              RU
            </button>
            <button
              type="button"
              className={`btn btn-sm ${uiLang === 'en' ? 'btn-primary' : ''}`}
              onClick={() => setUiLang('en')}
            >
              EN
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setShowWelcome(false)}>
              <X size={14} />
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '12px 14px', justifyContent: 'flex-start', fontSize: 13.5 }}
              onClick={openDemoProject}
            >
              <Sparkles size={16} /> {t('openDemo')}
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '10px 14px', justifyContent: 'flex-start' }}
              onClick={() => createNewProject('vn')}
            >
              <FilePlus2 size={15} color="#38bdf8" /> {t('createVNTemplate')}
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '10px 14px', justifyContent: 'flex-start' }}
              onClick={() => createNewProject('mystery')}
            >
              <FilePlus2 size={15} color="#f472b6" /> {t('createMysteryTemplate')}
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '10px 14px', justifyContent: 'flex-start' }}
              onClick={() => createNewProject('empty')}
            >
              <FilePlus2 size={15} /> {t('createEmpty')}
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '10px 14px', justifyContent: 'flex-start' }}
              onClick={handleOpenDialog}
            >
              <FolderOpen size={15} color="#10b981" /> {t('openProject')} (.notenovell)
            </button>
          </div>

          <div className="card" style={{ padding: 14, background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ fontSize: 13 }}>{t('recentProjects')}</strong>
            {recent.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('noRecent')}</div>
            ) : (
              recent.map((r) => (
                <button
                  key={r.filePath}
                  type="button"
                  className="btn btn-sm"
                  style={{ justifyContent: 'space-between', textAlign: 'left' }}
                  onClick={() => handleOpenRecent(r.filePath)}
                >
                  <span style={{ fontWeight: 600 }}>{r.title}</span>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    {r.filePath.split(/[/\\]/).pop()}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 12,
            color: 'var(--text-muted)'
          }}
        >
          <span>
            {APP_META.name} <strong>v{appVersion}</strong> • {uiLang === 'ru' ? 'Автор:' : 'Author:'}{' '}
            <strong style={{ color: 'var(--text-secondary)' }}>{authorName}</strong>
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-sm" onClick={startTour}>
              {uiLang === 'ru' ? 'Пройти обучение' : 'Interactive Tour'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setShowWelcome(false);
                setGuideOpen(true);
              }}
            >
              {uiLang === 'ru' ? 'Гайд' : 'Guide'}
            </button>
            <button type="button" className="btn btn-sm" onClick={onOpenAbout}>
              {uiLang === 'ru' ? 'О программе и обновлениях' : 'About & Updates'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const GlobalSearchModal: React.FC = () => {
  const { project, uiLang, searchOpen, setSearchOpen, setSelectedNodeId, setSelectedBlockId, setActiveTab } =
    useProjectStore();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{ kind: string; title: string; subtitle: string; onSelect: () => void }> = [];

    for (const node of project.nodes) {
      if (node.title.toLowerCase().includes(q) || node.summary.toLowerCase().includes(q)) {
        items.push({
          kind: 'Scene',
          title: node.title,
          subtitle: node.summary || node.routeTag,
          onSelect: () => {
            setSelectedNodeId(node.id);
            setActiveTab('script');
            setSearchOpen(false);
          }
        });
      }
      for (const blk of node.blocks) {
        if (blk.text.toLowerCase().includes(q)) {
          items.push({
            kind: 'Line',
            title: `${node.title}`,
            subtitle: blk.text.slice(0, 95),
            onSelect: () => {
              setSelectedNodeId(node.id);
              setSelectedBlockId(blk.id);
              setActiveTab('script');
              setSearchOpen(false);
            }
          });
        }
      }
    }

    for (const l of project.lore) {
      if (l.title.toLowerCase().includes(q) || l.playerKnowledge.toLowerCase().includes(q)) {
        items.push({
          kind: 'Lore',
          title: l.title,
          subtitle: l.summary || l.playerKnowledge,
          onSelect: () => {
            setActiveTab('lore');
            setSearchOpen(false);
          }
        });
      }
    }

    return items.slice(0, 30);
  }, [query, project, setSelectedNodeId, setSelectedBlockId, setActiveTab, setSearchOpen]);

  if (!searchOpen) return null;

  return (
    <div className="modal-backdrop" onClick={() => setSearchOpen(false)}>
      <div
        className="modal-panel"
        style={{ width: 'min(620px, 92vw)', padding: 14, gap: 10 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={16} color="#818cf8" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={uiLang === 'ru' ? 'Поиск по сценам, репликам, лору…' : 'Search scenes, dialogue, lore…'}
            style={{ flex: 1, fontSize: 14 }}
          />
          <button type="button" className="btn btn-sm" onClick={() => setSearchOpen(false)}>
            Esc
          </button>
        </div>

        <div style={{ maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {results.map((r, i) => (
            <button
              key={i}
              type="button"
              className="btn"
              style={{ justifyContent: 'space-between', textAlign: 'left', padding: '8px 10px' }}
              onClick={r.onSelect}
            >
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontWeight: 700, fontSize: 12.5 }}>{r.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {r.subtitle}
                </div>
              </div>
              <span className="badge">{r.kind}</span>
            </button>
          ))}
          {query && results.length === 0 && (
            <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)' }}>
              {uiLang === 'ru' ? 'Ничего не найдено' : 'No matches'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ProjectSettingsModal: React.FC = () => {
  const { project, uiLang, settingsOpen, setSettingsOpen, mutateProject } = useProjectStore();
  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';

  if (!settingsOpen) return null;

  const updateSettings = (patch: Partial<ProjectSettings>) => {
    mutateProject((p) => ({
      ...p,
      settings: { ...p.settings, ...patch }
    }));
  };

  return (
    <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
      <div
        className="modal-panel"
        style={{ width: 'min(520px, 92vw)', padding: 20, gap: 14 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={16} color="#818cf8" /> {t('projectSettings')}
          </strong>
          <button type="button" className="btn btn-sm" onClick={() => setSettingsOpen(false)}>
            ✕
          </button>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{isRu ? 'Название новеллы' : 'Novel Title'}</span>
          <input value={project.settings.title} onChange={(e) => updateSettings({ title: e.target.value })} />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{isRu ? 'Автор' : 'Author'}</span>
            <input value={project.settings.author} onChange={(e) => updateSettings({ author: e.target.value })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{isRu ? 'Целевой движок' : 'Target Engine'}</span>
            <select
              value={project.settings.targetEngine}
              onChange={(e) => updateSettings({ targetEngine: e.target.value as ProjectSettings['targetEngine'] })}
            >
              <option value="renpy">Ren'Py</option>
              <option value="ink">Ink</option>
              <option value="yarn">Yarn Spinner</option>
              <option value="godot">Godot / Dialogic</option>
              <option value="universal">Universal JSON</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{isRu ? 'Макс. симв. в текстбоксе' : 'Max textbox chars'}</span>
            <input
              type="number"
              value={project.settings.textboxMaxChars}
              onChange={(e) => updateSettings({ textboxMaxChars: Number(e.target.value) })}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{isRu ? 'Макс. строк' : 'Max lines'}</span>
            <input
              type="number"
              value={project.settings.textboxMaxLines}
              onChange={(e) => updateSettings({ textboxMaxLines: Number(e.target.value) })}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{isRu ? 'Слов/мин (WPM)' : 'Words/min'}</span>
            <input
              type="number"
              value={project.settings.wordsPerMinute}
              onChange={(e) => updateSettings({ wordsPerMinute: Number(e.target.value) })}
            />
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="btn btn-primary" onClick={() => setSettingsOpen(false)}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
