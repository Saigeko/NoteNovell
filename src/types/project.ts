export type AppLanguage = 'ru' | 'en';

export type WorkspaceTab =
  | 'graph'
  | 'script'
  | 'playtest'
  | 'linter'
  | 'characters'
  | 'lore'
  | 'assets'
  | 'analytics'
  | 'localization'
  | 'export';

export type NodeKind = 'scene' | 'condition' | 'ending' | 'hub';
export type NodeStatus = 'outline' | 'draft' | 'writing' | 'editing' | 'polished';
export type EndingKind = 'good' | 'bad' | 'true' | 'neutral' | 'secret';

export type BlockKind = 'dialogue' | 'narration' | 'stage' | 'audio' | 'set_var' | 'comment';
export type StageSlot = 'left' | 'center' | 'right' | 'hide';

export type VarType = 'boolean' | 'number' | 'string';
export type VarCategory = 'flag' | 'affection' | 'inventory' | 'stat';
export type VarOperator = 'set' | 'add' | 'sub' | 'toggle';

export type CompareOp = '==' | '!=' | '>' | '>=' | '<' | '<=';

export interface ConditionClause {
  id: string;
  variableId: string;
  operator: CompareOp;
  value: string | number | boolean;
}

export interface ConditionExpression {
  mode: 'all' | 'any'; // AND / OR
  clauses: ConditionClause[];
}

export interface VariableMutation {
  id: string;
  variableId: string;
  operator: VarOperator;
  value: string | number | boolean;
}

export interface StoryVariable {
  id: string;
  name: string;
  type: VarType;
  category: VarCategory;
  initialValue: string | number | boolean;
  description: string;
}

export interface DialogueBlock {
  id: string;
  kind: BlockKind;
  speakerId?: string;
  expressionId?: string;
  slot?: StageSlot;
  text: string;
  bgAssetId?: string;
  bgmAssetId?: string;
  sfxAssetId?: string;
  transition?: string;
  voiceCue?: string;
  textSpeed?: 'normal' | 'slow' | 'fast' | 'instant';
  condition?: ConditionExpression;
  mutations?: VariableMutation[];
  notes?: string;
}

export interface ChoiceOption {
  id: string;
  text: string;
  targetNodeId?: string;
  condition?: ConditionExpression;
  effects: VariableMutation[];
  choiceTag?: 'normal' | 'flirt' | 'clue' | 'risk' | 'key';
  onceOnly?: boolean;
}

export interface ConditionBranch {
  id: string;
  label: string;
  condition?: ConditionExpression;
  targetNodeId?: string;
}

export interface StoryNode {
  id: string;
  title: string;
  kind: NodeKind;
  chapterId: string;
  routeTag: string;
  status: NodeStatus;
  endingKind?: EndingKind;
  position: { x: number; y: number };
  summary: string;
  defaultBgAssetId?: string;
  defaultBgmAssetId?: string;
  blocks: DialogueBlock[];
  choices: ChoiceOption[];
  conditionBranches?: ConditionBranch[];
  nextNodeId?: string;
}

export interface Chapter {
  id: string;
  title: string;
  color: string;
  order: number;
  summary: string;
}

export type AssetStatus = 'planned' | 'sketch' | 'placeholder' | 'wip' | 'ready';
export type AssetKind = 'bg' | 'cg' | 'bgm' | 'sfx' | 'sprite' | 'ui';

export interface AssetItem {
  id: string;
  name: string;
  codeTag: string;
  kind: AssetKind;
  status: AssetStatus;
  filePath?: string;
  dataUrl?: string;
  colorPreview?: string;
  owner?: string;
  notes: string;
}

export interface CharacterExpression {
  id: string;
  name: string;
  codeTag: string;
  status: AssetStatus;
  filePath?: string;
  dataUrl?: string;
  moodColor: string;
}

export type CharacterRole = 'protagonist' | 'love_interest' | 'antagonist' | 'supporting' | 'narrator';

export interface Character {
  id: string;
  name: string;
  shortTag: string;
  role: CharacterRole;
  color: string;
  archetype: string;
  voiceNotes: string;
  bio: string;
  arcSummary: string;
  expressions: CharacterExpression[];
}

export interface Relationship {
  id: string;
  fromCharId: string;
  toCharId: string;
  label: string;
  affinityDefault: number;
  linkedVarId?: string;
  notes: string;
}

export type LoreCategory = 'world' | 'location' | 'faction' | 'item' | 'rule' | 'mystery';

export interface LoreEntry {
  id: string;
  title: string;
  category: LoreCategory;
  tags: string[];
  summary: string;
  playerKnowledge: string;
  authorSecret: string;
  unlockVarId?: string;
}

export interface TimelineEvent {
  id: string;
  title: string;
  track: string;
  dateLabel: string;
  orderIndex: number;
  summary: string;
  linkedNodeId?: string;
  involvedCharIds: string[];
  status: NodeStatus;
}

export interface TranslationEntry {
  key: string; // e.g. node:<nodeId>:block:<blockId> or node:<nodeId>:choice:<choiceId>
  context: string;
  sourceText: string;
  sourceHash: string;
  translations: Record<string, { text: string; sourceHash: string; status: 'done' | 'needs_update' | 'untranslated' }>;
}

export interface ProjectSettings {
  title: string;
  author: string;
  genre: string;
  targetEngine: 'renpy' | 'ink' | 'yarn' | 'godot' | 'universal';
  baseLanguage: string;
  languages: string[];
  textboxMaxChars: number;
  textboxMaxLines: number;
  wordsPerMinute: number;
}

export interface NovelProject {
  version: number;
  id: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  startNodeId: string;
  chapters: Chapter[];
  nodes: StoryNode[];
  variables: StoryVariable[];
  characters: Character[];
  relationships: Relationship[];
  assets: AssetItem[];
  lore: LoreEntry[];
  timeline: TimelineEvent[];
  localization: Record<string, TranslationEntry>;
}

export type LintSeverity = 'error' | 'warning' | 'info';

export interface LintIssue {
  id: string;
  severity: LintSeverity;
  code:
    | 'UNREACHABLE_NODE'
    | 'DEAD_END'
    | 'MISSING_TARGET'
    | 'UNKNOWN_VARIABLE'
    | 'IMPOSSIBLE_CONDITION'
    | 'TEXTBOX_OVERFLOW'
    | 'MISSING_ASSET'
    | 'UNTRANSLATED_TEXT'
    | 'ORPHAN_START'
    | 'EMPTY_SCENE'
    | 'DUPLICATE_IDENTIFIER';
  nodeId?: string;
  blockId?: string;
  choiceId?: string;
  variableId?: string;
  assetId?: string;
  message: string;
  detail: string;
}
