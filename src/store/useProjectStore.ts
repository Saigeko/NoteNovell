import { create } from 'zustand';
import {
  AppLanguage,
  AssetItem,
  Chapter,
  Character,
  LoreEntry,
  NovelProject,
  Relationship,
  StoryNode,
  StoryVariable,
  TimelineEvent,
  WorkspaceTab
} from '../types/project';
import { createDemoProject, createEmptyProject } from '../data/demoProject';
import { syncLocalizationTable } from '../engine/exporters';
import { uid } from '../utils/id';

const MAX_HISTORY = 40;

interface ProjectStore {
  uiLang: AppLanguage;
  activeTab: WorkspaceTab;
  showWelcome: boolean;
  zenMode: boolean;
  searchOpen: boolean;
  settingsOpen: boolean;
  aboutOpen: boolean;
  guideOpen: boolean;
  tourActive: boolean;
  tourStepIndex: number;

  project: NovelProject;
  currentFilePath: string | null;
  isDirty: boolean;
  selectedNodeId: string;
  selectedBlockId: string | null;
  playtestStartNodeId: string | null;
  playtestJumpSeq: number;

  historyPast: NovelProject[];
  historyFuture: NovelProject[];

  setUiLang: (lang: AppLanguage) => void;
  setActiveTab: (tab: WorkspaceTab) => void;
  setShowWelcome: (show: boolean) => void;
  setZenMode: (zen: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  setGuideOpen: (open: boolean) => void;
  startTour: () => void;
  finishTour: () => void;
  setTourStepIndex: (idx: number) => void;
  setSelectedNodeId: (nodeId: string) => void;
  setSelectedBlockId: (blockId: string | null) => void;
  jumpToPlaytest: (nodeId: string) => void;

  loadProject: (project: NovelProject, filePath?: string | null) => void;
  createNewProject: (variant: 'empty' | 'vn' | 'mystery') => void;
  openDemoProject: () => void;
  markSaved: (filePath: string) => void;

  mutateProject: (updater: (draft: NovelProject) => NovelProject, recordHistory?: boolean) => void;
  undo: () => void;
  redo: () => void;

  // Convenience actions
  addNode: (kind: StoryNode['kind'], position?: { x: number; y: number }, chapterId?: string) => string;
  updateNode: (nodeId: string, patch: Partial<StoryNode>) => void;
  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string) => string | null;

  addChapter: (title: string) => string;
  updateChapter: (chapterId: string, patch: Partial<Chapter>) => void;

  addVariable: (variable: Omit<StoryVariable, 'id'>) => void;
  updateVariable: (id: string, patch: Partial<StoryVariable>) => void;
  deleteVariable: (id: string) => void;

  addCharacter: (char: Omit<Character, 'id'>) => string;
  updateCharacter: (id: string, patch: Partial<Character>) => void;
  deleteCharacter: (id: string) => void;

  addRelationship: (rel: Omit<Relationship, 'id'>) => void;
  updateRelationship: (id: string, patch: Partial<Relationship>) => void;
  deleteRelationship: (id: string) => void;

  addAsset: (asset: Omit<AssetItem, 'id'>) => string;
  updateAsset: (id: string, patch: Partial<AssetItem>) => void;
  deleteAsset: (id: string) => void;

  addLore: (entry: Omit<LoreEntry, 'id'>) => string;
  updateLore: (id: string, patch: Partial<LoreEntry>) => void;
  deleteLore: (id: string) => void;

  addTimelineEvent: (ev: Omit<TimelineEvent, 'id'>) => void;
  updateTimelineEvent: (id: string, patch: Partial<TimelineEvent>) => void;
  deleteTimelineEvent: (id: string) => void;

  syncLocalization: () => void;
  updateTranslation: (key: string, lang: string, text: string) => void;
}

const initialDemo = createDemoProject();

export const useProjectStore = create<ProjectStore>((set, get) => ({
  uiLang: 'ru',
  activeTab: 'graph',
  showWelcome: true,
  zenMode: false,
  searchOpen: false,
  settingsOpen: false,
  aboutOpen: false,
  guideOpen: false,
  tourActive: false,
  tourStepIndex: 0,

  project: initialDemo,
  currentFilePath: null,
  isDirty: false,
  selectedNodeId: initialDemo.startNodeId,
  selectedBlockId: initialDemo.nodes[0]?.blocks[0]?.id ?? null,
  playtestStartNodeId: null,
  playtestJumpSeq: 0,

  historyPast: [],
  historyFuture: [],

  setUiLang: (uiLang) => set({ uiLang }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setShowWelcome: (showWelcome) => {
    const shouldStartTour =
      !showWelcome &&
      typeof window !== 'undefined' &&
      !window.localStorage.getItem('notenovell_tour_done');
    set(
      shouldStartTour
        ? { showWelcome, tourActive: true, tourStepIndex: 0, activeTab: 'graph' }
        : { showWelcome }
    );
  },
  setZenMode: (zenMode) => set({ zenMode }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setAboutOpen: (aboutOpen) => set({ aboutOpen }),
  setGuideOpen: (guideOpen) => set({ guideOpen }),
  startTour: () => set({ tourActive: true, tourStepIndex: 0, activeTab: 'graph', showWelcome: false }),
  finishTour: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('notenovell_tour_done', '1');
    }
    set({ tourActive: false });
  },
  setTourStepIndex: (tourStepIndex) => set({ tourStepIndex }),

  setSelectedNodeId: (nodeId) => {
    const node = get().project.nodes.find((n) => n.id === nodeId);
    set({
      selectedNodeId: nodeId,
      selectedBlockId: node?.blocks[0]?.id ?? null
    });
  },
  setSelectedBlockId: (selectedBlockId) => set({ selectedBlockId }),

  jumpToPlaytest: (nodeId) =>
    set((s) => ({
      playtestStartNodeId: nodeId,
      playtestJumpSeq: s.playtestJumpSeq + 1,
      activeTab: 'playtest'
    })),

  loadProject: (project, filePath = null) => {
    const shouldStartTour =
      typeof window !== 'undefined' && !window.localStorage.getItem('notenovell_tour_done');
    set({
      project,
      currentFilePath: filePath,
      isDirty: false,
      showWelcome: false,
      tourActive: shouldStartTour,
      tourStepIndex: 0,
      activeTab: shouldStartTour ? 'graph' : get().activeTab,
      selectedNodeId: project.startNodeId || project.nodes[0]?.id || '',
      selectedBlockId: project.nodes[0]?.blocks[0]?.id ?? null,
      historyPast: [],
      historyFuture: []
    });
  },

  createNewProject: (variant) => {
    const p = createEmptyProject(get().uiLang, variant);
    get().loadProject(p, null);
  },

  openDemoProject: () => {
    const demo = createDemoProject();
    get().loadProject(demo, null);
  },

  markSaved: (filePath) =>
    set({
      currentFilePath: filePath,
      isDirty: false
    }),

  mutateProject: (updater, recordHistory = true) => {
    const current = get().project;
    const nextRaw = updater(current);
    const next: NovelProject = {
      ...nextRaw,
      updatedAt: new Date().toISOString()
    };
    if (recordHistory) {
      const past = [...get().historyPast, current].slice(-MAX_HISTORY);
      set({ project: next, isDirty: true, historyPast: past, historyFuture: [] });
    } else {
      set({ project: next, isDirty: true });
    }
  },

  undo: () => {
    const { historyPast, project, historyFuture } = get();
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    set({
      project: previous,
      historyPast: historyPast.slice(0, -1),
      historyFuture: [project, ...historyFuture].slice(0, MAX_HISTORY),
      isDirty: true
    });
  },

  redo: () => {
    const { historyPast, project, historyFuture } = get();
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    set({
      project: next,
      historyPast: [...historyPast, project].slice(-MAX_HISTORY),
      historyFuture: historyFuture.slice(1),
      isDirty: true
    });
  },

  addNode: (kind, position, chapterId) => {
    const id = uid('node');
    const isRu = get().uiLang === 'ru';
    const existingCount = get().project.nodes.length + 1;
    const titlePrefix = String(existingCount).padStart(2, '0');
    const defaultTitle =
      kind === 'ending'
        ? `${titlePrefix}. ${isRu ? 'Новая концовка' : 'New Ending'}`
        : kind === 'condition'
          ? `${titlePrefix}. ${isRu ? 'Проверка условий' : 'Condition Branch'}`
          : `${titlePrefix}. ${isRu ? 'Новая сцена' : 'New Scene'}`;

    const firstCh = chapterId || get().project.chapters[0]?.id || 'ch_1';
    const pos = position || {
      x: 160 + (existingCount % 4) * 320,
      y: 120 + Math.floor(existingCount / 4) * 200
    };

    const newNode: StoryNode = {
      id,
      title: defaultTitle,
      kind,
      chapterId: firstCh,
      routeTag: 'Main',
      status: 'draft',
      endingKind: kind === 'ending' ? 'neutral' : undefined,
      position: pos,
      summary: '',
      blocks:
        kind === 'scene'
          ? [{ id: uid('blk'), kind: 'narration', text: '' }]
          : [],
      choices: [],
      conditionBranches:
        kind === 'condition'
          ? [{ id: uid('cb'), label: isRu ? 'Ветка А' : 'Branch A' }]
          : undefined
    };

    get().mutateProject((p) => ({
      ...p,
      nodes: [...p.nodes, newNode]
    }));
    set({ selectedNodeId: id, selectedBlockId: newNode.blocks[0]?.id ?? null });
    return id;
  },

  updateNode: (nodeId, patch) =>
    get().mutateProject((p) => ({
      ...p,
      nodes: p.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n))
    })),

  deleteNode: (nodeId) =>
    get().mutateProject((p) => {
      const remaining = p.nodes
        .filter((n) => n.id !== nodeId)
        .map((n) => ({
          ...n,
          nextNodeId: n.nextNodeId === nodeId ? undefined : n.nextNodeId,
          choices: n.choices.map((c) => (c.targetNodeId === nodeId ? { ...c, targetNodeId: undefined } : c)),
          conditionBranches: n.conditionBranches?.map((cb) =>
            cb.targetNodeId === nodeId ? { ...cb, targetNodeId: undefined } : cb
          )
        }));
      return {
        ...p,
        startNodeId: p.startNodeId === nodeId ? remaining[0]?.id || '' : p.startNodeId,
        nodes: remaining
      };
    }),

  duplicateNode: (nodeId) => {
    const src = get().project.nodes.find((n) => n.id === nodeId);
    if (!src) return null;
    const newId = uid('node');
    const copy: StoryNode = {
      ...JSON.parse(JSON.stringify(src)),
      id: newId,
      title: `${src.title} (Copy)`,
      position: { x: src.position.x + 45, y: src.position.y + 45 }
    };
    copy.blocks = copy.blocks.map((b) => ({ ...b, id: uid('blk') }));
    copy.choices = copy.choices.map((c) => ({ ...c, id: uid('ch') }));
    get().mutateProject((p) => ({ ...p, nodes: [...p.nodes, copy] }));
    set({ selectedNodeId: newId });
    return newId;
  },

  addChapter: (title) => {
    const id = uid('ch');
    const palette = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6'];
    get().mutateProject((p) => ({
      ...p,
      chapters: [
        ...p.chapters,
        {
          id,
          title,
          color: palette[p.chapters.length % palette.length],
          order: p.chapters.length + 1,
          summary: ''
        }
      ]
    }));
    return id;
  },

  updateChapter: (chapterId, patch) =>
    get().mutateProject((p) => ({
      ...p,
      chapters: p.chapters.map((c) => (c.id === chapterId ? { ...c, ...patch } : c))
    })),

  addVariable: (variable) =>
    get().mutateProject((p) => ({
      ...p,
      variables: [...p.variables, { ...variable, id: uid('var') }]
    })),

  updateVariable: (id, patch) =>
    get().mutateProject((p) => ({
      ...p,
      variables: p.variables.map((v) => (v.id === id ? { ...v, ...patch } : v))
    })),

  deleteVariable: (id) =>
    get().mutateProject((p) => ({
      ...p,
      variables: p.variables.filter((v) => v.id !== id)
    })),

  addCharacter: (char) => {
    const id = uid('char');
    get().mutateProject((p) => ({
      ...p,
      characters: [...p.characters, { ...char, id }]
    }));
    return id;
  },

  updateCharacter: (id, patch) =>
    get().mutateProject((p) => ({
      ...p,
      characters: p.characters.map((c) => (c.id === id ? { ...c, ...patch } : c))
    })),

  deleteCharacter: (id) =>
    get().mutateProject((p) => ({
      ...p,
      characters: p.characters.filter((c) => c.id !== id),
      relationships: p.relationships.filter((r) => r.fromCharId !== id && r.toCharId !== id)
    })),

  addRelationship: (rel) =>
    get().mutateProject((p) => ({
      ...p,
      relationships: [...p.relationships, { ...rel, id: uid('rel') }]
    })),

  updateRelationship: (id, patch) =>
    get().mutateProject((p) => ({
      ...p,
      relationships: p.relationships.map((r) => (r.id === id ? { ...r, ...patch } : r))
    })),

  deleteRelationship: (id) =>
    get().mutateProject((p) => ({
      ...p,
      relationships: p.relationships.filter((r) => r.id !== id)
    })),

  addAsset: (asset) => {
    const id = uid('asset');
    get().mutateProject((p) => ({
      ...p,
      assets: [...p.assets, { ...asset, id }]
    }));
    return id;
  },

  updateAsset: (id, patch) =>
    get().mutateProject((p) => ({
      ...p,
      assets: p.assets.map((a) => (a.id === id ? { ...a, ...patch } : a))
    })),

  deleteAsset: (id) =>
    get().mutateProject((p) => ({
      ...p,
      assets: p.assets.filter((a) => a.id !== id)
    })),

  addLore: (entry) => {
    const id = uid('lore');
    get().mutateProject((p) => ({
      ...p,
      lore: [...p.lore, { ...entry, id }]
    }));
    return id;
  },

  updateLore: (id, patch) =>
    get().mutateProject((p) => ({
      ...p,
      lore: p.lore.map((l) => (l.id === id ? { ...l, ...patch } : l))
    })),

  deleteLore: (id) =>
    get().mutateProject((p) => ({
      ...p,
      lore: p.lore.filter((l) => l.id !== id)
    })),

  addTimelineEvent: (ev) =>
    get().mutateProject((p) => ({
      ...p,
      timeline: [...p.timeline, { ...ev, id: uid('tl') }]
    })),

  updateTimelineEvent: (id, patch) =>
    get().mutateProject((p) => ({
      ...p,
      timeline: p.timeline.map((e) => (e.id === id ? { ...e, ...patch } : e))
    })),

  deleteTimelineEvent: (id) =>
    get().mutateProject((p) => ({
      ...p,
      timeline: p.timeline.filter((e) => e.id !== id)
    })),

  syncLocalization: () =>
    get().mutateProject((p) => ({
      ...p,
      localization: syncLocalizationTable(p)
    })),

  updateTranslation: (key, lang, text) =>
    get().mutateProject((p) => {
      const entry = p.localization[key];
      if (!entry) return p;
      return {
        ...p,
        localization: {
          ...p.localization,
          [key]: {
            ...entry,
            translations: {
              ...entry.translations,
              [lang]: {
                text,
                sourceHash: entry.sourceHash,
                status: text.trim() ? 'done' : 'untranslated'
              }
            }
          }
        }
      };
    })
}));
