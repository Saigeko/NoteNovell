import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AppLanguage,
  CompareOp,
  ConditionExpression,
  StoryVariable,
  VarOperator,
  VariableMutation
} from '../types/project';
import { uid } from '../utils/id';

interface ConditionBuilderProps {
  condition?: ConditionExpression;
  variables: StoryVariable[];
  lang: AppLanguage;
  onChange: (next?: ConditionExpression) => void;
}

export const ConditionBuilder: React.FC<ConditionBuilderProps> = ({
  condition,
  variables,
  lang,
  onChange
}) => {
  const isRu = lang === 'ru';
  const clauses = condition?.clauses || [];
  const mode = condition?.mode || 'all';

  const addClause = () => {
    const firstVar = variables[0];
    if (!firstVar) return;
    const nextClause = {
      id: uid('cl'),
      variableId: firstVar.id,
      operator: (firstVar.type === 'number' ? '>=' : '==') as CompareOp,
      value: firstVar.type === 'boolean' ? true : firstVar.type === 'number' ? 1 : ''
    };
    onChange({
      mode,
      clauses: [...clauses, nextClause]
    });
  };

  if (variables.length === 0) {
    return (
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        {isRu ? 'Сначала создайте переменные в панели графа.' : 'Create variables in the Story Graph first.'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
            {isRu ? 'Условие:' : 'Condition:'}
          </span>
          {clauses.length > 1 && (
            <select
              value={mode}
              onChange={(e) => onChange({ mode: e.target.value as 'all' | 'any', clauses })}
              style={{ padding: '2px 6px', fontSize: 11 }}
            >
              <option value="all">{isRu ? 'Все (И)' : 'All (AND)'}</option>
              <option value="any">{isRu ? 'Любое (ИЛИ)' : 'Any (OR)'}</option>
            </select>
          )}
        </div>
        <button type="button" className="btn btn-sm" onClick={addClause}>
          <Plus size={12} /> {isRu ? 'Условие' : 'Clause'}
        </button>
      </div>

      {clauses.map((cl) => {
        const v = variables.find((item) => item.id === cl.variableId);
        const ops: CompareOp[] =
          v?.type === 'number' ? ['>=', '<=', '==', '!=', '>', '<'] : ['==', '!='];
        return (
          <div key={cl.id} style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={cl.variableId}
              onChange={(e) => {
                const nv = variables.find((x) => x.id === e.target.value);
                const nextClauses = clauses.map((c) =>
                  c.id === cl.id
                    ? {
                        ...c,
                        variableId: e.target.value,
                        operator: (nv?.type === 'number' ? '>=' : '==') as CompareOp,
                        value: nv?.type === 'boolean' ? true : nv?.type === 'number' ? 1 : ''
                      }
                    : c
                );
                onChange({ mode, clauses: nextClauses });
              }}
              style={{ flex: 1, minWidth: 110, padding: '4px 6px', fontSize: 12 }}
            >
              {variables.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <select
              value={cl.operator}
              onChange={(e) => {
                const nextClauses = clauses.map((c) =>
                  c.id === cl.id ? { ...c, operator: e.target.value as CompareOp } : c
                );
                onChange({ mode, clauses: nextClauses });
              }}
              style={{ width: 62, padding: '4px 6px', fontSize: 12 }}
            >
              {ops.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>

            {v?.type === 'boolean' ? (
              <select
                value={String(cl.value)}
                onChange={(e) => {
                  const nextClauses = clauses.map((c) =>
                    c.id === cl.id ? { ...c, value: e.target.value === 'true' } : c
                  );
                  onChange({ mode, clauses: nextClauses });
                }}
                style={{ width: 78, padding: '4px 6px', fontSize: 12 }}
              >
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            ) : (
              <input
                type={v?.type === 'number' ? 'number' : 'text'}
                value={String(cl.value)}
                onChange={(e) => {
                  const val = v?.type === 'number' ? Number(e.target.value) : e.target.value;
                  const nextClauses = clauses.map((c) => (c.id === cl.id ? { ...c, value: val } : c));
                  onChange({ mode, clauses: nextClauses });
                }}
                style={{ width: 76, padding: '4px 6px', fontSize: 12 }}
              />
            )}

            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                const nextClauses = clauses.filter((c) => c.id !== cl.id);
                onChange(nextClauses.length ? { mode, clauses: nextClauses } : undefined);
              }}
            >
              <Trash2 size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

interface MutationBuilderProps {
  mutations: VariableMutation[];
  variables: StoryVariable[];
  lang: AppLanguage;
  label?: string;
  onChange: (next: VariableMutation[]) => void;
}

export const MutationBuilder: React.FC<MutationBuilderProps> = ({
  mutations,
  variables,
  lang,
  label,
  onChange
}) => {
  const isRu = lang === 'ru';

  const addMutation = () => {
    const firstVar = variables[0];
    if (!firstVar) return;
    onChange([
      ...mutations,
      {
        id: uid('mut'),
        variableId: firstVar.id,
        operator: firstVar.type === 'number' ? 'add' : 'set',
        value: firstVar.type === 'boolean' ? true : firstVar.type === 'number' ? 1 : ''
      }
    ]);
  };

  if (variables.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
          {label || (isRu ? 'Эффекты (переменные):' : 'Effects (variables):')}
        </span>
        <button type="button" className="btn btn-sm" onClick={addMutation}>
          <Plus size={12} /> {isRu ? 'Эффект' : 'Effect'}
        </button>
      </div>

      {mutations.map((mut) => {
        const v = variables.find((item) => item.id === mut.variableId);
        const ops: VarOperator[] =
          v?.type === 'number'
            ? ['add', 'sub', 'set']
            : v?.type === 'boolean'
              ? ['set', 'toggle']
              : ['set'];

        return (
          <div key={mut.id} style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={mut.variableId}
              onChange={(e) => {
                const nv = variables.find((x) => x.id === e.target.value);
                onChange(
                  mutations.map((m) =>
                    m.id === mut.id
                      ? {
                          ...m,
                          variableId: e.target.value,
                          operator: nv?.type === 'number' ? 'add' : 'set',
                          value: nv?.type === 'boolean' ? true : nv?.type === 'number' ? 1 : ''
                        }
                      : m
                  )
                );
              }}
              style={{ flex: 1, minWidth: 110, padding: '4px 6px', fontSize: 12 }}
            >
              {variables.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <select
              value={mut.operator}
              onChange={(e) =>
                onChange(
                  mutations.map((m) =>
                    m.id === mut.id ? { ...m, operator: e.target.value as VarOperator } : m
                  )
                )
              }
              style={{ width: 72, padding: '4px 6px', fontSize: 12 }}
            >
              {ops.map((op) => (
                <option key={op} value={op}>
                  {op === 'add' ? '+=' : op === 'sub' ? '-=' : op === 'toggle' ? 'toggle' : '='}
                </option>
              ))}
            </select>

            {mut.operator !== 'toggle' &&
              (v?.type === 'boolean' ? (
                <select
                  value={String(mut.value)}
                  onChange={(e) =>
                    onChange(
                      mutations.map((m) =>
                        m.id === mut.id ? { ...m, value: e.target.value === 'true' } : m
                      )
                    )
                  }
                  style={{ width: 78, padding: '4px 6px', fontSize: 12 }}
                >
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              ) : (
                <input
                  type={v?.type === 'number' ? 'number' : 'text'}
                  value={String(mut.value)}
                  onChange={(e) => {
                    const val = v?.type === 'number' ? Number(e.target.value) : e.target.value;
                    onChange(mutations.map((m) => (m.id === mut.id ? { ...m, value: val } : m)));
                  }}
                  style={{ width: 74, padding: '4px 6px', fontSize: 12 }}
                />
              ))}

            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => onChange(mutations.filter((m) => m.id !== mut.id))}
            >
              <Trash2 size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
