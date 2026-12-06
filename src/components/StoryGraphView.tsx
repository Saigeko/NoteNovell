import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyNodeChanges,
  Background,
  Controls,
  Edge,
  Handle,
  MarkerType,
  MiniMap,
  Node,
  NodeChange,
  NodeProps,
  Position,
  ReactFlow,
  Connection
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import {
  AlertCircle,
  Copy,
  Flag,
  GitBranch,
  LayoutGrid,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Variable
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { lintProject } from '../engine/linter';
import { formatConditionHuman } from '../engine/conditions';
import { EndingKind, NodeStatus, StoryNode, VarType } from '../types/project';
import { ConditionBuilder } from './ConditionBuilder';
import { uid } from '../utils/id';

interface StoryNodeData extends Record<string, unknown> {
  storyNode: StoryNode;
  chapterColor: string;
  isStart: boolean;
  errorCount: number;
  warnCount: number;
  selected: boolean;
}

const StoryCardNode: React.FC<NodeProps<Node<StoryNodeData>>> = ({ data }) => {
  const { storyNode, chapterColor, isStart, errorCount, warnCount, selected } = data;

  const badgeBg =
    storyNode.kind === 'ending'
      ? storyNode.endingKind === 'bad'
        ? '#f43f5e'
        : storyNode.endingKind === 'true'
          ? '#a855f7'
          : '#10b981'
      : storyNode.kind === 'condition'
        ? '#f59e0b'
        : chapterColor;

  return (
    <div
      style={{
        width: 245,
        background: '#131826',
        border: selected ? '2px solid #818cf8' : '1px solid rgba(148,163,184,0.22)',
        borderRadius: 10,
        boxShadow: selected ? '0 0 0 3px rgba(99,102,241,0.22)' : '0 8px 20px rgba(0,0,0,0.45)',
        overflow: 'hidden'
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: '#818cf8', width: 9, height: 9 }} />

      <div
        style={{
          height: 5,
          background: badgeBg
        }}
      />
      <div style={{ padding: '8px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
            {storyNode.routeTag || 'Main'}
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {isStart && <span className="badge badge-ok" style={{ fontSize: 9, padding: '1px 5px' }}>START</span>}
            {storyNode.kind === 'ending' && (
              <span className="badge badge-accent" style={{ fontSize: 9, padding: '1px 5px' }}>
                END · {storyNode.endingKind || 'neutral'}
              </span>
            )}
            {storyNode.kind === 'condition' && (
              <span className="badge badge-warn" style={{ fontSize: 9, padding: '1px 5px' }}>
                IF
              </span>
            )}
          </div>
        </div>

        <div style={{ fontWeight: 700, fontSize: 13, color: '#f1f5f9', marginBottom: 4, lineHeight: 1.25 }}>
          {storyNode.title}
        </div>

        {storyNode.summary && (
          <div
            style={{
              fontSize: 11,
              color: '#94a3b8',
              lineHeight: 1.35,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              marginBottom: 6
            }}
          >
            {storyNode.summary}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.5, color: '#64748b', marginTop: 4 }}>
          <span>
            {storyNode.blocks.length} blk • {storyNode.choices.length} ch
          </span>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            {errorCount > 0 && (
              <span className="badge badge-error" style={{ fontSize: 9, padding: '1px 5px' }}>
                <AlertCircle size={10} /> {errorCount}
              </span>
            )}
            {warnCount > 0 && (
              <span className="badge badge-warn" style={{ fontSize: 9, padding: '1px 5px' }}>
                {warnCount}
              </span>
            )}
            <span style={{ textTransform: 'capitalize' }}>{storyNode.status}</span>
          </div>
        </div>
      </div>

      <Handle type="source" position={Position.Right} style={{ background: '#38bdf8', width: 9, height: 9 }} />
    </div>
  );
};

const nodeTypes = { storyCard: StoryCardNode };

export const StoryGraphView: React.FC = () => {
  const {
    project,
    uiLang,
    selectedNodeId,
    setSelectedNodeId,
    setActiveTab,
    jumpToPlaytest,
    addNode,
    updateNode,
    deleteNode,
    duplicateNode,
    mutateProject,
    addVariable,
    updateVariable,
    deleteVariable
  } = useProjectStore();

  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';

  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [routeFilter, setRouteFilter] = useState<string>('all');
  const [showVarsDrawer, setShowVarsDrawer] = useState(false);

  const [newVarName, setNewVarName] = useState('');
  const [newVarType, setNewVarType] = useState<VarType>('boolean');
  const [newVarDesc, setNewVarDesc] = useState('');

  const issues = useMemo(() => lintProject(project, uiLang), [project, uiLang]);

  const routes = useMemo(
    () => Array.from(new Set(project.nodes.map((n) => n.routeTag).filter(Boolean))),
    [project.nodes]
  );

  const visibleStoryNodes = useMemo(
    () =>
      project.nodes.filter((n) => {
        if (chapterFilter !== 'all' && n.chapterId !== chapterFilter) return false;
        if (routeFilter !== 'all' && n.routeTag !== routeFilter) return false;
        return true;
      }),
    [project.nodes, chapterFilter, routeFilter]
  );

  const flowNodes: Node<StoryNodeData>[] = useMemo(() => {
    const chMap = new Map(project.chapters.map((c) => [c.id, c.color]));
    return visibleStoryNodes.map((n) => {
      const nodeIssues = issues.filter((i) => i.nodeId === n.id);
      return {
        id: n.id,
        type: 'storyCard',
        position: n.position,
        data: {
          storyNode: n,
          chapterColor: chMap.get(n.chapterId) || '#6366f1',
          isStart: project.startNodeId === n.id,
          errorCount: nodeIssues.filter((i) => i.severity === 'error').length,
          warnCount: nodeIssues.filter((i) => i.severity === 'warning').length,
          selected: selectedNodeId === n.id
        }
      };
    });
  }, [visibleStoryNodes, project.chapters, project.startNodeId, issues, selectedNodeId]);

  const flowEdges: Edge[] = useMemo(() => {
    const visibleIds = new Set(visibleStoryNodes.map((n) => n.id));
    const edges: Edge[] = [];

    for (const node of visibleStoryNodes) {
      if (node.nextNodeId && visibleIds.has(node.nextNodeId)) {
        edges.push({
          id: `e_next_${node.id}_${node.nextNodeId}`,
          source: node.id,
          target: node.nextNodeId,
          label: node.kind === 'condition' ? 'else' : undefined,
          animated: node.kind === 'condition',
          style: { stroke: '#64748b', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' }
        });
      }
      node.choices.forEach((ch, idx) => {
        if (ch.targetNodeId && visibleIds.has(ch.targetNodeId)) {
          const condHint = formatConditionHuman(ch.condition, project.variables);
          edges.push({
            id: `e_ch_${node.id}_${ch.id}_${idx}`,
            source: node.id,
            target: ch.targetNodeId,
            label: `${ch.text.slice(0, 22)}${ch.text.length > 22 ? '…' : ''}${condHint ? ' [IF]' : ''}`,
            style: { stroke: '#818cf8', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#818cf8' }
          });
        }
      });
      (node.conditionBranches || []).forEach((cb) => {
        if (cb.targetNodeId && visibleIds.has(cb.targetNodeId)) {
          edges.push({
            id: `e_cb_${node.id}_${cb.id}`,
            source: node.id,
            target: cb.targetNodeId,
            label: cb.label,
            animated: true,
            style: { stroke: '#f59e0b', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b' }
          });
        }
      });
    }
    return edges;
  }, [visibleStoryNodes, project.variables]);

  const [rfNodes, setRfNodes] = useState<Node<StoryNodeData>[]>(flowNodes);

  useEffect(() => {
    setRfNodes(flowNodes);
  }, [flowNodes]);

  const onNodesChange = useCallback((changes: NodeChange<Node<StoryNodeData>>[]) => {
    setRfNodes((nds) => applyNodeChanges(changes, nds));
  }, []);

  const onNodeDragStop = useCallback(
    (_event: React.MouseEvent | MouseEvent | TouchEvent, node: Node) => {
      const nextX = Math.round(node.position.x);
      const nextY = Math.round(node.position.y);
      const existing = project.nodes.find((n) => n.id === node.id);
      if (existing && (existing.position.x !== nextX || existing.position.y !== nextY)) {
        updateNode(node.id, { position: { x: nextX, y: nextY } });
      }
    },
    [project.nodes, updateNode]
  );

  const onConnect = useCallback(
    (conn: Connection) => {
      if (!conn.source || !conn.target || conn.source === conn.target) return;
      const src = project.nodes.find((n) => n.id === conn.source);
      if (!src) return;
      if (src.kind === 'condition') {
        const nextBranches = [
          ...(src.conditionBranches || []),
          { id: uid('cb'), label: isRu ? 'Новое условие' : 'Condition', targetNodeId: conn.target }
        ];
        updateNode(src.id, { conditionBranches: nextBranches });
      } else if (src.choices.length > 0 && !src.nextNodeId) {
        updateNode(src.id, {
          choices: [
            ...src.choices,
            { id: uid('ch'), text: isRu ? 'Новый выбор' : 'New choice', targetNodeId: conn.target, effects: [] }
          ]
        });
      } else {
        updateNode(src.id, { nextNodeId: conn.target });
      }
    },
    [project.nodes, updateNode, isRu]
  );

  const runAutoLayout = () => {
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: 'LR', nodesep: 60, ranksep: 110 });

    const allIds = new Set(project.nodes.map((n) => n.id));
    for (const node of project.nodes) {
      g.setNode(node.id, { width: 250, height: 130 });
    }
    for (const node of project.nodes) {
      if (node.nextNodeId && allIds.has(node.nextNodeId)) g.setEdge(node.id, node.nextNodeId);
      for (const ch of node.choices) {
        if (ch.targetNodeId && allIds.has(ch.targetNodeId)) g.setEdge(node.id, ch.targetNodeId);
      }
      for (const cb of node.conditionBranches || []) {
        if (cb.targetNodeId && allIds.has(cb.targetNodeId)) g.setEdge(node.id, cb.targetNodeId);
      }
    }
    dagre.layout(g);

    mutateProject((p) => ({
      ...p,
      nodes: p.nodes.map((n) => {
        const pos = g.node(n.id);
        return pos ? { ...n, position: { x: Math.round(pos.x - 125), y: Math.round(pos.y - 65) } } : n;
      })
    }));
  };

  const onEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      mutateProject((p) => ({
        ...p,
        nodes: p.nodes.map((n) => {
          const matching = deletedEdges.filter((e) => e.source === n.id);
          if (matching.length === 0) return n;
          let nextNodeId = n.nextNodeId;
          let choices = n.choices;
          let conditionBranches = n.conditionBranches;

          for (const edge of matching) {
            if (edge.id.startsWith('e_next_') && n.nextNodeId === edge.target) {
              nextNodeId = undefined;
            } else if (edge.id.startsWith('e_ch_')) {
              choices = choices.map((c) =>
                edge.id.includes(`_${c.id}_`) ? { ...c, targetNodeId: undefined } : c
              );
            } else if (edge.id.startsWith('e_cb_') && conditionBranches) {
              conditionBranches = conditionBranches.map((cb) =>
                edge.id.includes(`_${cb.id}`) ? { ...cb, targetNodeId: undefined } : cb
              );
            }
          }
          return { ...n, nextNodeId, choices, conditionBranches };
        })
      }));
    },
    [mutateProject]
  );

  const selectedNode = project.nodes.find((n) => n.id === selectedNodeId);

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative' }}>
      {/* Main Canvas Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Graph Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            background: 'var(--bg-panel)',
            borderBottom: '1px solid var(--border-subtle)',
            gap: 8,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => addNode('scene')}>
              <Plus size={13} /> {t('addScene')}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => addNode('condition')}>
              <GitBranch size={13} /> {t('addCondition')}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => addNode('ending')}>
              <Flag size={13} /> {t('addEnding')}
            </button>
            <button type="button" className="btn btn-sm" onClick={runAutoLayout}>
              <LayoutGrid size={13} /> {t('autoLayout')}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              style={{ padding: '4px 8px', fontSize: 12 }}
            >
              <option value="all">{t('filterChapter')}</option>
              {project.chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>

            <select
              value={routeFilter}
              onChange={(e) => setRouteFilter(e.target.value)}
              style={{ padding: '4px 8px', fontSize: 12 }}
            >
              <option value="all">{t('filterRoute')}</option>
              {routes.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`btn btn-sm ${showVarsDrawer ? 'btn-primary' : ''}`}
              onClick={() => setShowVarsDrawer((s) => !s)}
            >
              <Variable size={13} /> {t('variablesManager')} ({project.variables.length})
            </button>
          </div>
        </div>

        {/* React Flow Canvas */}
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <ReactFlow
            nodes={rfNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onNodeClick={(_e, n) => setSelectedNodeId(n.id)}
            onNodeDoubleClick={(_e, n) => {
              setSelectedNodeId(n.id);
              setActiveTab('script');
            }}
            onNodeDragStop={onNodeDragStop}
            onConnect={onConnect}
            onEdgesDelete={onEdgesDelete}
            proOptions={{ hideAttribution: true }}
            fitView
          >
            <Background color="#1e293b" gap={20} size={1} />
            <Controls />
            <MiniMap nodeColor="#6366f1" maskColor="rgba(9,12,20,0.7)" />
          </ReactFlow>

          {showVarsDrawer && (
            <div
              className="card"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                width: 360,
                maxHeight: 'calc(100% - 24px)',
                overflowY: 'auto',
                padding: 14,
                zIndex: 20,
                boxShadow: '0 18px 42px rgba(0,0,0,0.65)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: 13 }}>{t('variablesManager')}</strong>
                <button type="button" className="btn btn-sm" onClick={() => setShowVarsDrawer(false)}>
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    placeholder={isRu ? 'имя_переменной' : 'var_name'}
                    value={newVarName}
                    onChange={(e) => setNewVarName(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <select value={newVarType} onChange={(e) => setNewVarType(e.target.value as VarType)}>
                    <option value="boolean">boolean</option>
                    <option value="number">number</option>
                    <option value="string">string</option>
                  </select>
                </div>
                <input
                  placeholder={isRu ? 'Описание (напр. доверие Арии)' : 'Description'}
                  value={newVarDesc}
                  onChange={(e) => setNewVarDesc(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (!newVarName.trim()) return;
                    addVariable({
                      name: newVarName.trim().replace(/\s+/g, '_'),
                      type: newVarType,
                      category: newVarType === 'boolean' ? 'flag' : 'stat',
                      initialValue: newVarType === 'boolean' ? false : newVarType === 'number' ? 0 : '',
                      description: newVarDesc
                    });
                    setNewVarName('');
                    setNewVarDesc('');
                  }}
                >
                  <Plus size={13} /> {t('addVariable')}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {project.variables.map((v) => (
                  <div
                    key={v.id}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <code style={{ color: '#93c5fd', fontWeight: 700 }}>{v.name}</code>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <span className="badge">{v.type}</span>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteVariable(v.id)}>
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{isRu ? 'Старт:' : 'Init:'}</span>
                      {v.type === 'boolean' ? (
                        <select
                          value={String(v.initialValue)}
                          onChange={(e) => updateVariable(v.id, { initialValue: e.target.value === 'true' })}
                          style={{ padding: '2px 6px', fontSize: 11 }}
                        >
                          <option value="false">false</option>
                          <option value="true">true</option>
                        </select>
                      ) : (
                        <input
                          type={v.type === 'number' ? 'number' : 'text'}
                          value={String(v.initialValue)}
                          onChange={(e) =>
                            updateVariable(v.id, {
                              initialValue: v.type === 'number' ? Number(e.target.value) : e.target.value
                            })
                          }
                          style={{ width: 80, padding: '2px 6px', fontSize: 11 }}
                        />
                      )}
                    </div>
                    {v.description && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{v.description}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Node Inspector */}
      {selectedNode && (
        <aside
          style={{
            width: 315,
            minWidth: 315,
            background: 'var(--bg-panel)',
            borderLeft: '1px solid var(--border-subtle)',
            padding: 14,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 13 }}>{t('sceneProperties')}</strong>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="btn btn-sm"
                title={t('duplicateNode')}
                onClick={() => duplicateNode(selectedNode.id)}
              >
                <Copy size={12} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                title={t('deleteNode')}
                onClick={() => deleteNode(selectedNode.id)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setActiveTab('script')}
            >
              <Sparkles size={13} /> {t('openInScript')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => jumpToPlaytest(selectedNode.id)}
            >
              <Play size={13} /> {t('testFromHere')}
            </button>
          </div>

          {project.startNodeId !== selectedNode.id && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => mutateProject((p) => ({ ...p, startNodeId: selectedNode.id }))}
            >
              <Flag size={12} /> {t('setStartNode')}
            </button>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('nodeTitle')}</span>
            <input
              value={selectedNode.title}
              onChange={(e) => updateNode(selectedNode.id, { title: e.target.value })}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('nodeSummary')}</span>
            <textarea
              rows={2}
              value={selectedNode.summary}
              onChange={(e) => updateNode(selectedNode.id, { summary: e.target.value })}
            />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('chapter')}</span>
              <select
                value={selectedNode.chapterId}
                onChange={(e) => updateNode(selectedNode.id, { chapterId: e.target.value })}
              >
                {project.chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('routeTag')}</span>
              <input
                value={selectedNode.routeTag}
                onChange={(e) => updateNode(selectedNode.id, { routeTag: e.target.value })}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('status')}</span>
              <select
                value={selectedNode.status}
                onChange={(e) => updateNode(selectedNode.id, { status: e.target.value as NodeStatus })}
              >
                <option value="outline">outline</option>
                <option value="draft">draft</option>
                <option value="writing">writing</option>
                <option value="editing">editing</option>
                <option value="polished">polished</option>
              </select>
            </label>

            {selectedNode.kind === 'ending' && (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('endingKind')}</span>
                <select
                  value={selectedNode.endingKind || 'neutral'}
                  onChange={(e) => updateNode(selectedNode.id, { endingKind: e.target.value as EndingKind })}
                >
                  <option value="true">true</option>
                  <option value="good">good</option>
                  <option value="neutral">neutral</option>
                  <option value="bad">bad</option>
                  <option value="secret">secret</option>
                </select>
              </label>
            )}
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('defaultBg')}</span>
            <select
              value={selectedNode.defaultBgAssetId || ''}
              onChange={(e) => updateNode(selectedNode.id, { defaultBgAssetId: e.target.value || undefined })}
            >
              <option value="">—</option>
              {project.assets
                .filter((a) => a.kind === 'bg' || a.kind === 'cg')
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t('defaultBgm')}</span>
            <select
              value={selectedNode.defaultBgmAssetId || ''}
              onChange={(e) => updateNode(selectedNode.id, { defaultBgmAssetId: e.target.value || undefined })}
            >
              <option value="">—</option>
              {project.assets
                .filter((a) => a.kind === 'bgm')
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>

          {/* Condition Branches Editor if condition node */}
          {selectedNode.kind === 'condition' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 12 }}>{isRu ? 'Ветви условий' : 'Condition Branches'}</strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    updateNode(selectedNode.id, {
                      conditionBranches: [
                        ...(selectedNode.conditionBranches || []),
                        { id: uid('cb'), label: isRu ? 'Условие' : 'Branch' }
                      ]
                    })
                  }
                >
                  <Plus size={12} />
                </button>
              </div>
              {(selectedNode.conditionBranches || []).map((cb) => (
                <div key={cb.id} className="card" style={{ padding: 8, background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      value={cb.label}
                      onChange={(e) =>
                        updateNode(selectedNode.id, {
                          conditionBranches: (selectedNode.conditionBranches || []).map((x) =>
                            x.id === cb.id ? { ...x, label: e.target.value } : x
                          )
                        })
                      }
                      style={{ flex: 1, fontSize: 12 }}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() =>
                        updateNode(selectedNode.id, {
                          conditionBranches: (selectedNode.conditionBranches || []).filter((x) => x.id !== cb.id)
                        })
                      }
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <select
                    value={cb.targetNodeId || ''}
                    onChange={(e) =>
                      updateNode(selectedNode.id, {
                        conditionBranches: (selectedNode.conditionBranches || []).map((x) =>
                          x.id === cb.id ? { ...x, targetNodeId: e.target.value || undefined } : x
                        )
                      })
                    }
                    style={{ fontSize: 12 }}
                  >
                    <option value="">{isRu ? '— Целевая сцена —' : '— Target scene —'}</option>
                    {project.nodes
                      .filter((n) => n.id !== selectedNode.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.title}
                        </option>
                      ))}
                  </select>
                  <ConditionBuilder
                    condition={cb.condition}
                    variables={project.variables}
                    lang={uiLang}
                    onChange={(nextCond) =>
                      updateNode(selectedNode.id, {
                        conditionBranches: (selectedNode.conditionBranches || []).map((x) =>
                          x.id === cb.id ? { ...x, condition: nextCond } : x
                        )
                      })
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {/* Linear next scene */}
          {selectedNode.kind !== 'ending' && selectedNode.choices.length === 0 && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                {selectedNode.kind === 'condition'
                  ? isRu ? 'Иначе (fallback) →' : 'Else fallback →'
                  : t('nextSceneLinear')}
              </span>
              <select
                value={selectedNode.nextNodeId || ''}
                onChange={(e) => updateNode(selectedNode.id, { nextNodeId: e.target.value || undefined })}
              >
                <option value="">—</option>
                {project.nodes
                  .filter((n) => n.id !== selectedNode.id)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </aside>
      )}
    </div>
  );
};
