import React, { useMemo } from 'react';
import { BarChart3, BookOpen, Clock, GitBranch, MessageSquare, PackageCheck } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { analyzeProject } from '../engine/analytics';

export const AnalyticsView: React.FC = () => {
  const { project, uiLang } = useProjectStore();
  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';

  const stats = useMemo(() => analyzeProject(project), [project]);
  const maxRouteWords = Math.max(1, ...stats.routeBreakdown.map((r) => r.wordCount));
  const maxCharWords = Math.max(1, ...stats.characterMetrics.map((c) => c.wordCount));

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: 18 }}>{t('analyticsTitle')}</h2>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
          {isRu
            ? 'Графовый анализ прохождений, баланс длины рутов, доля диалогов и готовность ассетов.'
            : 'Graph-based playthrough analysis, route balance, dialogue ratio, and asset readiness.'}
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <BookOpen size={13} color="#818cf8" /> {t('totalWords')}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.totalWords}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {stats.totalScenes} {isRu ? 'сцен' : 'scenes'} • {stats.totalEndings} {isRu ? 'концовок' : 'endings'}
          </div>
        </div>

        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <GitBranch size={13} color="#34d399" /> {t('avgPlaythrough')}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.avgPlaythroughWords}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {t('minPlaythrough')}: {stats.minPlaythroughWords} / {t('maxPlaythrough')}: {stats.maxPlaythroughWords}
          </div>
        </div>

        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={13} color="#38bdf8" /> {t('readingTime')}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>
            {stats.minReadingMinutes}–{stats.maxReadingMinutes} {isRu ? 'мин' : 'min'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {project.settings.wordsPerMinute} WPM • {stats.totalChoices} {isRu ? 'выборов' : 'choices'}
          </div>
        </div>

        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={13} color="#f472b6" /> {t('dialogueRatio')}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.dialogueRatioPct}%</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {stats.dialogueWords} {isRu ? 'диалог' : 'dlg'} / {stats.narrationWords} {isRu ? 'нарратив' : 'nar'}
          </div>
        </div>

        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <PackageCheck size={13} color="#f59e0b" /> {isRu ? 'Готовность ассетов' : 'Asset Readiness'}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.assetReadinessPct}%</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {stats.assetCounts.ready}/{stats.assetCounts.total} ready
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <strong style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <BarChart3 size={15} color="#818cf8" /> {t('wordsByRoute')}
          </strong>
          {stats.routeBreakdown.map((r) => (
            <div key={r.routeTag} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ fontWeight: 600 }}>{r.routeTag}</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {r.wordCount} {isRu ? 'слов' : 'words'} · {r.sceneCount} {isRu ? 'сцен' : 'scenes'} · {r.choiceCount} {isRu ? 'выборов' : 'choices'}
                </span>
              </div>
              <div style={{ height: 8, background: 'var(--bg-elevated)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(4, (r.wordCount / maxRouteWords) * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #6366f1, #38bdf8)'
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <strong style={{ fontSize: 14 }}>{t('linesByCharacter')}</strong>
          {stats.characterMetrics.map((cm) => (
            <div key={cm.characterId} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ fontWeight: 700, color: cm.color }}>{cm.name}</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {cm.lineCount} {isRu ? 'реплик' : 'lines'} · {cm.wordCount} {isRu ? 'слов' : 'words'}
                </span>
              </div>
              <div style={{ height: 8, background: 'var(--bg-elevated)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(3, (cm.wordCount / maxCharWords) * 100)}%`,
                    height: '100%',
                    background: cm.color
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
