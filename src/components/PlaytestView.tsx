import React, { useEffect, useState } from 'react';
import { Flag, History, RotateCcw, SkipForward, Sliders, Undo2 } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import {
  applyMutations,
  buildInitialRuntimeState,
  evaluateCondition,
  RuntimeState
} from '../engine/conditions';
import { StagePreview } from './StagePreview';

interface Snapshot {
  nodeId: string;
  blockIndex: number;
  state: RuntimeState;
  usedChoiceIds: string[];
  label: string;
}

export const PlaytestView: React.FC = () => {
  const { project, uiLang, playtestStartNodeId, playtestJumpSeq, setSelectedNodeId, setActiveTab } = useProjectStore();
  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';

  const startId = playtestStartNodeId || project.startNodeId || project.nodes[0]?.id || '';

  const [currentNodeId, setCurrentNodeId] = useState<string>(startId);
  const [blockIndex, setBlockIndex] = useState<number>(0);
  const [runtimeState, setRuntimeState] = useState<RuntimeState>(() =>
    buildInitialRuntimeState(project.variables)
  );
  const [usedChoiceIds, setUsedChoiceIds] = useState<string[]>([]);
  const [history, setHistory] = useState<Snapshot[]>([]);

  const applyFirstBlockIfNeeded = (nodeId: string, baseState: RuntimeState): RuntimeState => {
    const node = project.nodes.find((n) => n.id === nodeId);
    if (!node) return baseState;
    const vis = node.blocks.filter((b) => evaluateCondition(b.condition, baseState));
    const first = vis[0];
    if (first?.mutations?.length) {
      return applyMutations(first.mutations, baseState, project.variables);
    }
    return baseState;
  };

  const resolveConditionChain = (nodeId: string, baseState: RuntimeState): string => {
    let currId = nodeId;
    const visited = new Set<string>();
    while (currId && !visited.has(currId)) {
      visited.add(currId);
      const n = project.nodes.find((item) => item.id === currId);
      if (!n || n.kind !== 'condition' || n.blocks.length > 0) break;
      const matched = (n.conditionBranches || []).find((cb) => evaluateCondition(cb.condition, baseState));
      const nextTarget = matched?.targetNodeId || n.nextNodeId;
      if (!nextTarget) break;
      currId = nextTarget;
    }
    return currId;
  };

  const restart = (targetId = startId) => {
    const initState = buildInitialRuntimeState(project.variables);
    const resolvedId = resolveConditionChain(targetId, initState);
    const finalState = applyFirstBlockIfNeeded(resolvedId, initState);
    setCurrentNodeId(resolvedId);
    setBlockIndex(0);
    setRuntimeState(finalState);
    setUsedChoiceIds([]);
    setHistory([]);
  };

  useEffect(() => {
    if (playtestStartNodeId) {
      restart(playtestStartNodeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playtestStartNodeId, playtestJumpSeq]);

  const currentNode = project.nodes.find((n) => n.id === currentNodeId);

  if (!currentNode) {
    return (
      <div style={{ padding: 24 }}>
        <p>{isRu ? 'Сцена для плейтеста не найдена.' : 'Playtest scene not found.'}</p>
        <button type="button" className="btn btn-primary" onClick={() => restart(project.startNodeId)}>
          {t('restartPlaytest')}
        </button>
      </div>
    );
  }

  const visibleBlocks = currentNode.blocks.filter((b) => evaluateCondition(b.condition, runtimeState));
  const safeIndex = Math.min(blockIndex, Math.max(0, visibleBlocks.length - 1));
  const activeBlock = visibleBlocks[safeIndex];
  const atEndOfBlocks = visibleBlocks.length === 0 || safeIndex >= visibleBlocks.length - 1;

  const enterNode = (nextId: string, nextState: RuntimeState, label: string, nextUsedChoices = usedChoiceIds) => {
    setHistory((prev) => [
      ...prev,
      { nodeId: currentNode.id, blockIndex: safeIndex, state: { ...runtimeState }, usedChoiceIds: [...usedChoiceIds], label }
    ]);

    const resolvedId = resolveConditionChain(nextId, nextState);
    const nextNode = project.nodes.find((n) => n.id === resolvedId);
    if (!nextNode) return;

    const finalState = applyFirstBlockIfNeeded(resolvedId, nextState);
    setCurrentNodeId(resolvedId);
    setBlockIndex(0);
    setRuntimeState(finalState);
    setUsedChoiceIds(nextUsedChoices);
  };

  const advance = () => {
    if (!atEndOfBlocks) {
      const nextIdx = safeIndex + 1;
      const nextBlk = visibleBlocks[nextIdx];
      let nextState = runtimeState;
      if (nextBlk?.mutations?.length) {
        nextState = applyMutations(nextBlk.mutations, runtimeState, project.variables);
      }
      setHistory((prev) => [
        ...prev,
        {
          nodeId: currentNode.id,
          blockIndex: safeIndex,
          state: { ...runtimeState },
          usedChoiceIds: [...usedChoiceIds],
          label: `${currentNode.title} · #${safeIndex + 1}`
        }
      ]);
      setRuntimeState(nextState);
      setBlockIndex(nextIdx);
      return;
    }

    // End of node blocks
    if (currentNode.kind === 'condition') {
      const matched = (currentNode.conditionBranches || []).find((cb) =>
        evaluateCondition(cb.condition, runtimeState)
      );
      const targetId = matched?.targetNodeId || currentNode.nextNodeId;
      if (targetId) {
        enterNode(
          targetId,
          runtimeState,
          `${currentNode.title} → ${matched ? matched.label : 'else'}`
        );
      }
      return;
    }

    if (currentNode.choices.length === 0 && currentNode.nextNodeId) {
      enterNode(currentNode.nextNodeId, runtimeState, `${currentNode.title} → Next`);
    }
  };

  const pickChoice = (choiceId: string) => {
    const ch = currentNode.choices.find((c) => c.id === choiceId);
    if (!ch || !ch.targetNodeId) return;
    const nextState = applyMutations(ch.effects, runtimeState, project.variables);
    const nextUsed = ch.onceOnly ? [...usedChoiceIds, ch.id] : usedChoiceIds;
    enterNode(ch.targetNodeId, nextState, `Choice: ${ch.text}`, nextUsed);
  };

  const stepBack = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setCurrentNodeId(last.nodeId);
    setBlockIndex(last.blockIndex);
    setRuntimeState(last.state);
    setUsedChoiceIds(last.usedChoiceIds);
    setHistory((h) => h.slice(0, -1));
  };

  const availableChoices = currentNode.choices.filter(
    (c) => (!c.onceOnly || !usedChoiceIds.includes(c.id)) && evaluateCondition(c.condition, runtimeState)
  );

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
      {/* Main Stage Area */}
      <div style={{ flex: 1, padding: 18, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong style={{ fontSize: 15 }}>{t('playtestTitle')}</strong>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {currentNode.title} ({currentNode.routeTag}) • {safeIndex + 1}/{Math.max(1, visibleBlocks.length)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <select
              value={currentNode.id}
              onChange={(e) => restart(e.target.value)}
              style={{ maxWidth: 230 }}
            >
              {project.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  Jump: {n.title}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm" disabled={history.length === 0} onClick={stepBack}>
              <Undo2 size={13} /> {t('stepBack')}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => restart(project.startNodeId)}>
              <RotateCcw size={13} /> {t('restartPlaytest')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSelectedNodeId(currentNode.id);
                setActiveTab('script');
              }}
            >
              {t('openInScript')}
            </button>
          </div>
        </div>

        <div style={{ maxWidth: 820, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <StagePreview
            project={project}
            node={{ ...currentNode, blocks: visibleBlocks, choices: atEndOfBlocks ? availableChoices : [] }}
            activeBlockId={activeBlock?.id}
            lang={uiLang}
            showChoices={atEndOfBlocks && availableChoices.length > 0}
            onSelectChoice={pickChoice}
          />

          {/* Continue Button or Status */}
          {(!atEndOfBlocks || (currentNode.choices.length === 0 && (currentNode.nextNodeId || currentNode.kind === 'condition'))) && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ justifyContent: 'center', padding: '10px 16px' }}
              onClick={advance}
            >
              <SkipForward size={15} /> {isRu ? 'Далее (Next)' : 'Continue'}
            </button>
          )}

          {atEndOfBlocks && currentNode.kind === 'ending' && (
            <div className="card" style={{ padding: 14, borderColor: 'rgba(16, 185, 129, 0.45)', background: 'rgba(16, 185, 129, 0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#6ee7b7' }}>
                <Flag size={16} /> {t('endingReached')}: {currentNode.title} ({currentNode.endingKind || 'neutral'})
              </span>
              <button type="button" className="btn btn-sm" onClick={() => restart(project.startNodeId)}>
                {t('restartPlaytest')}
              </button>
            </div>
          )}

          {atEndOfBlocks && currentNode.kind !== 'ending' && availableChoices.length === 0 && !currentNode.nextNodeId && currentNode.kind !== 'condition' && (
            <div className="card" style={{ padding: 14, borderColor: 'rgba(244, 63, 94, 0.45)', background: 'rgba(244, 63, 94, 0.08)', color: '#fda4af' }}>
              {t('deadEndReached')}
            </div>
          )}
        </div>
      </div>

      {/* Right State Inspector & Time-Travel History */}
      <aside
        style={{
          width: 330,
          minWidth: 310,
          background: 'var(--bg-panel)',
          borderLeft: '1px solid var(--border-subtle)',
          padding: 14,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        <div>
          <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Sliders size={14} color="#38bdf8" /> {t('stateInspector')}
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {project.variables.map((v) => {
              const val = runtimeState[v.id] ?? v.initialValue;
              return (
                <div
                  key={v.id}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#93c5fd' }}>{v.name}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{v.description}</div>
                  </div>
                  {v.type === 'boolean' ? (
                    <button
                      type="button"
                      className={`btn btn-sm ${val ? 'btn-primary' : ''}`}
                      onClick={() => setRuntimeState((s) => ({ ...s, [v.id]: !Boolean(val) }))}
                    >
                      {String(Boolean(val))}
                    </button>
                  ) : (
                    <input
                      type={v.type === 'number' ? 'number' : 'text'}
                      value={String(val)}
                      onChange={(e) =>
                        setRuntimeState((s) => ({
                          ...s,
                          [v.id]: v.type === 'number' ? Number(e.target.value) : e.target.value
                        }))
                      }
                      style={{ width: 72, padding: '4px 6px', fontSize: 12 }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
          <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <History size={14} color="#a78bfa" /> {t('pathHistory')} ({history.length})
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {history.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {isRu ? 'Нажмите «Далее» или сделайте выбор.' : 'Click Continue or choose an option.'}
              </div>
            ) : (
              history
                .slice()
                .reverse()
                .map((snap, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn btn-sm"
                    style={{ justifyContent: 'space-between', textAlign: 'left', fontSize: 11.5 }}
                    onClick={() => {
                      const origIdx = history.length - 1 - idx;
                      setCurrentNodeId(snap.nodeId);
                      setBlockIndex(snap.blockIndex);
                      setRuntimeState(snap.state);
                      setUsedChoiceIds(snap.usedChoiceIds);
                      setHistory(history.slice(0, origIdx));
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{snap.label}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{isRu ? 'Откат' : 'Revert'}</span>
                  </button>
                ))
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
