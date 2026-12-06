import { NovelProject, StoryNode } from '../types/project';
import { getOutgoingNodeIds } from './linter';

export interface RouteBreakdown {
  routeTag: string;
  sceneCount: number;
  wordCount: number;
  choiceCount: number;
}

export interface CharacterMetric {
  characterId: string;
  name: string;
  color: string;
  lineCount: number;
  wordCount: number;
}

export interface ProjectAnalytics {
  totalScenes: number;
  totalEndings: number;
  totalChoices: number;
  totalWords: number;
  dialogueWords: number;
  narrationWords: number;
  dialogueRatioPct: number;
  minPlaythroughWords: number;
  maxPlaythroughWords: number;
  avgPlaythroughWords: number;
  minReadingMinutes: number;
  maxReadingMinutes: number;
  routeBreakdown: RouteBreakdown[];
  characterMetrics: CharacterMetric[];
  assetReadinessPct: number;
  assetCounts: { ready: number; wip: number; sketch: number; placeholder: number; planned: number; total: number };
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function nodeWordCount(node: StoryNode): { total: number; dialogue: number; narration: number } {
  let dialogue = 0;
  let narration = 0;
  for (const blk of node.blocks) {
    if (blk.kind === 'dialogue') dialogue += countWords(blk.text);
    else if (blk.kind === 'narration') narration += countWords(blk.text);
  }
  let choicesWords = 0;
  for (const ch of node.choices) choicesWords += countWords(ch.text);
  return {
    total: dialogue + narration + choicesWords,
    dialogue: dialogue + choicesWords,
    narration
  };
}

export function analyzeProject(project: NovelProject): ProjectAnalytics {
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const charMap = new Map(project.characters.map((c) => [c.id, c]));

  let totalWords = 0;
  let dialogueWords = 0;
  let narrationWords = 0;
  let totalChoices = 0;
  let totalEndings = 0;

  const routeMap = new Map<string, RouteBreakdown>();
  const charMetricMap = new Map<string, CharacterMetric>();

  for (const ch of project.characters) {
    charMetricMap.set(ch.id, {
      characterId: ch.id,
      name: ch.name,
      color: ch.color,
      lineCount: 0,
      wordCount: 0
    });
  }

  for (const node of project.nodes) {
    if (node.kind === 'ending') totalEndings++;
    totalChoices += node.choices.length;

    const nw = nodeWordCount(node);
    totalWords += nw.total;
    dialogueWords += nw.dialogue;
    narrationWords += nw.narration;

    const routeKey = node.routeTag || 'Main';
    const existingRoute = routeMap.get(routeKey) || {
      routeTag: routeKey,
      sceneCount: 0,
      wordCount: 0,
      choiceCount: 0
    };
    existingRoute.sceneCount += 1;
    existingRoute.wordCount += nw.total;
    existingRoute.choiceCount += node.choices.length;
    routeMap.set(routeKey, existingRoute);

    for (const blk of node.blocks) {
      if (blk.kind === 'dialogue' && blk.speakerId && charMap.has(blk.speakerId)) {
        const cm = charMetricMap.get(blk.speakerId)!;
        cm.lineCount += 1;
        cm.wordCount += countWords(blk.text);
      }
    }
  }

  // Enumerate acyclic paths from startNodeId (bounded to avoid combinatorial explosion)
  const pathWordCounts: number[] = [];
  const MAX_PATHS = 250;

  if (project.startNodeId && nodeMap.has(project.startNodeId)) {
    const dfs = (nodeId: string, visited: Set<string>, wordsSoFar: number) => {
      if (pathWordCounts.length >= MAX_PATHS) return;
      const node = nodeMap.get(nodeId);
      if (!node) return;

      const nextWords = wordsSoFar + nodeWordCount(node).total;
      const outgoing = getOutgoingNodeIds(node).filter((id) => nodeMap.has(id) && !visited.has(id));

      if (node.kind === 'ending' || outgoing.length === 0) {
        pathWordCounts.push(nextWords);
        return;
      }

      const nextVisited = new Set(visited);
      nextVisited.add(nodeId);
      for (const nextId of outgoing) {
        dfs(nextId, nextVisited, nextWords);
      }
    };

    dfs(project.startNodeId, new Set<string>(), 0);
  }

  const minPlaythroughWords = pathWordCounts.length > 0 ? Math.min(...pathWordCounts) : 0;
  const maxPlaythroughWords = pathWordCounts.length > 0 ? Math.max(...pathWordCounts) : 0;
  const avgPlaythroughWords =
    pathWordCounts.length > 0
      ? Math.round(pathWordCounts.reduce((a, b) => a + b, 0) / pathWordCounts.length)
      : 0;

  const wpm = Math.max(60, project.settings.wordsPerMinute || 180);
  const minReadingMinutes = Math.max(1, Math.round(minPlaythroughWords / wpm));
  const maxReadingMinutes = Math.max(1, Math.round(maxPlaythroughWords / wpm));

  const dialogueRatioPct = totalWords > 0 ? Math.round((dialogueWords / totalWords) * 100) : 0;

  const assetCounts = { ready: 0, wip: 0, sketch: 0, placeholder: 0, planned: 0, total: project.assets.length };
  for (const a of project.assets) {
    assetCounts[a.status] += 1;
  }
  const assetReadinessPct =
    assetCounts.total > 0 ? Math.round((assetCounts.ready / assetCounts.total) * 100) : 100;

  return {
    totalScenes: project.nodes.length,
    totalEndings,
    totalChoices,
    totalWords,
    dialogueWords,
    narrationWords,
    dialogueRatioPct,
    minPlaythroughWords,
    maxPlaythroughWords,
    avgPlaythroughWords,
    minReadingMinutes,
    maxReadingMinutes,
    routeBreakdown: Array.from(routeMap.values()).sort((a, b) => b.wordCount - a.wordCount),
    characterMetrics: Array.from(charMetricMap.values()).sort((a, b) => b.wordCount - a.wordCount),
    assetReadinessPct,
    assetCounts
  };
}
