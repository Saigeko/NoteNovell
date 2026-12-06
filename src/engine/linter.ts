import {
  AppLanguage,
  ConditionClause,
  ConditionExpression,
  LintIssue,
  NovelProject,
  StoryNode,
  VariableMutation
} from '../types/project';
import { hashText } from '../utils/id';

export function getOutgoingNodeIds(node: StoryNode): string[] {
  const targets = new Set<string>();
  if (node.nextNodeId) targets.add(node.nextNodeId);
  for (const ch of node.choices) {
    if (ch.targetNodeId) targets.add(ch.targetNodeId);
  }
  for (const cb of node.conditionBranches || []) {
    if (cb.targetNodeId) targets.add(cb.targetNodeId);
  }
  return Array.from(targets);
}

function collectMutationsInProject(project: NovelProject): Map<string, VariableMutation[]> {
  const byVar = new Map<string, VariableMutation[]>();
  const push = (m: VariableMutation) => {
    const arr = byVar.get(m.variableId) || [];
    arr.push(m);
    byVar.set(m.variableId, arr);
  };

  for (const node of project.nodes) {
    for (const blk of node.blocks) {
      for (const m of blk.mutations || []) push(m);
    }
    for (const ch of node.choices) {
      for (const m of ch.effects) push(m);
    }
  }
  return byVar;
}

function isClausePotentiallySatisfiable(
  clause: ConditionClause,
  project: NovelProject,
  mutationsByVar: Map<string, VariableMutation[]>
): boolean {
  const variable = project.variables.find((v) => v.id === clause.variableId);
  if (!variable) return false;

  const init = variable.initialValue;
  const muts = mutationsByVar.get(variable.id) || [];

  if (variable.type === 'boolean') {
    const targetBool = clause.value === true || clause.value === 'true';
    const wantTrue = clause.operator === '==' ? targetBool : !targetBool;
    if (Boolean(init) === wantTrue) return true;
    return muts.some((m) => {
      if (m.operator === 'toggle') return true;
      return Boolean(m.value === true || m.value === 'true') === wantTrue;
    });
  }

  if (variable.type === 'number') {
    const initNum = Number(init);
    const targetNum = Number(clause.value);
    const check = (val: number) => {
      switch (clause.operator) {
        case '==': return val === targetNum;
        case '!=': return val !== targetNum;
        case '>': return val > targetNum;
        case '>=': return val >= targetNum;
        case '<': return val < targetNum;
        case '<=': return val <= targetNum;
      }
    };
    if (check(initNum)) return true;
    if (muts.length === 0) return false;
    const canIncrease = muts.some((m) => (m.operator === 'add' && Number(m.value) > 0) || (m.operator === 'set' && check(Number(m.value))));
    const canDecrease = muts.some((m) => (m.operator === 'sub' && Number(m.value) > 0) || (m.operator === 'set' && check(Number(m.value))));
    if (clause.operator === '>' || clause.operator === '>=') return canIncrease;
    if (clause.operator === '<' || clause.operator === '<=') return canDecrease;
    return muts.length > 0;
  }

  return true;
}

function checkConditionIssues(
  cond: ConditionExpression | undefined,
  nodeId: string,
  contextLabel: string,
  project: NovelProject,
  mutationsByVar: Map<string, VariableMutation[]>,
  issues: LintIssue[],
  isRu: boolean,
  choiceId?: string
) {
  if (!cond || cond.clauses.length === 0) return;
  const varIds = new Set(project.variables.map((v) => v.id));

  for (const clause of cond.clauses) {
    if (!varIds.has(clause.variableId)) {
      issues.push({
        id: `unknown_var_${nodeId}_${clause.id}`,
        severity: 'error',
        code: 'UNKNOWN_VARIABLE',
        nodeId,
        choiceId,
        variableId: clause.variableId,
        message: isRu
          ? `Неизвестная переменная в условии (${contextLabel})`
          : `Unknown variable in condition (${contextLabel})`,
        detail: isRu
          ? `Переменная с ID "${clause.variableId}" удалена или не объявлена.`
          : `Variable ID "${clause.variableId}" does not exist in project variables.`
      });
      continue;
    }

    if (!isClausePotentiallySatisfiable(clause, project, mutationsByVar)) {
      const varName = project.variables.find((v) => v.id === clause.variableId)?.name ?? clause.variableId;
      issues.push({
        id: `impossible_cond_${nodeId}_${clause.id}`,
        severity: 'warning',
        code: 'IMPOSSIBLE_CONDITION',
        nodeId,
        choiceId,
        variableId: clause.variableId,
        message: isRu
          ? `Условие "${varName} ${clause.operator} ${String(clause.value)}" никогда не станет истинным`
          : `Condition "${varName} ${clause.operator} ${String(clause.value)}" can never become true`,
        detail: isRu
          ? `Начальное значение не подходит, и ни одна сцена или выбор не изменяют "${varName}" нужным образом.`
          : `Initial value does not match and no block/choice mutates "${varName}" toward this condition.`
      });
    }
  }
}

export function lintProject(project: NovelProject, lang: AppLanguage = 'ru'): LintIssue[] {
  const isRu = lang === 'ru';
  const issues: LintIssue[] = [];
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const assetIds = new Set(project.assets.map((a) => a.id));
  const mutationsByVar = collectMutationsInProject(project);

  // 1. Start node check & Reachability BFS
  const reachable = new Set<string>();
  if (!project.startNodeId || !nodeMap.has(project.startNodeId)) {
    issues.push({
      id: 'missing_start_node',
      severity: 'error',
      code: 'ORPHAN_START',
      message: isRu ? 'Не выбран стартовый узел истории' : 'Project has no valid start scene',
      detail: isRu
        ? 'Назначьте стартовую сцену в графе сюжета.'
        : 'Set a valid start node in the Story Graph.'
    });
  } else {
    const queue: string[] = [project.startNodeId];
    reachable.add(project.startNodeId);
    while (queue.length > 0) {
      const currId = queue.shift()!;
      const curr = nodeMap.get(currId);
      if (!curr) continue;
      for (const nextId of getOutgoingNodeIds(curr)) {
        if (nodeMap.has(nextId) && !reachable.has(nextId)) {
          reachable.add(nextId);
          queue.push(nextId);
        }
      }
    }
  }

  for (const node of project.nodes) {
    // 2. Unreachable nodes
    if (project.startNodeId && nodeMap.has(project.startNodeId) && !reachable.has(node.id)) {
      issues.push({
        id: `unreachable_${node.id}`,
        severity: 'warning',
        code: 'UNREACHABLE_NODE',
        nodeId: node.id,
        message: isRu ? `Недостижимая сцена: «${node.title}»` : `Unreachable scene: "${node.title}"`,
        detail: isRu
          ? 'От стартового узла нет ни одного пути до этой сцены.'
          : 'No path from the start node reaches this scene.'
      });
    }

    // 3. Empty scene
    if (node.blocks.length === 0 && node.kind === 'scene') {
      issues.push({
        id: `empty_${node.id}`,
        severity: 'info',
        code: 'EMPTY_SCENE',
        nodeId: node.id,
        message: isRu ? `Пустая сцена: «${node.title}»` : `Empty scene: "${node.title}"`,
        detail: isRu ? 'В сцене пока нет ни одной реплики или события.' : 'This scene has no dialogue or narration blocks yet.'
      });
    }

    // 4. Missing targets & dead ends
    const validTargets: string[] = [];
    if (node.nextNodeId) {
      if (!nodeMap.has(node.nextNodeId)) {
        issues.push({
          id: `missing_next_${node.id}`,
          severity: 'error',
          code: 'MISSING_TARGET',
          nodeId: node.id,
          message: isRu ? `Битый переход в «${node.title}»` : `Broken next-scene link in "${node.title}"`,
          detail: isRu ? 'Связанная следующая сцена была удалена.' : 'The linked target scene no longer exists.'
        });
      } else {
        validTargets.push(node.nextNodeId);
      }
    }

    for (const ch of node.choices) {
      if (!ch.targetNodeId || !nodeMap.has(ch.targetNodeId)) {
        issues.push({
          id: `missing_choice_${node.id}_${ch.id}`,
          severity: 'error',
          code: 'MISSING_TARGET',
          nodeId: node.id,
          choiceId: ch.id,
          message: isRu
            ? `Выбор без цели в «${node.title}»: «${ch.text.slice(0, 40)}»`
            : `Choice without target in "${node.title}": "${ch.text.slice(0, 40)}"`,
          detail: isRu ? 'Укажите целевую сцену для этого выбора.' : 'Connect this choice to a target scene.'
        });
      } else {
        validTargets.push(ch.targetNodeId);
      }
      checkConditionIssues(
        ch.condition,
        node.id,
        ch.text.slice(0, 28),
        project,
        mutationsByVar,
        issues,
        isRu,
        ch.id
      );
    }

    for (const cb of node.conditionBranches || []) {
      if (!cb.targetNodeId || !nodeMap.has(cb.targetNodeId)) {
        issues.push({
          id: `missing_cb_${node.id}_${cb.id}`,
          severity: 'error',
          code: 'MISSING_TARGET',
          nodeId: node.id,
          message: isRu ? `Ветка условия без цели в «${node.title}»` : `Condition branch missing target in "${node.title}"`,
          detail: cb.label
        });
      } else {
        validTargets.push(cb.targetNodeId);
      }
      checkConditionIssues(cb.condition, node.id, cb.label, project, mutationsByVar, issues, isRu);
    }

    if (node.kind !== 'ending' && validTargets.length === 0) {
      issues.push({
        id: `dead_end_${node.id}`,
        severity: 'error',
        code: 'DEAD_END',
        nodeId: node.id,
        message: isRu ? `Тупик в сцене «${node.title}»` : `Dead end in "${node.title}"`,
        detail: isRu
          ? 'У сцены нет исходящих переходов и выборов, при этом она не отмечена как «Концовка».'
          : 'Scene has no outgoing transitions or choices and is not marked as an Ending.'
      });
    }

    // 5. Blocks: textbox overflow, missing assets, missing translations
    const maxChars = project.settings.textboxMaxChars || 180;
    const maxLines = project.settings.textboxMaxLines || 3;

    if (node.defaultBgAssetId && !assetIds.has(node.defaultBgAssetId)) {
      issues.push({
        id: `missing_bg_${node.id}`,
        severity: 'warning',
        code: 'MISSING_ASSET',
        nodeId: node.id,
        assetId: node.defaultBgAssetId,
        message: isRu ? `Удалённый фон в «${node.title}»` : `Missing background asset in "${node.title}"`,
        detail: isRu ? 'Назначенный фон больше не найден в трекере ассетов.' : 'Referenced background asset was removed.'
      });
    }

    for (const blk of node.blocks) {
      if (blk.kind === 'dialogue' || blk.kind === 'narration') {
        const lines = blk.text.split('\n').length;
        if (blk.text.length > maxChars || lines > maxLines) {
          issues.push({
            id: `overflow_${node.id}_${blk.id}`,
            severity: 'warning',
            code: 'TEXTBOX_OVERFLOW',
            nodeId: node.id,
            blockId: blk.id,
            message: isRu
              ? `Переполнение текстбокса в «${node.title}» (${blk.text.length}/${maxChars} симв.)`
              : `Textbox overflow in "${node.title}" (${blk.text.length}/${maxChars} chars)`,
            detail: blk.text.slice(0, 90)
          });
        }
      }

      if (blk.bgAssetId && !assetIds.has(blk.bgAssetId)) {
        issues.push({
          id: `missing_blk_bg_${blk.id}`,
          severity: 'warning',
          code: 'MISSING_ASSET',
          nodeId: node.id,
          blockId: blk.id,
          message: isRu ? `Отсутствует ассет фона в «${node.title}»` : `Missing background asset in "${node.title}"`,
          detail: blk.text.slice(0, 60)
        });
      }

      checkConditionIssues(blk.condition, node.id, blk.text.slice(0, 24), project, mutationsByVar, issues, isRu);
    }
  }

  // 6. Asset readiness hint for assets actively used in script but marked 'planned'
  const usedAssets = new Set<string>();
  for (const n of project.nodes) {
    if (n.defaultBgAssetId) usedAssets.add(n.defaultBgAssetId);
    if (n.defaultBgmAssetId) usedAssets.add(n.defaultBgmAssetId);
    for (const b of n.blocks) {
      if (b.bgAssetId) usedAssets.add(b.bgAssetId);
      if (b.bgmAssetId) usedAssets.add(b.bgmAssetId);
      if (b.sfxAssetId) usedAssets.add(b.sfxAssetId);
    }
  }
  for (const asset of project.assets) {
    if (usedAssets.has(asset.id) && asset.status === 'planned') {
      issues.push({
        id: `planned_asset_${asset.id}`,
        severity: 'info',
        code: 'MISSING_ASSET',
        assetId: asset.id,
        message: isRu
          ? `Используемый ассет «${asset.name}» ещё на этапе «Запланирован»`
          : `Used asset "${asset.name}" is still marked "Planned"`,
        detail: isRu ? `Тег: ${asset.codeTag}` : `Tag: ${asset.codeTag}`
      });
    }
  }

  // 7. Duplicate variable names & character shortTags (breaks Ren'Py/Ink exports)
  const seenVarNames = new Set<string>();
  for (const v of project.variables) {
    if (seenVarNames.has(v.name)) {
      issues.push({
        id: `dup_var_${v.id}`,
        severity: 'error',
        code: 'DUPLICATE_IDENTIFIER',
        variableId: v.id,
        message: isRu ? `Дубликат имени переменной: «${v.name}»` : `Duplicate variable name: "${v.name}"`,
        detail: isRu ? 'Имена переменных должны быть уникальными.' : 'Variable names must be unique.'
      });
    }
    seenVarNames.add(v.name);
  }
  const seenTags = new Set<string>();
  for (const ch of project.characters) {
    const tag = (ch.shortTag || ch.name).toLowerCase();
    if (seenTags.has(tag)) {
      issues.push({
        id: `dup_char_${ch.id}`,
        severity: 'warning',
        code: 'DUPLICATE_IDENTIFIER',
        message: isRu ? `Дубликат тега персонажа: «${tag}»` : `Duplicate character tag: "${tag}"`,
        detail: isRu ? `Персонаж «${ch.name}» конфликтует по короткому тегу.` : `Character "${ch.name}" shares a shortTag.`
      });
    }
    seenTags.add(tag);
  }

  // 8. Localization completeness check for secondary languages (blocks + choices)
  const secondaryLangs = project.settings.languages.filter((l) => l !== project.settings.baseLanguage);
  if (secondaryLangs.length > 0) {
    let missingCount = 0;
    let staleCount = 0;
    const checkKey = (key: string, text: string) => {
      const entry = project.localization[key];
      const srcHash = hashText(text);
      for (const secLang of secondaryLangs) {
        const tr = entry?.translations?.[secLang];
        if (!tr || !tr.text.trim()) missingCount++;
        else if (tr.sourceHash !== srcHash || tr.status === 'needs_update') staleCount++;
      }
    };
    for (const node of project.nodes) {
      for (const blk of node.blocks) {
        if ((blk.kind === 'dialogue' || blk.kind === 'narration') && blk.text.trim()) {
          checkKey(`node:${node.id}:block:${blk.id}`, blk.text);
        }
      }
      for (const ch of node.choices) {
        if (ch.text.trim()) checkKey(`node:${node.id}:choice:${ch.id}`, ch.text);
      }
    }
    if (missingCount > 0 || staleCount > 0) {
      issues.push({
        id: 'localization_gaps',
        severity: 'info',
        code: 'UNTRANSLATED_TEXT',
        message: isRu
          ? `Локализация: не переведено ${missingCount}, устарело ${staleCount}`
          : `Localization: ${missingCount} untranslated, ${staleCount} outdated`,
        detail: isRu
          ? `Проверьте вкладку «Локализация» для языков: ${secondaryLangs.join(', ')}`
          : `Check Localization Studio for languages: ${secondaryLangs.join(', ')}`
      });
    }
  }

  return issues;
}
