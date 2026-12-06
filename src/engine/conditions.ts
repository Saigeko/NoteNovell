import {
  ConditionClause,
  ConditionExpression,
  StoryVariable,
  VariableMutation
} from '../types/project';

export type RuntimeState = Record<string, string | number | boolean>;

export function buildInitialRuntimeState(variables: StoryVariable[]): RuntimeState {
  const state: RuntimeState = {};
  for (const v of variables) {
    state[v.id] = v.initialValue;
  }
  return state;
}

export function evaluateClause(clause: ConditionClause, state: RuntimeState): boolean {
  const actual = state[clause.variableId];
  if (actual === undefined) return false;
  const target = clause.value;

  switch (clause.operator) {
    case '==':
      return String(actual) === String(target);
    case '!=':
      return String(actual) !== String(target);
    case '>':
      return Number(actual) > Number(target);
    case '>=':
      return Number(actual) >= Number(target);
    case '<':
      return Number(actual) < Number(target);
    case '<=':
      return Number(actual) <= Number(target);
    default:
      return false;
  }
}

export function evaluateCondition(
  condition: ConditionExpression | undefined,
  state: RuntimeState
): boolean {
  if (!condition || condition.clauses.length === 0) return true;
  if (condition.mode === 'any') {
    return condition.clauses.some((c) => evaluateClause(c, state));
  }
  return condition.clauses.every((c) => evaluateClause(c, state));
}

export function applyMutations(
  mutations: VariableMutation[] | undefined,
  state: RuntimeState,
  variables: StoryVariable[]
): RuntimeState {
  if (!mutations || mutations.length === 0) return state;
  const next = { ...state };
  const varMap = new Map(variables.map((v) => [v.id, v]));

  for (const mut of mutations) {
    const def = varMap.get(mut.variableId);
    const current = next[mut.variableId] ?? def?.initialValue;
    if (def?.type === 'boolean') {
      if (mut.operator === 'toggle') {
        next[mut.variableId] = !Boolean(current);
      } else {
        next[mut.variableId] = Boolean(mut.value === true || mut.value === 'true');
      }
    } else if (def?.type === 'number') {
      const curNum = Number(current ?? 0);
      const valNum = Number(mut.value ?? 0);
      if (mut.operator === 'add') next[mut.variableId] = curNum + valNum;
      else if (mut.operator === 'sub') next[mut.variableId] = curNum - valNum;
      else next[mut.variableId] = valNum;
    } else {
      next[mut.variableId] = String(mut.value ?? '');
    }
  }
  return next;
}

export function formatConditionHuman(
  condition: ConditionExpression | undefined,
  variables: StoryVariable[]
): string {
  if (!condition || condition.clauses.length === 0) return '';
  const varMap = new Map(variables.map((v) => [v.id, v]));
  const joiner = condition.mode === 'any' ? ' OR ' : ' AND ';
  return condition.clauses
    .map((c) => {
      const name = varMap.get(c.variableId)?.name ?? c.variableId;
      return `${name} ${c.operator} ${String(c.value)}`;
    })
    .join(joiner);
}
