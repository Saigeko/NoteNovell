import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Clock, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { LoreCategory } from '../types/project';

export const LoreTimelineView: React.FC = () => {
  const {
    project,
    uiLang,
    addLore,
    updateLore,
    deleteLore,
    addTimelineEvent,
    updateTimelineEvent,
    deleteTimelineEvent,
    setSelectedNodeId,
    setActiveTab
  } = useProjectStore();

  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';
  const [subTab, setSubTab] = useState<'timeline' | 'lore'>('timeline');
  const [loreSearch, setLoreSearch] = useState('');

  const tracks = useMemo(
    () => Array.from(new Set(project.timeline.map((e) => e.track || 'Main'))),
    [project.timeline]
  );

  const filteredLore = useMemo(() => {
    const q = loreSearch.trim().toLowerCase();
    if (!q) return project.lore;
    return project.lore.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.tags.some((tg) => tg.toLowerCase().includes(q))
    );
  }, [project.lore, loreSearch]);

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn ${subTab === 'timeline' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('timeline')}
          >
            <Clock size={14} /> {t('timelineTitle')}
          </button>
          <button
            type="button"
            className={`btn ${subTab === 'lore' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('lore')}
          >
            <BookOpen size={14} /> {t('loreTitle')}
          </button>
        </div>

        {subTab === 'timeline' ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              addTimelineEvent({
                title: isRu ? 'Новое событие' : 'New Event',
                track: tracks[0] || (isRu ? 'Основной сюжет' : 'Main Plot'),
                dateLabel: isRu ? 'День 1' : 'Day 1',
                orderIndex: project.timeline.length + 1,
                summary: '',
                involvedCharIds: [],
                status: 'draft'
              })
            }
          >
            <Plus size={13} /> {t('addTimelineEvent')}
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              placeholder={isRu ? 'Фильтр по лору / тегам…' : 'Filter lore / tags…'}
              value={loreSearch}
              onChange={(e) => setLoreSearch(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                addLore({
                  title: isRu ? 'Новый термин / факт' : 'New Lore Entry',
                  category: 'world',
                  tags: ['лор'],
                  summary: '',
                  playerKnowledge: '',
                  authorSecret: ''
                })
              }
            >
              <Plus size={13} /> {t('addLore')}
            </button>
          </div>
        )}
      </div>

      {subTab === 'timeline' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tracks.map((trackName) => {
            const events = project.timeline
              .filter((e) => (e.track || 'Main') === trackName)
              .sort((a, b) => a.orderIndex - b.orderIndex);

            return (
              <div key={trackName} className="card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10, color: '#c7d2fe' }}>
                  {trackName}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 }}>
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6
                      }}
                    >
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="number"
                          value={ev.orderIndex}
                          onChange={(e) => updateTimelineEvent(ev.id, { orderIndex: Number(e.target.value) })}
                          style={{ width: 52, padding: '3px 6px', fontSize: 11 }}
                        />
                        <input
                          value={ev.dateLabel}
                          onChange={(e) => updateTimelineEvent(ev.id, { dateLabel: e.target.value })}
                          style={{ flex: 1, fontSize: 11.5, padding: '3px 6px', color: '#93c5fd' }}
                        />
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteTimelineEvent(ev.id)}>
                          <Trash2 size={11} />
                        </button>
                      </div>

                      <input
                        value={ev.title}
                        onChange={(e) => updateTimelineEvent(ev.id, { title: e.target.value })}
                        style={{ fontWeight: 700, fontSize: 13 }}
                      />

                      <input
                        value={ev.track}
                        onChange={(e) => updateTimelineEvent(ev.id, { track: e.target.value })}
                        placeholder="Track"
                        style={{ fontSize: 11 }}
                      />

                      <textarea
                        rows={2}
                        value={ev.summary}
                        onChange={(e) => updateTimelineEvent(ev.id, { summary: e.target.value })}
                        placeholder={isRu ? 'Что происходит…' : 'Event summary…'}
                        style={{ fontSize: 12 }}
                      />

                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select
                          value={ev.linkedNodeId || ''}
                          onChange={(e) => updateTimelineEvent(ev.id, { linkedNodeId: e.target.value || undefined })}
                          style={{ flex: 1, fontSize: 11.5 }}
                        >
                          <option value="">{isRu ? '— Привязать к сцене —' : '— Link Scene —'}</option>
                          {project.nodes.map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.title}
                            </option>
                          ))}
                        </select>
                        {ev.linkedNodeId && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setSelectedNodeId(ev.linkedNodeId!);
                              setActiveTab('script');
                            }}
                          >
                            <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 12 }}>
          {filteredLore.map((entry) => (
            <div key={entry.id} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  value={entry.title}
                  onChange={(e) => updateLore(entry.id, { title: e.target.value })}
                  style={{ flex: 1, fontWeight: 700, fontSize: 14 }}
                />
                <select
                  value={entry.category}
                  onChange={(e) => updateLore(entry.id, { category: e.target.value as LoreCategory })}
                >
                  <option value="world">world</option>
                  <option value="location">location</option>
                  <option value="faction">faction</option>
                  <option value="item">item</option>
                  <option value="rule">rule</option>
                  <option value="mystery">mystery</option>
                </select>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteLore(entry.id)}>
                  <Trash2 size={12} />
                </button>
              </div>

              <input
                value={entry.tags.join(', ')}
                onChange={(e) =>
                  updateLore(entry.id, {
                    tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                  })
                }
                placeholder={isRu ? 'Теги автоподсветки через запятую…' : 'Auto-highlight tags, comma separated…'}
                style={{ fontSize: 11.5, color: '#a5b4fc' }}
              />

              <textarea
                rows={2}
                value={entry.playerKnowledge}
                onChange={(e) => updateLore(entry.id, { playerKnowledge: e.target.value })}
                placeholder={isRu ? 'Что знают персонажи и игрок…' : 'Public / Player knowledge…'}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11, color: '#fda4af', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <EyeOff size={11} /> {isRu ? 'Секрет автора (скрыто от игрока):' : 'Author Secret (spoiler):'}
                </span>
                <textarea
                  rows={2}
                  value={entry.authorSecret}
                  onChange={(e) => updateLore(entry.id, { authorSecret: e.target.value })}
                  style={{ background: 'rgba(244, 63, 94, 0.06)' }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
