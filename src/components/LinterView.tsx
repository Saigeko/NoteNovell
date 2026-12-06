import React, { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { lintProject } from '../engine/linter';
import { LintSeverity } from '../types/project';

export const LinterView: React.FC = () => {
  const { project, uiLang, setSelectedNodeId, setSelectedBlockId, setActiveTab } = useProjectStore();
  const t = createTranslator(uiLang);
  const [filter, setFilter] = useState<LintSeverity | 'all'>('all');

  const issues = useMemo(() => lintProject(project, uiLang), [project, uiLang]);
  const counts = useMemo(
    () => ({
      error: issues.filter((i) => i.severity === 'error').length,
      warning: issues.filter((i) => i.severity === 'warning').length,
      info: issues.filter((i) => i.severity === 'info').length
    }),
    [issues]
  );

  const visible = filter === 'all' ? issues : issues.filter((i) => i.severity === filter);

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t('linterTitle')}</h2>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            {uiLang === 'ru'
              ? 'Проверка достижимости сцен, тупиков, невозможных условий, переполнения текстбокса, ассетов и переводов.'
              : 'Checks node reachability, dead ends, impossible conditions, textbox overflow, assets, and localization.'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({issues.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'error' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('error')}
          >
            <AlertCircle size={13} color="#fda4af" /> {t('errors')} ({counts.error})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'warning' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('warning')}
          >
            <AlertTriangle size={13} color="#fcd34d" /> {t('warnings')} ({counts.warning})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'info' ? 'btn-primary' : ''}`}
            onClick={() => setFilter('info')}
          >
            <Info size={13} color="#93c5fd" /> {t('infos')} ({counts.info})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', borderColor: 'rgba(16,185,129,0.4)' }}>
          <CheckCircle2 size={32} color="#10b981" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 700, fontSize: 15 }}>{t('allClear')}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {visible.map((issue) => (
            <div
              key={issue.id}
              className="card"
              style={{
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                borderLeft: `4px solid ${
                  issue.severity === 'error'
                    ? '#f43f5e'
                    : issue.severity === 'warning'
                      ? '#f59e0b'
                      : '#6366f1'
                }`
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className={`badge ${
                      issue.severity === 'error'
                        ? 'badge-error'
                        : issue.severity === 'warning'
                          ? 'badge-warn'
                          : 'badge-accent'
                    }`}
                  >
                    {issue.code}
                  </span>
                  <strong style={{ fontSize: 13.5 }}>{issue.message}</strong>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{issue.detail}</div>
              </div>

              {issue.nodeId && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setSelectedNodeId(issue.nodeId!);
                    if (issue.blockId) setSelectedBlockId(issue.blockId);
                    setActiveTab('script');
                  }}
                >
                  {t('jumpToProblem')} <ArrowRight size={13} />
                </button>
              )}
              {!issue.nodeId && issue.code === 'UNTRANSLATED_TEXT' && (
                <button type="button" className="btn btn-sm" onClick={() => setActiveTab('localization')}>
                  {t('tabLocalization')} <ArrowRight size={13} />
                </button>
              )}
              {!issue.nodeId && issue.assetId && (
                <button type="button" className="btn btn-sm" onClick={() => setActiveTab('assets')}>
                  {t('tabAssets')} <ArrowRight size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
