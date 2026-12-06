import React, { useMemo, useState } from 'react';
import { Download, Plus, RefreshCw, Upload } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { exportLocalizationCsv, parseCsv } from '../engine/exporters';

export const LocalizationView: React.FC = () => {
  const { project, uiLang, mutateProject, syncLocalization, updateTranslation } = useProjectStore();
  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';

  const secondaryLangs = project.settings.languages.filter((l) => l !== project.settings.baseLanguage);
  const [targetLang, setTargetLang] = useState<string>(secondaryLangs[0] || 'en');
  const [newLangCode, setNewLangCode] = useState('');
  const [onlyIssues, setOnlyIssues] = useState(false);

  const entries = useMemo(() => {
    const all = Object.values(project.localization);
    if (!onlyIssues) return all;
    return all.filter((e) => {
      const tr = e.translations[targetLang];
      return !tr || !tr.text.trim() || tr.status === 'needs_update' || tr.sourceHash !== e.sourceHash;
    });
  }, [project.localization, targetLang, onlyIssues]);

  const handleAddLanguage = () => {
    const code = newLangCode.trim().toLowerCase();
    if (!code || project.settings.languages.includes(code)) return;
    mutateProject((p) => ({
      ...p,
      settings: {
        ...p.settings,
        languages: [...p.settings.languages, code]
      }
    }));
    setTargetLang(code);
    setNewLangCode('');
  };

  const handleExportCsv = async () => {
    const csv = exportLocalizationCsv(project, targetLang);
    if (window.electronAPI) {
      await window.electronAPI.exportSaveFile({
        defaultName: `localization_${targetLang}.csv`,
        content: csv,
        filters: [{ name: 'CSV', extensions: ['csv'] }]
      });
    }
  };

  const handleImportCsv = async () => {
    if (!window.electronAPI) return;
    const picked = await window.electronAPI.importPickTextFile([{ name: 'CSV', extensions: ['csv'] }]);
    if (!picked) return;
    const rows = parseCsv(picked.content).slice(1);
    for (const cols of rows) {
      if (cols.length < 4) continue;
      const [key, , , translation] = cols;
      if (key && translation !== undefined) {
        updateTranslation(key, targetLang, translation);
      }
    }
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t('localizationTitle')}</h2>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            {isRu
              ? `Базовый язык: ${project.settings.baseLanguage.toUpperCase()}. При изменении оригинала переводы автоматически помечаются как устаревшие.`
              : `Base language: ${project.settings.baseLanguage.toUpperCase()}. Source edits automatically mark translations as outdated.`}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={syncLocalization}>
            <RefreshCw size={13} /> {t('syncStrings')}
          </button>

          <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
            {project.settings.languages
              .filter((l) => l !== project.settings.baseLanguage)
              .map((l) => (
                <option key={l} value={l}>
                  {l.toUpperCase()}
                </option>
              ))}
          </select>

          <div style={{ display: 'flex', gap: 4 }}>
            <input
              placeholder="jp / es / de"
              value={newLangCode}
              onChange={(e) => setNewLangCode(e.target.value)}
              style={{ width: 82 }}
            />
            <button type="button" className="btn btn-sm" onClick={handleAddLanguage}>
              <Plus size={12} /> {t('addLanguage')}
            </button>
          </div>

          <button type="button" className="btn btn-sm" onClick={handleExportCsv}>
            <Download size={13} /> {t('exportCsv')}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleImportCsv}>
            <Upload size={13} /> {t('importCsv')}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
          <input type="checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} />
          {isRu ? 'Показать только непереведённые / устаревшие' : 'Only untranslated / outdated'}
        </label>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {entries.length} {isRu ? 'строк' : 'strings'}
        </span>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
              <th style={{ padding: '10px 12px', width: '18%' }}>{isRu ? 'Контекст' : 'Context'}</th>
              <th style={{ padding: '10px 12px', width: '34%' }}>{project.settings.baseLanguage.toUpperCase()}</th>
              <th style={{ padding: '10px 12px', width: '36%' }}>{targetLang.toUpperCase()}</th>
              <th style={{ padding: '10px 12px', width: '12%' }}>{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const tr = entry.translations[targetLang];
              const isStale = tr && tr.text.trim() && (tr.status === 'needs_update' || tr.sourceHash !== entry.sourceHash);
              const isDone = tr && tr.text.trim() && !isStale;
              const maxChars = project.settings.textboxMaxChars || 180;
              const trLen = tr?.text.length || 0;

              return (
                <tr key={entry.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '8px 12px', color: 'var(--text-secondary)', verticalAlign: 'top' }}>
                    {entry.context}
                  </td>
                  <td style={{ padding: '8px 12px', verticalAlign: 'top', lineHeight: 1.45 }}>{entry.sourceText}</td>
                  <td style={{ padding: '8px 12px', verticalAlign: 'top' }}>
                    <textarea
                      rows={2}
                      value={tr?.text || ''}
                      onChange={(e) => updateTranslation(entry.key, targetLang, e.target.value)}
                      style={{ width: '100%', fontSize: 12 }}
                    />
                    <div style={{ fontSize: 10.5, color: trLen > maxChars ? 'var(--warning)' : 'var(--text-muted)', marginTop: 2 }}>
                      {trLen}/{maxChars}
                    </div>
                  </td>
                  <td style={{ padding: '8px 12px', verticalAlign: 'top' }}>
                    {isDone ? (
                      <span className="badge badge-ok">OK</span>
                    ) : isStale ? (
                      <span className="badge badge-warn">needs_update</span>
                    ) : (
                      <span className="badge badge-error">missing</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
