import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import {
  exportToInk,
  exportToMarkdownScript,
  exportToPrintableHtml,
  exportToRenpy,
  exportToYarn,
  importFromRenpy
} from '../engine/exporters';

type ExportFormat = 'renpy' | 'ink' | 'yarn' | 'json' | 'markdown' | 'html';

export const ExportImportView: React.FC = () => {
  const { project, uiLang, loadProject } = useProjectStore();
  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';

  const [format, setFormat] = useState<ExportFormat>('renpy');
  const [voiceFilterCharId, setVoiceFilterCharId] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => {
    switch (format) {
      case 'renpy':
        return { text: exportToRenpy(project), ext: 'rpy', name: 'script.rpy' };
      case 'ink':
        return { text: exportToInk(project), ext: 'ink', name: 'story.ink' };
      case 'yarn':
        return { text: exportToYarn(project), ext: 'yarn', name: 'story.yarn' };
      case 'json':
        return { text: JSON.stringify(project, null, 2), ext: 'json', name: 'story_export.json' };
      case 'markdown':
        return {
          text: exportToMarkdownScript(project, voiceFilterCharId || undefined),
          ext: 'md',
          name: 'script.md'
        };
      case 'html':
        return { text: exportToPrintableHtml(project), ext: 'html', name: 'script_printable.html' };
    }
  }, [project, format, voiceFilterCharId]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSave = async () => {
    if (window.electronAPI) {
      await window.electronAPI.exportSaveFile({
        defaultName: output.name,
        content: output.text,
        filters: [{ name: output.ext.toUpperCase(), extensions: [output.ext] }]
      });
    } else {
      const blob = new Blob([output.text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = output.name;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImportRenpy = async () => {
    if (!window.electronAPI) return;
    const picked = await window.electronAPI.importPickTextFile([
      { name: 'RenPy Script', extensions: ['rpy', 'txt'] }
    ]);
    if (!picked) return;
    const imported = importFromRenpy(picked.content, picked.fileName.replace(/\.[^.]+$/, ''));
    loadProject(imported, null);
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t('exportTitle')}</h2>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            {isRu
              ? 'Готовый экспорт без ручного копипаста: Ren’Py (.rpy), Ink (.ink), Yarn Spinner (.yarn), JSON, Markdown (включая сценарий озвучки по ролям) и HTML.'
              : 'Zero-friction export: Ren’Py (.rpy), Ink (.ink), Yarn Spinner (.yarn), JSON, Markdown (with per-character voice script), and printable HTML.'}
          </div>
        </div>

        <button type="button" className="btn btn-sm" onClick={handleImportRenpy}>
          <Upload size={13} /> {t('importSectionTitle')}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {(['renpy', 'ink', 'yarn', 'json', 'markdown', 'html'] as ExportFormat[]).map((fmt) => (
          <button
            key={fmt}
            type="button"
            className={`btn btn-sm ${format === fmt ? 'btn-primary' : ''}`}
            onClick={() => setFormat(fmt)}
          >
            {fmt.toUpperCase()}
          </button>
        ))}

        {format === 'markdown' && (
          <select value={voiceFilterCharId} onChange={(e) => setVoiceFilterCharId(e.target.value)}>
            <option value="">{isRu ? 'Весь сценарий' : 'Full Script'}</option>
            {project.characters.map((c) => (
              <option key={c.id} value={c.id}>
                {isRu ? `Только реплики: ${c.name}` : `Voice Script: ${c.name}`}
              </option>
            ))}
          </select>
        )}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-sm" onClick={handleCopy}>
            {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />} {t('copyCode')}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
            <Download size={13} /> {t('saveToFile')} ({output.name})
          </button>
        </div>
      </div>

      <textarea
        readOnly
        value={output.text}
        style={{
          flex: 1,
          minHeight: 440,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontSize: 12.5,
          lineHeight: 1.55,
          padding: 14,
          background: '#090c14'
        }}
      />
    </div>
  );
};
