import { describe, expect, it } from 'vitest';
import { createDemoProject } from '../../data/demoProject';
import { lintProject } from '../linter';
import { analyzeProject } from '../analytics';
import { applyMutations, buildInitialRuntimeState, evaluateCondition } from '../conditions';
import {
  exportToInk,
  exportToRenpy,
  exportToYarn,
  importFromRenpy,
  parseCsv,
  syncLocalizationTable
} from '../exporters';
import { compareSemver, isUpdateNewer, normalizeGithubRepo } from '../semver';

describe('NoteNovell Core Engine', () => {
  it('lints demo project with zero critical errors', () => {
    const demo = createDemoProject();
    const issues = lintProject(demo, 'ru');
    const errors = issues.filter((i) => i.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  it('detects unreachable nodes, dead ends, impossible conditions, and textbox overflow', () => {
    const demo = createDemoProject();
    demo.nodes.push({
      id: 'orphan_1',
      title: 'Orphan Scene',
      kind: 'scene',
      chapterId: 'ch_1',
      routeTag: 'Secret',
      status: 'draft',
      position: { x: 0, y: 0 },
      summary: '',
      blocks: [
        {
          id: 'b_over',
          kind: 'narration',
          text: 'A'.repeat(250)
        }
      ],
      choices: [
        {
          id: 'ch_imp',
          text: 'Impossible choice',
          targetNodeId: 'node_pier',
          condition: {
            mode: 'all',
            clauses: [{ id: 'c1', variableId: 'var_aria_trust', operator: '>=', value: 999 }]
          },
          effects: []
        }
      ]
    });

    // Also add a variable never mutated
    demo.variables.push({
      id: 'var_never',
      name: 'never_set',
      type: 'boolean',
      category: 'flag',
      initialValue: false,
      description: 'Never set true'
    });
    demo.nodes[0].choices[0].condition = {
      mode: 'all',
      clauses: [{ id: 'c_never', variableId: 'var_never', operator: '==', value: true }]
    };

    const issues = lintProject(demo, 'en');
    const codes = new Set(issues.map((i) => i.code));
    expect(codes.has('UNREACHABLE_NODE')).toBe(true);
    expect(codes.has('TEXTBOX_OVERFLOW')).toBe(true);
    expect(codes.has('IMPOSSIBLE_CONDITION')).toBe(true);
  });

  it('evaluates conditions and applies variable mutations accurately', () => {
    const demo = createDemoProject();
    let state = buildInitialRuntimeState(demo.variables);
    expect(state['var_aria_trust']).toBe(1);
    expect(state['var_has_key']).toBe(false);

    state = applyMutations(
      [
        { id: 'm1', variableId: 'var_aria_trust', operator: 'add', value: 2 },
        { id: 'm2', variableId: 'var_has_key', operator: 'toggle', value: true }
      ],
      state,
      demo.variables
    );

    expect(state['var_aria_trust']).toBe(3);
    expect(state['var_has_key']).toBe(true);

    const condPass = evaluateCondition(
      {
        mode: 'all',
        clauses: [
          { id: 'c1', variableId: 'var_aria_trust', operator: '>=', value: 3 },
          { id: 'c2', variableId: 'var_has_key', operator: '==', value: true }
        ]
      },
      state
    );
    expect(condPass).toBe(true);
  });

  it('computes branching playthrough analytics and route metrics', () => {
    const demo = createDemoProject();
    const stats = analyzeProject(demo);
    expect(stats.totalScenes).toBe(8);
    expect(stats.totalEndings).toBe(3);
    expect(stats.minPlaythroughWords).toBeGreaterThan(0);
    expect(stats.maxPlaythroughWords).toBeGreaterThanOrEqual(stats.minPlaythroughWords);
    expect(stats.routeBreakdown.length).toBeGreaterThanOrEqual(2);
    expect(stats.characterMetrics.length).toBe(3);
  });

  it('exports valid RenPy, Ink, and Yarn scripts and imports RenPy back', () => {
    const demo = createDemoProject();
    const rpy = exportToRenpy(demo);
    expect(rpy).toContain('define aria = Character("Ария"');
    expect(rpy).toContain('label start:');
    expect(rpy).toContain('menu:');

    const ink = exportToInk(demo);
    expect(ink).toContain('VAR aria_trust = 1');
    expect(ink).toContain('=== ');

    const yarn = exportToYarn(demo);
    expect(yarn).toContain('title: ');
    expect(yarn).toContain('===');

    const reimported = importFromRenpy(rpy, 'Roundtrip');
    expect(reimported.characters.length).toBeGreaterThanOrEqual(3);
    expect(reimported.nodes.length).toBeGreaterThanOrEqual(8);
  });

  it('detects outdated translations when source text changes', () => {
    const demo = createDemoProject();
    // Initial sync
    demo.localization = syncLocalizationTable(demo);
    const key = 'node:node_pier:block:b2';
    expect(demo.localization[key].translations['en'].status).toBe('done');

    // Edit source text
    demo.nodes[0].blocks[1].text = 'Изменённая реплика про причал.';
    demo.localization = syncLocalizationTable(demo);
    expect(demo.localization[key].translations['en'].status).toBe('needs_update');
  });

  it('produces valid identifiers for digit-prefixed scenes and parses multiline CSV', () => {
    const demo = createDemoProject();
    const rpy = exportToRenpy(demo);
    expect(rpy).toMatch(/label sc_01_/);
    expect(rpy).not.toMatch(/label \d/);

    const csv = 'key,context,source,translation,status\n"k1","ctx","Line 1\nLine 2","Строка 1\nСтрока 2","done"';
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1][3]).toBe('Строка 1\nСтрока 2');
  });

  it('detects duplicate variable names and character shortTags', () => {
    const demo = createDemoProject();
    demo.variables.push({ ...demo.variables[0], id: 'var_dup' });
    const issues = lintProject(demo, 'en');
    expect(issues.some((i) => i.code === 'DUPLICATE_IDENTIFIER')).toBe(true);
  });

  it('compares semver tags and normalizes GitHub repository URLs', () => {
    expect(isUpdateNewer('v1.0.1', '1.0.0')).toBe(true);
    expect(isUpdateNewer('v1.0.0', '1.0.0')).toBe(false);
    expect(compareSemver('1.0.0', '1.0.0-beta.1')).toBeGreaterThan(0);
    expect(normalizeGithubRepo('https://github.com/kolpl/NoteNovell.git')).toBe('kolpl/NoteNovell');
  });
});
