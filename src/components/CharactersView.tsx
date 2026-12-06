import React, { useState } from 'react';
import { HeartHandshake, ImagePlus, Plus, Trash2, UserPlus } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { AssetStatus, CharacterRole } from '../types/project';
import { uid } from '../utils/id';

export const CharactersView: React.FC = () => {
  const {
    project,
    uiLang,
    addCharacter,
    updateCharacter,
    deleteCharacter,
    addRelationship,
    updateRelationship,
    deleteRelationship
  } = useProjectStore();

  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';
  const [selectedCharId, setSelectedCharId] = useState<string>(project.characters[0]?.id || '');

  const activeChar = project.characters.find((c) => c.id === selectedCharId) || project.characters[0];

  const handleCreateChar = () => {
    const id = addCharacter({
      name: isRu ? 'Новый персонаж' : 'New Character',
      shortTag: `ch${project.characters.length + 1}`,
      role: 'supporting',
      color: '#a78bfa',
      archetype: '',
      voiceNotes: '',
      bio: '',
      arcSummary: '',
      expressions: [
        { id: uid('exp'), name: isRu ? 'Нейтральный' : 'Neutral', codeTag: 'neutral', status: 'planned', moodColor: '#a78bfa' }
      ]
    });
    setSelectedCharId(id);
  };

  const handlePickExpressionImage = async (expId: string) => {
    if (!activeChar || !window.electronAPI) return;
    const picked = await window.electronAPI.pickAssetFile('image');
    if (!picked) return;
    updateCharacter(activeChar.id, {
      expressions: activeChar.expressions.map((e) =>
        e.id === expId ? { ...e, filePath: picked.filePath, dataUrl: picked.dataUrl, status: 'ready' } : e
      )
    });
  };

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
      {/* Left Character List */}
      <aside
        style={{
          width: 240,
          minWidth: 240,
          background: 'var(--bg-panel)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div style={{ padding: '12px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 13 }}>{isRu ? 'Персонажи' : 'Characters'}</strong>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateChar}>
            <UserPlus size={12} />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {project.characters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedCharId(ch.id)}
              className={`nav-item ${ch.id === activeChar?.id ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: ch.color }} />
                <span>{ch.name}</span>
              </span>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{ch.expressions.length}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* Center + Right Character Dossier & Relationships */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {activeChar && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="color"
                  value={activeChar.color}
                  onChange={(e) => updateCharacter(activeChar.id, { color: e.target.value })}
                  style={{ width: 38, height: 34, padding: 2, cursor: 'pointer' }}
                />
                <input
                  value={activeChar.name}
                  onChange={(e) => updateCharacter(activeChar.id, { name: e.target.value })}
                  style={{ fontSize: 18, fontWeight: 700, minWidth: 220 }}
                />
                <input
                  value={activeChar.shortTag}
                  onChange={(e) => updateCharacter(activeChar.id, { shortTag: e.target.value })}
                  placeholder="tag"
                  style={{ width: 80 }}
                />
              </div>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  deleteCharacter(activeChar.id);
                  setSelectedCharId('');
                }}
              >
                <Trash2 size={13} /> {isRu ? 'Удалить' : 'Delete'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{isRu ? 'Роль' : 'Role'}</span>
                <select
                  value={activeChar.role}
                  onChange={(e) => updateCharacter(activeChar.id, { role: e.target.value as CharacterRole })}
                >
                  <option value="protagonist">Protagonist</option>
                  <option value="love_interest">Love Interest</option>
                  <option value="antagonist">Antagonist</option>
                  <option value="supporting">Supporting</option>
                  <option value="narrator">Narrator</option>
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{isRu ? 'Архетип' : 'Archetype'}</span>
                <input
                  value={activeChar.archetype}
                  onChange={(e) => updateCharacter(activeChar.id, { archetype: e.target.value })}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {isRu ? 'Голос и манера речи (подсказка в сценарии)' : 'Voice & Speech Pattern (shown in Script Editor)'}
                </span>
                <textarea
                  rows={3}
                  value={activeChar.voiceNotes}
                  onChange={(e) => updateCharacter(activeChar.id, { voiceNotes: e.target.value })}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{isRu ? 'Арка развития' : 'Character Arc'}</span>
                <textarea
                  rows={3}
                  value={activeChar.arcSummary}
                  onChange={(e) => updateCharacter(activeChar.id, { arcSummary: e.target.value })}
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{isRu ? 'Биография и тайны' : 'Biography & Notes'}</span>
              <textarea
                rows={3}
                value={activeChar.bio}
                onChange={(e) => updateCharacter(activeChar.id, { bio: e.target.value })}
              />
            </label>

            {/* Expressions & Sprites */}
            <div className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <strong style={{ fontSize: 14 }}>{isRu ? 'Эмоции и спрайты' : 'Expressions & Sprites'}</strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    updateCharacter(activeChar.id, {
                      expressions: [
                        ...activeChar.expressions,
                        {
                          id: uid('exp'),
                          name: isRu ? 'Новая эмоция' : 'New Expression',
                          codeTag: `exp_${activeChar.expressions.length + 1}`,
                          status: 'planned',
                          moodColor: activeChar.color
                        }
                      ]
                    })
                  }
                >
                  <Plus size={12} /> {t('addExpression')}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {activeChar.expressions.map((exp) => (
                  <div
                    key={exp.id}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7
                    }}
                  >
                    <div
                      style={{
                        height: 90,
                        borderRadius: 6,
                        background: 'var(--bg-input)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden'
                      }}
                    >
                      {exp.dataUrl ? (
                        <img src={exp.dataUrl} alt={exp.name} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ fontSize: 11, color: exp.moodColor, fontWeight: 700 }}>[{exp.codeTag}]</span>
                      )}
                    </div>

                    <input
                      value={exp.name}
                      onChange={(e) =>
                        updateCharacter(activeChar.id, {
                          expressions: activeChar.expressions.map((x) =>
                            x.id === exp.id ? { ...x, name: e.target.value } : x
                          )
                        })
                      }
                      style={{ fontSize: 12 }}
                    />
                    <div style={{ display: 'flex', gap: 5 }}>
                      <input
                        value={exp.codeTag}
                        onChange={(e) =>
                          updateCharacter(activeChar.id, {
                            expressions: activeChar.expressions.map((x) =>
                              x.id === exp.id ? { ...x, codeTag: e.target.value } : x
                            )
                          })
                        }
                        style={{ flex: 1, fontSize: 11 }}
                      />
                      <select
                        value={exp.status}
                        onChange={(e) =>
                          updateCharacter(activeChar.id, {
                            expressions: activeChar.expressions.map((x) =>
                              x.id === exp.id ? { ...x, status: e.target.value as AssetStatus } : x
                            )
                          })
                        }
                        style={{ fontSize: 11 }}
                      >
                        <option value="planned">planned</option>
                        <option value="sketch">sketch</option>
                        <option value="wip">wip</option>
                        <option value="ready">ready</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => handlePickExpressionImage(exp.id)}
                      >
                        <ImagePlus size={12} /> {t('pickFile')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() =>
                          updateCharacter(activeChar.id, {
                            expressions: activeChar.expressions.filter((x) => x.id !== exp.id)
                          })
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Relationship Matrix */}
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <strong style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <HeartHandshake size={15} color="#f472b6" /> {t('relationshipsTitle')}
            </strong>
            {project.characters.length >= 2 && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  addRelationship({
                    fromCharId: project.characters[0].id,
                    toCharId: project.characters[1].id,
                    label: isRu ? 'Знакомые' : 'Acquaintances',
                    affinityDefault: 0,
                    notes: ''
                  })
                }
              >
                <Plus size={12} /> {t('addRelationship')}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {project.relationships.map((rel) => (
              <div
                key={rel.id}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  flexWrap: 'wrap'
                }}
              >
                <select
                  value={rel.fromCharId}
                  onChange={(e) => updateRelationship(rel.id, { fromCharId: e.target.value })}
                >
                  {project.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <span style={{ color: 'var(--text-muted)' }}>→</span>
                <select
                  value={rel.toCharId}
                  onChange={(e) => updateRelationship(rel.id, { toCharId: e.target.value })}
                >
                  {project.characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  value={rel.label}
                  onChange={(e) => updateRelationship(rel.id, { label: e.target.value })}
                  style={{ flex: 1, minWidth: 160 }}
                />
                <input
                  type="number"
                  value={rel.affinityDefault}
                  onChange={(e) => updateRelationship(rel.id, { affinityDefault: Number(e.target.value) })}
                  title="Default affinity"
                  style={{ width: 68 }}
                />
                <select
                  value={rel.linkedVarId || ''}
                  onChange={(e) => updateRelationship(rel.id, { linkedVarId: e.target.value || undefined })}
                >
                  <option value="">{isRu ? '— Переменная —' : '— Variable —'}</option>
                  {project.variables.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteRelationship(rel.id)}>
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
