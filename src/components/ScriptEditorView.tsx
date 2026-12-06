import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  GitFork,
  Maximize2,
  Minimize2,
  Music,
  Plus,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { BlockKind, ChoiceOption, DialogueBlock, StageSlot } from '../types/project';
import { StagePreview } from './StagePreview';
import { ConditionBuilder, MutationBuilder } from './ConditionBuilder';
import { nodeWordCount } from '../engine/analytics';
import { uid } from '../utils/id';

const BLOCK_KINDS: BlockKind[] = ['dialogue', 'narration', 'stage', 'audio', 'set_var', 'comment'];

export const ScriptEditorView: React.FC = () => {
  const {
    project,
    uiLang,
    zenMode,
    setZenMode,
    selectedNodeId,
    setSelectedNodeId,
    selectedBlockId,
    setSelectedBlockId,
    updateNode,
    addNode,
    addChapter
  } = useProjectStore();

  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';
  const [newChapterName, setNewChapterName] = useState('');
  const [expandedBlockExtra, setExpandedBlockExtra] = useState<string | null>(null);
  const blockRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const activeNode = project.nodes.find((n) => n.id === selectedNodeId) || project.nodes[0];

  const activeBlock = useMemo(
    () => activeNode?.blocks.find((b) => b.id === selectedBlockId) || activeNode?.blocks[0],
    [activeNode, selectedBlockId]
  );

  const activeSpeaker = useMemo(
    () => (activeBlock?.speakerId ? project.characters.find((c) => c.id === activeBlock.speakerId) : undefined),
    [activeBlock, project.characters]
  );

  const loreMentions = useMemo(() => {
    if (!activeNode) return [];
    const fullText = activeNode.blocks.map((b) => b.text).join(' ').toLowerCase();
    return project.lore.filter((entry) => {
      if (entry.title && fullText.includes(entry.title.toLowerCase())) return true;
      return entry.tags.some((tag) => tag.length > 2 && fullText.includes(tag.toLowerCase()));
    });
  }, [activeNode, project.lore]);

  if (!activeNode) {
    return (
      <div style={{ padding: 24, color: 'var(--text-secondary)' }}>
        {isRu ? 'Создайте хотя бы одну сцену.' : 'Create at least one scene.'}
      </div>
    );
  }

  const updateBlock = (blockId: string, patch: Partial<DialogueBlock>) => {
    updateNode(activeNode.id, {
      blocks: activeNode.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b))
    });
  };

  const insertBlockAfter = (afterBlockId?: string, kind: BlockKind = 'dialogue', speakerId?: string) => {
    const resolvedSpeakerId = kind === 'dialogue' ? speakerId || project.characters[0]?.id : undefined;
    const resolvedChar = resolvedSpeakerId
      ? project.characters.find((c) => c.id === resolvedSpeakerId)
      : undefined;
    const newBlk: DialogueBlock = {
      id: uid('blk'),
      kind,
      speakerId: resolvedSpeakerId,
      expressionId: kind === 'dialogue' ? resolvedChar?.expressions[0]?.id : undefined,
      slot: kind === 'dialogue' ? 'center' : undefined,
      text: ''
    };
    const blocks = [...activeNode.blocks];
    if (!afterBlockId) {
      blocks.push(newBlk);
    } else {
      const idx = blocks.findIndex((b) => b.id === afterBlockId);
      blocks.splice(idx + 1, 0, newBlk);
    }
    updateNode(activeNode.id, { blocks });
    setSelectedBlockId(newBlk.id);
    setTimeout(() => blockRefs.current[newBlk.id]?.focus(), 20);
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    const idx = activeNode.blocks.findIndex((b) => b.id === blockId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= activeNode.blocks.length) return;
    const copy = [...activeNode.blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    updateNode(activeNode.id, { blocks: copy });
  };

  const deleteBlock = (blockId: string) => {
    updateNode(activeNode.id, {
      blocks: activeNode.blocks.filter((b) => b.id !== blockId)
    });
  };

  const addChoice = () => {
    const nextChoice: ChoiceOption = {
      id: uid('ch'),
      text: isRu ? 'Новый вариант выбора' : 'New choice option',
      effects: [],
      choiceTag: 'normal'
    };
    updateNode(activeNode.id, { choices: [...activeNode.choices, nextChoice] });
  };

  const wordStats = nodeWordCount(activeNode);

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
      {/* Left Scene Tree (Hidden in Zen Mode) */}
      {!zenMode && (
        <aside
          style={{
            width: 245,
            minWidth: 245,
            background: 'var(--bg-panel)',
            borderRight: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0
          }}
        >
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 12.5 }}>{t('chaptersAndScenes')}</strong>
            <button type="button" className="btn btn-sm" onClick={() => addNode('scene')}>
              <Plus size={12} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {project.chapters.map((ch) => {
              const chNodes = project.nodes.filter((n) => n.chapterId === ch.id);
              return (
                <div key={ch.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '4px 6px',
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--text-secondary)'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: ch.color }} />
                      {ch.title}
                    </span>
                    <button
                      type="button"
                      title={t('addScene')}
                      onClick={() => addNode('scene', undefined, ch.id)}
                      style={{ color: 'var(--text-muted)', padding: '1px 4px' }}
                    >
                      +
                    </button>
                  </div>

                  {chNodes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedNodeId(n.id)}
                      className={`nav-item ${n.id === activeNode.id ? 'active' : ''}`}
                      style={{ padding: '6px 8px', fontSize: 12 }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {n.title}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{n.blocks.length}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <div style={{ padding: 8, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 4 }}>
            <input
              placeholder={t('addChapter')}
              value={newChapterName}
              onChange={(e) => setNewChapterName(e.target.value)}
              style={{ flex: 1, minWidth: 0, fontSize: 11.5, padding: '4px 8px' }}
            />
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                if (!newChapterName.trim()) return;
                addChapter(newChapterName.trim());
                setNewChapterName('');
              }}
            >
              +
            </button>
          </div>
        </aside>
      )}

      {/* Center Distraction-Free Script Editor */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Scene Header */}
        <div
          style={{
            padding: '10px 18px',
            background: 'var(--bg-panel)',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <input
              value={activeNode.title}
              onChange={(e) => updateNode(activeNode.id, { title: e.target.value })}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                fontSize: 17,
                fontWeight: 700,
                color: '#f8fafc'
              }}
            />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 11, color: 'var(--text-muted)' }}>
              <span>{activeNode.routeTag}</span>
              <span>•</span>
              <span>
                {wordStats.total} {isRu ? 'слов' : 'words'} ({wordStats.dialogue} {isRu ? 'диалог' : 'dlg'})
              </span>
              <span>•</span>
              <span>{isRu ? 'Ctrl+Enter — новый блок • Кликните по блоку для Stage-превью' : 'Ctrl+Enter — new block • Click block for Stage preview'}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${zenMode ? 'btn-primary' : ''}`}
              onClick={() => setZenMode(!zenMode)}
            >
              {zenMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              {zenMode ? t('exitZen') : t('zenMode')}
            </button>
          </div>
        </div>

        {/* Blocks List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: zenMode ? '22px max(24px, 14%)' : '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          {activeNode.blocks.map((blk, index) => {
            const isSelected = blk.id === activeBlock?.id;
            const speaker = blk.speakerId ? project.characters.find((c) => c.id === blk.speakerId) : undefined;
            const maxChars = project.settings.textboxMaxChars || 180;
            const isOver = (blk.kind === 'dialogue' || blk.kind === 'narration') && blk.text.length > maxChars;
            const showExtra = expandedBlockExtra === blk.id;

            return (
              <div
                key={blk.id}
                onClick={() => setSelectedBlockId(blk.id)}
                className="card"
                style={{
                  padding: '10px 12px',
                  background: isSelected ? '#161b2a' : 'var(--bg-panel)',
                  borderColor: isSelected ? 'rgba(99, 102, 241, 0.55)' : 'var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                {/* Block Controls Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)', minWidth: 20 }}>#{index + 1}</span>
                    <select
                      value={blk.kind}
                      onChange={(e) => {
                        const nk = e.target.value as BlockKind;
                        const nextSpeakerId = nk === 'dialogue' ? blk.speakerId || project.characters[0]?.id : undefined;
                        const nextChar = nextSpeakerId
                          ? project.characters.find((c) => c.id === nextSpeakerId)
                          : undefined;
                        updateBlock(blk.id, {
                          kind: nk,
                          speakerId: nextSpeakerId,
                          expressionId: nk === 'dialogue' ? blk.expressionId || nextChar?.expressions[0]?.id : undefined
                        });
                      }}
                      style={{ padding: '3px 7px', fontSize: 11.5, fontWeight: 600 }}
                    >
                      <option value="dialogue">{t('blockDialogue')}</option>
                      <option value="narration">{t('blockNarration')}</option>
                      <option value="stage">{t('blockStage')}</option>
                      <option value="audio">{t('blockAudio')}</option>
                      <option value="set_var">{t('blockSetVar')}</option>
                      <option value="comment">{t('blockComment')}</option>
                    </select>

                    {blk.kind === 'dialogue' && (
                      <>
                        <select
                          value={blk.speakerId || ''}
                          onChange={(e) => {
                            const ch = project.characters.find((c) => c.id === e.target.value);
                            updateBlock(blk.id, {
                              speakerId: e.target.value || undefined,
                              expressionId: ch?.expressions[0]?.id
                            });
                          }}
                          style={{
                            padding: '3px 7px',
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: speaker?.color || 'var(--text-primary)'
                          }}
                        >
                          {project.characters.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>

                        {speaker && (
                          <select
                            value={blk.expressionId || ''}
                            onChange={(e) => updateBlock(blk.id, { expressionId: e.target.value || undefined })}
                            style={{ padding: '3px 7px', fontSize: 11.5 }}
                          >
                            {speaker.expressions.map((exp) => (
                              <option key={exp.id} value={exp.id}>
                                {exp.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <select
                          value={blk.slot || 'center'}
                          onChange={(e) => updateBlock(blk.id, { slot: e.target.value as StageSlot })}
                          style={{ padding: '3px 7px', fontSize: 11.5 }}
                        >
                          <option value="left">{isRu ? 'Слева' : 'Left'}</option>
                          <option value="center">{isRu ? 'Центр' : 'Center'}</option>
                          <option value="right">{isRu ? 'Справа' : 'Right'}</option>
                          <option value="hide">{isRu ? 'Скрыть' : 'Hide'}</option>
                        </select>
                      </>
                    )}

                    {blk.kind === 'stage' && (
                      <select
                        value={blk.bgAssetId || ''}
                        onChange={(e) => updateBlock(blk.id, { bgAssetId: e.target.value || undefined })}
                        style={{ padding: '3px 7px', fontSize: 11.5 }}
                      >
                        <option value="">{isRu ? '— Выбрать фон/CG —' : '— Select BG/CG —'}</option>
                        {project.assets
                          .filter((a) => a.kind === 'bg' || a.kind === 'cg')
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                      </select>
                    )}

                    {blk.kind === 'audio' && (
                      <>
                        <select
                          value={blk.bgmAssetId || ''}
                          onChange={(e) => updateBlock(blk.id, { bgmAssetId: e.target.value || undefined })}
                          style={{ padding: '3px 7px', fontSize: 11.5 }}
                        >
                          <option value="">{isRu ? '— Музыка (BGM) —' : '— Music (BGM) —'}</option>
                          {project.assets
                            .filter((a) => a.kind === 'bgm')
                            .map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                        </select>
                        <select
                          value={blk.sfxAssetId || ''}
                          onChange={(e) => updateBlock(blk.id, { sfxAssetId: e.target.value || undefined })}
                          style={{ padding: '3px 7px', fontSize: 11.5 }}
                        >
                          <option value="">{isRu ? '— Звук (SFX) —' : '— Sound (SFX) —'}</option>
                          {project.assets
                            .filter((a) => a.kind === 'sfx')
                            .map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                        </select>
                      </>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {(blk.kind === 'dialogue' || blk.kind === 'narration') && (
                      <span
                        style={{
                          fontSize: 10.5,
                          color: isOver ? 'var(--warning)' : 'var(--text-muted)',
                          fontWeight: isOver ? 700 : 400,
                          marginRight: 4
                        }}
                      >
                        {blk.text.length}/{maxChars}
                      </span>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm ${showExtra ? 'btn-primary' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedBlockExtra(showExtra ? null : blk.id);
                      }}
                      title={isRu ? 'Условие / Озвучка / Переменные' : 'Condition / Voice / Vars'}
                    >
                      <Sparkles size={11} />
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => moveBlock(blk.id, -1)}>
                      <ArrowUp size={11} />
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => moveBlock(blk.id, 1)}>
                      <ArrowDown size={11} />
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteBlock(blk.id)}>
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>

                {/* Main Textarea */}
                <textarea
                  ref={(el) => {
                    blockRefs.current[blk.id] = el;
                  }}
                  rows={blk.kind === 'dialogue' || blk.kind === 'narration' ? 2 : 1}
                  value={blk.text}
                  placeholder={
                    blk.kind === 'dialogue'
                      ? isRu ? 'Текст реплики персонажа…' : 'Character dialogue line…'
                      : blk.kind === 'narration'
                        ? isRu ? 'Описательная проза / мысли героя…' : 'Narration / inner monologue…'
                        : isRu ? 'Описание действия или заметка…' : 'Action / note…'
                  }
                  onChange={(e) => updateBlock(blk.id, { text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      insertBlockAfter(blk.id, blk.kind === 'dialogue' ? 'dialogue' : 'narration', blk.speakerId);
                    } else if (e.key.toLowerCase() === 'm' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
                      e.preventDefault();
                      const nextKind = BLOCK_KINDS[(BLOCK_KINDS.indexOf(blk.kind) + 1) % BLOCK_KINDS.length];
                      const nextSpeakerId = nextKind === 'dialogue' ? blk.speakerId || project.characters[0]?.id : undefined;
                      const nextChar = nextSpeakerId
                        ? project.characters.find((c) => c.id === nextSpeakerId)
                        : undefined;
                      updateBlock(blk.id, {
                        kind: nextKind,
                        speakerId: nextSpeakerId,
                        expressionId: nextKind === 'dialogue' ? blk.expressionId || nextChar?.expressions[0]?.id : undefined
                      });
                    }
                  }}
                  style={{
                    width: '100%',
                    resize: 'vertical',
                    lineHeight: 1.5,
                    fontSize: 13.5,
                    background: blk.kind === 'comment' ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-input)',
                    borderColor: isOver ? 'var(--warning)' : 'var(--border-subtle)',
                    fontStyle: blk.kind === 'narration' || blk.kind === 'comment' ? 'italic' : 'normal'
                  }}
                />

                {/* Inline Variable Mutations for set_var or expanded extra */}
                {(blk.kind === 'set_var' || showExtra) && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10
                    }}
                  >
                    {blk.kind === 'dialogue' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Music size={12} color="var(--text-secondary)" />
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('voiceCue')}:</span>
                        <input
                          placeholder="aria_012.ogg"
                          value={blk.voiceCue || ''}
                          onChange={(e) => updateBlock(blk.id, { voiceCue: e.target.value || undefined })}
                          style={{ width: 180, padding: '3px 7px', fontSize: 12 }}
                        />
                      </div>
                    )}

                    <ConditionBuilder
                      condition={blk.condition}
                      variables={project.variables}
                      lang={uiLang}
                      onChange={(nextCond) => updateBlock(blk.id, { condition: nextCond })}
                    />

                    <MutationBuilder
                      mutations={blk.mutations || []}
                      variables={project.variables}
                      lang={uiLang}
                      onChange={(nextMut) => updateBlock(blk.id, { mutations: nextMut })}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {/* Quick Add Block Bar */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => insertBlockAfter(activeNode.blocks[activeNode.blocks.length - 1]?.id, 'dialogue')}
            >
              <Plus size={13} /> {t('blockDialogue')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => insertBlockAfter(activeNode.blocks[activeNode.blocks.length - 1]?.id, 'narration')}
            >
              <Plus size={13} /> {t('blockNarration')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => insertBlockAfter(activeNode.blocks[activeNode.blocks.length - 1]?.id, 'stage')}
            >
              <Plus size={13} /> {t('blockStage')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => insertBlockAfter(activeNode.blocks[activeNode.blocks.length - 1]?.id, 'audio')}
            >
              <Plus size={13} /> {t('blockAudio')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => insertBlockAfter(activeNode.blocks[activeNode.blocks.length - 1]?.id, 'set_var')}
            >
              <Plus size={13} /> {t('blockSetVar')}
            </button>
          </div>

          {/* Choices & Outgoing Branching Panel */}
          <div
            className="card"
            style={{
              marginTop: 12,
              padding: 14,
              background: 'var(--bg-panel)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <GitFork size={14} color="#818cf8" /> {t('choicesHeader')}
              </strong>
              <button type="button" className="btn btn-sm" onClick={addChoice}>
                <Plus size={12} /> {t('addChoice')}
              </button>
            </div>

            {activeNode.choices.length === 0 && activeNode.kind !== 'ending' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{t('nextSceneLinear')}:</span>
                <select
                  value={activeNode.nextNodeId || ''}
                  onChange={(e) => updateNode(activeNode.id, { nextNodeId: e.target.value || undefined })}
                  style={{ flex: 1, maxWidth: 320 }}
                >
                  <option value="">{isRu ? '— Не выбран —' : '— None —'}</option>
                  {project.nodes
                    .filter((n) => n.id !== activeNode.id)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {activeNode.choices.map((ch, idx) => (
              <div
                key={ch.id}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="badge">#{idx + 1}</span>
                  <input
                    value={ch.text}
                    onChange={(e) =>
                      updateNode(activeNode.id, {
                        choices: activeNode.choices.map((c) => (c.id === ch.id ? { ...c, text: e.target.value } : c))
                      })
                    }
                    style={{ flex: 1, minWidth: 200 }}
                  />
                  <select
                    value={ch.choiceTag || 'normal'}
                    onChange={(e) =>
                      updateNode(activeNode.id, {
                        choices: activeNode.choices.map((c) =>
                          c.id === ch.id ? { ...c, choiceTag: e.target.value as ChoiceOption['choiceTag'] } : c
                        )
                      })
                    }
                    style={{ width: 95 }}
                  >
                    <option value="normal">normal</option>
                    <option value="flirt">flirt</option>
                    <option value="clue">clue</option>
                    <option value="key">key</option>
                    <option value="risk">risk</option>
                  </select>
                  <select
                    value={ch.targetNodeId || ''}
                    onChange={(e) =>
                      updateNode(activeNode.id, {
                        choices: activeNode.choices.map((c) =>
                          c.id === ch.id ? { ...c, targetNodeId: e.target.value || undefined } : c
                        )
                      })
                    }
                    style={{ minWidth: 180 }}
                  >
                    <option value="">{isRu ? '→ Целевая сцена' : '→ Target scene'}</option>
                    {project.nodes
                      .filter((n) => n.id !== activeNode.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          → {n.title}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() =>
                      updateNode(activeNode.id, {
                        choices: activeNode.choices.filter((c) => c.id !== ch.id)
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                <ConditionBuilder
                  condition={ch.condition}
                  variables={project.variables}
                  lang={uiLang}
                  onChange={(nextCond) =>
                    updateNode(activeNode.id, {
                      choices: activeNode.choices.map((c) => (c.id === ch.id ? { ...c, condition: nextCond } : c))
                    })
                  }
                />

                <MutationBuilder
                  mutations={ch.effects}
                  variables={project.variables}
                  lang={uiLang}
                  onChange={(nextEff) =>
                    updateNode(activeNode.id, {
                      choices: activeNode.choices.map((c) => (c.id === ch.id ? { ...c, effects: nextEff } : c))
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Live Stage Preview & Voice/Lore Context */}
      {!zenMode && (
        <aside
          style={{
            width: 390,
            minWidth: 360,
            background: 'var(--bg-panel)',
            borderLeft: '1px solid var(--border-subtle)',
            padding: 14,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <strong style={{ fontSize: 13 }}>{t('stagePreviewTitle')}</strong>

          <StagePreview
            project={project}
            node={activeNode}
            activeBlockId={activeBlock?.id}
            lang={uiLang}
            showChoices={activeBlock?.id === activeNode.blocks[activeNode.blocks.length - 1]?.id}
          />

          {/* Active Speaker Voice Hint */}
          {activeSpeaker && (
            <div className="card" style={{ padding: 10, background: 'var(--bg-elevated)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: activeSpeaker.color }} />
                <strong style={{ fontSize: 12 }}>{activeSpeaker.name}</strong>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({activeSpeaker.archetype})</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {activeSpeaker.voiceNotes || (isRu ? 'Заметки по голосу не заполнены.' : 'No voice notes yet.')}
              </div>
            </div>
          )}

          {/* Context-aware Story Bible Mentions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <BookOpen size={13} color="#a78bfa" /> {t('loreMatches')} ({loreMentions.length})
            </strong>
            {loreMentions.length === 0 ? (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                {isRu
                  ? 'Упомянутые в тексте термины из Story Bible появятся здесь автоматически.'
                  : 'Matching Story Bible entries mentioned in this scene appear here automatically.'}
              </div>
            ) : (
              loreMentions.map((entry) => (
                <div key={entry.id} className="card" style={{ padding: 10, background: 'var(--bg-elevated)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ fontSize: 12, color: '#ddd6fe' }}>{entry.title}</strong>
                    <span className="badge">{entry.category}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    {entry.playerKnowledge}
                  </div>
                  {entry.authorSecret && (
                    <div style={{ fontSize: 11, color: '#fda4af', background: 'rgba(244,63,94,0.08)', padding: '4px 6px', borderRadius: 5 }}>
                      <strong>{isRu ? 'Секрет автора:' : 'Author Secret:'}</strong> {entry.authorSecret}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
