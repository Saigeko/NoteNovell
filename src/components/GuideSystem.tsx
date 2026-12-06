import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Keyboard,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  X
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { WorkspaceTab } from '../types/project';

interface TourStep {
  id: string;
  tab?: WorkspaceTab;
  titleRu: string;
  titleEn: string;
  bodyRu: string;
  bodyEn: string;
  tipsRu: string[];
  tipsEn: string[];
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome_tour',
    tab: 'graph',
    titleRu: '1. Сюжетный граф и архитектура веток',
    titleEn: '1. Story Graph & Branching Architecture',
    bodyRu:
      'Здесь строится скелет вашей новеллы. Каждый блок — это сцена, условие (IF) или концовка. Перетаскивайте карточки плавно мышкой, соединяйте выходы со входами других сцен и раскладывайте сложные схемы одной кнопкой.',
    bodyEn:
      'Build the structural skeleton of your novel here. Each card is a Scene, Condition router (IF), or Ending. Drag cards smoothly, connect outputs to inputs, and auto-layout complex branches in one click.',
    tipsRu: [
      'Двойной клик по карточке сразу открывает её в редакторе сценария.',
      'Кнопка «Переменные и флаги» вверху справа создаёт счётчики симпатии, ключи инвентаря и флаги.',
      'Клавиша Delete / Backspace удаляет выделенную связь между сценами.'
    ],
    tipsEn: [
      'Double-click any card to jump directly into the Script Editor.',
      'Use "Variables & Flags" top-right to define affection meters, inventory flags, and stats.',
      'Press Delete / Backspace on a selected edge to disconnect scenes.'
    ]
  },
  {
    id: 'script_stage',
    tab: 'script',
    titleRu: '2. Чистый сценарий и живой Stage-превью',
    titleEn: '2. Distraction-Free Script & Live Stage Preview',
    bodyRu:
      'Слева — дерево глав и сцен, в центре — потоковый редактор без кода движка, справа — живое 16:9 окно вашей игры. Кликните по любой реплике, чтобы увидеть на сцене фон, спрайты, эмоции и текстбокс.',
    bodyEn:
      'Left: chapters & scenes tree. Center: pure script editor without engine code syntax. Right: live 16:9 game preview showing backgrounds, character slots, expressions, and textbox limits.',
    tipsRu: [
      'Ctrl+Enter быстро добавляет следующую реплику или блок.',
      'Ctrl+Shift+M переключает тип блока (Реплика → Нарратив → Постановка → Аудио → Переменная).',
      'F11 или кнопка «Фокус-режим» скрывают лишние панели для чистого письма.',
      'Справа автоматически появляются голос персонажа и карточки из Story Bible, упомянутые в тексте.'
    ],
    tipsEn: [
      'Press Ctrl+Enter to insert the next dialogue/narration block.',
      'Press Ctrl+Shift+M to cycle block type (Dialogue → Narration → Stage → Audio → Set Var).',
      'Press F11 or "Zen Focus" to hide sidebars for distraction-free writing.',
      'The right panel automatically displays speaker voice notes and matching Story Bible lore.'
    ]
  },
  {
    id: 'playtest',
    tab: 'playtest',
    titleRu: '3. Песочница плейтеста и Time-Travel отладчик',
    titleEn: '3. Sandbox Playtester & Time-Travel Debugger',
    bodyRu:
      'Больше не нужно прокликивать всю игру с начала ради проверки одной концовки. Выбирайте любую сцену в списке Jump, вручную меняйте значения переменных в правом инспекторе и откатывайтесь на любой шаг назад.',
    bodyEn:
      'Never click through the whole game from Chapter 1 just to test an ending. Jump to any scene, tweak variables live in the State Inspector, and step back through your decision history.',
    tipsRu: [
      'Клик по строке в «Истории пути» мгновенно откатывает сюжет и переменные в прошлое состояние.',
      'Флаг выбора onceOnly скрывает уже использованный вариант при возврате в сцену.'
    ],
    tipsEn: [
      'Click any item in Path History to rewind both scene position and variables.',
      'Choices marked onceOnly automatically hide after being selected.'
    ]
  },
  {
    id: 'linter',
    tab: 'linter',
    titleRu: '4. Линтер логики и проверка непрерывности',
    titleEn: '4. Story Linter & Continuity Checker',
    bodyRu:
      'Статический анализатор автоматически ищет логические дыры: недостижимые сцены, тупики без концовки, условия, которые физически никогда не сработают, переполнение текстбокса, дубли имён и пробелы в переводе.',
    bodyEn:
      'Static analyzer finds narrative bugs automatically: unreachable scenes, dead ends without endings, impossible conditions, textbox overflows, duplicate identifiers, and localization gaps.',
    tipsRu: [
      'Нажмите «Перейти к сцене» на любой ошибке, чтобы сразу попасть в нужную строку.'
    ],
    tipsEn: [
      'Click "Jump to Scene" on any issue to jump straight to the problem.'
    ]
  },
  {
    id: 'characters_lore',
    tab: 'characters',
    titleRu: '5. Персонажи, матрица отношений, Таймлайн и Лор',
    titleEn: '5. Characters, Relationships, Timeline & Story Bible',
    bodyRu:
      'Во вкладках «Персонажи и Связи» и «Таймлайн и Лор» хранится вся библия проекта: манера речи, загруженные спрайты эмоций, связи между героями, параллельные дорожки времени и авторские секреты, скрытые от игрока.',
    bodyEn:
      'Keep your entire world organized: speech patterns, uploaded sprite expressions, relationship affinities, multi-track timelines, and Story Bible entries separating player knowledge from author secrets.',
    tipsRu: [
      'Указывайте теги у записей лора — они будут автоматически подсвечивать карточки прямо при написании реплик!'
    ],
    tipsEn: [
      'Add tags to Lore entries so relevant cards pop up automatically while writing scenes!'
    ]
  },
  {
    id: 'assets_analytics',
    tab: 'assets',
    titleRu: '6. Трекер ассетов и аналитика ветвления',
    titleEn: '6. Asset Tracker & Branching Analytics',
    bodyRu:
      'Заменяет таблицы Google Sheets: отслеживает статусы фонов, CG, музыки и звуков, показывает сколько раз каждый ассет используется в сценарии. А вкладка «Метрики» считает длину прохождения (min/max/avg) и баланс по рутам.',
    bodyEn:
      'Replaces spreadsheet tracking: monitor BG/CG/BGM/SFX production statuses and script usage counts. Check Analytics for min/max/avg playthrough length, route balance, and dialogue ratio.',
    tipsRu: [
      'Загружайте реальные PNG/OGG/MP3 с диска — они сразу появятся в живом Stage-превью.'
    ],
    tipsEn: [
      'Pick local PNG/OGG/MP3 files to preview them immediately inside Stage Preview.'
    ]
  },
  {
    id: 'localization_export',
    tab: 'export',
    titleRu: '7. Локализация и экспорт в движки',
    titleEn: '7. Localization Studio & Multi-Engine Export',
    bodyRu:
      'В «Локализации» правки оригинала автоматически помечают устаревшие переводы, а таблица экспортируется в CSV. Во вкладке «Экспорт / Импорт» сценарий в один клик выгружается в Ren’Py (.rpy), Ink, Yarn Spinner, JSON, Markdown (включая сценарий озвучки по ролям) и HTML.',
    bodyEn:
      'Localization detects outdated translations whenever source lines change and supports CSV round-trip. Export your whole story to Ren’Py (.rpy), Ink, Yarn Spinner, JSON, Markdown (including per-character voice scripts), or printable HTML.',
    tipsRu: [
      'Ctrl+K открывает глобальный поиск по сценам, репликам и лору из любого места студии.',
      'Ctrl+S сохраняет проект в файл .notenovell на диске.'
    ],
    tipsEn: [
      'Press Ctrl+K anywhere for global search across scenes, dialogue, and lore.',
      'Press Ctrl+S to save your .notenovell project file.'
    ]
  }
];

export const InteractiveTourOverlay: React.FC = () => {
  const {
    uiLang,
    tourActive,
    tourStepIndex,
    setTourStepIndex,
    finishTour,
    setActiveTab,
    setGuideOpen
  } = useProjectStore();

  const isRu = uiLang === 'ru';
  if (!tourActive) return null;

  const step = TOUR_STEPS[tourStepIndex] || TOUR_STEPS[0];
  const isFirst = tourStepIndex === 0;
  const isLast = tourStepIndex >= TOUR_STEPS.length - 1;

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIdx));
    setTourStepIndex(clamped);
    const nextStep = TOUR_STEPS[clamped];
    if (nextStep?.tab) setActiveTab(nextStep.tab);
  };

  return (
    <div
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        width: 'min(450px, calc(100vw - 40px))',
        zIndex: 1100,
        background: 'rgba(17, 21, 32, 0.96)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(129, 140, 248, 0.55)',
        borderRadius: 14,
        boxShadow: '0 22px 54px rgba(0, 0, 0, 0.72)',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 10
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Compass size={16} color="#818cf8" />
          <span className="badge badge-accent">
            {isRu ? `Обучение · Шаг ${tourStepIndex + 1} / ${TOUR_STEPS.length}` : `Tour · Step ${tourStepIndex + 1} / ${TOUR_STEPS.length}`}
          </span>
        </div>
        <button type="button" className="btn btn-sm" onClick={finishTour} title={isRu ? 'Пропустить обучение' : 'Skip Tour'}>
          <SkipForward size={12} /> {isRu ? 'Пропустить' : 'Skip'}
        </button>
      </div>

      {/* Progress dots */}
      <div style={{ display: 'flex', gap: 4 }}>
        {TOUR_STEPS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(idx)}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 999,
              padding: 0,
              background: idx <= tourStepIndex ? '#6366f1' : 'rgba(148,163,184,0.22)'
            }}
          />
        ))}
      </div>

      <strong style={{ fontSize: 15, color: '#f8fafc' }}>
        {isRu ? step.titleRu : step.titleEn}
      </strong>

      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#cbd5e1' }}>
        {isRu ? step.bodyRu : step.bodyEn}
      </p>

      <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: '#94a3b8' }}>
        {(isRu ? step.tipsRu : step.tipsEn).map((tip, i) => (
          <li key={i}>{tip}</li>
        ))}
      </ul>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid var(--border-subtle)', gap: 8 }}>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            finishTour();
            setGuideOpen(true);
          }}
        >
          <BookOpenCheck size={12} /> {isRu ? 'Полный гайд' : 'Full Manual'}
        </button>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={isFirst}
            onClick={() => goTo(tourStepIndex - 1)}
          >
            <ArrowLeft size={13} /> {isRu ? 'Назад' : 'Back'}
          </button>
          {isLast ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={finishTour}>
              <CheckCircle2 size={13} /> {isRu ? 'Готово!' : 'Finish!'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => goTo(tourStepIndex + 1)}>
              {isRu ? 'Далее' : 'Next'} <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const FullGuideModal: React.FC = () => {
  const { uiLang, guideOpen, setGuideOpen, startTour, setActiveTab } = useProjectStore();
  const isRu = uiLang === 'ru';
  const [section, setSection] = useState<'quickstart' | 'modules' | 'shortcuts' | 'pipeline'>('quickstart');

  const shortcuts = useMemo(
    () => [
      { keys: 'Ctrl + K', ru: 'Глобальный поиск по сценам, репликам и лору', en: 'Global search across scenes, dialogue, and lore' },
      { keys: 'Ctrl + S', ru: 'Сохранить проект (.notenovell)', en: 'Save project (.notenovell)' },
      { keys: 'Ctrl + Shift + S', ru: 'Сохранить проект как…', en: 'Save project as…' },
      { keys: 'Ctrl + Enter', ru: 'Добавить новый блок ниже в редакторе сценария', en: 'Insert new dialogue/narration block below' },
      { keys: 'Ctrl + Shift + M', ru: 'Сменить тип блока (Реплика / Нарратив / Сцена / Аудио / Переменная)', en: 'Cycle block kind' },
      { keys: 'Ctrl + Z / Ctrl + Y', ru: 'Отмена и повтор действий', en: 'Undo / Redo edits' },
      { keys: 'F11', ru: 'Фокус-режим (Zen Mode) без лишних панелей', en: 'Toggle Zen Focus Mode' },
      { keys: 'Delete / Backspace', ru: 'Удалить выделенную связь между сценами на графе', en: 'Delete selected connection edge in Story Graph' }
    ],
    []
  );

  if (!guideOpen) return null;

  return (
    <div className="modal-backdrop" onClick={() => setGuideOpen(false)}>
      <div
        className="modal-panel"
        style={{ width: 'min(900px, 95vw)', height: 'min(84vh, 720px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <BookOpenCheck size={19} color="#818cf8" />
            <strong style={{ fontSize: 16 }}>
              {isRu ? 'Полный гайд по NoteNovell Studio' : 'Complete NoteNovell Studio Guide'}
            </strong>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setGuideOpen(false);
                startTour();
              }}
            >
              <RotateCcw size={13} /> {isRu ? 'Запустить интерактивное обучение' : 'Start Interactive Tour'}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setGuideOpen(false)}>
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <aside
            style={{
              width: 215,
              minWidth: 215,
              borderRight: '1px solid var(--border-subtle)',
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            <button
              type="button"
              className={`nav-item ${section === 'quickstart' ? 'active' : ''}`}
              onClick={() => setSection('quickstart')}
            >
              <span style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                <Sparkles size={14} /> {isRu ? 'Быстрый старт' : 'Quick Start'}
              </span>
            </button>
            <button
              type="button"
              className={`nav-item ${section === 'modules' ? 'active' : ''}`}
              onClick={() => setSection('modules')}
            >
              <span style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                <Compass size={14} /> {isRu ? 'Все 10 модулей' : 'All 10 Modules'}
              </span>
            </button>
            <button
              type="button"
              className={`nav-item ${section === 'shortcuts' ? 'active' : ''}`}
              onClick={() => setSection('shortcuts')}
            >
              <span style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                <Keyboard size={14} /> {isRu ? 'Горячие клавиши' : 'Shortcuts'}
              </span>
            </button>
            <button
              type="button"
              className={`nav-item ${section === 'pipeline' ? 'active' : ''}`}
              onClick={() => setSection('pipeline')}
            >
              <span style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                <Play size={14} /> {isRu ? 'Пайплайн в движок' : 'Engine Pipeline'}
              </span>
            </button>
          </aside>

          <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {section === 'quickstart' && (
              <>
                <h3 style={{ margin: 0 }}>{isRu ? 'Как устроена работа в NoteNovell Studio' : 'Recommended Workflow'}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {isRu
                    ? 'Студия объединяет планирование, написание сценария, контроль логики, ассеты и экспорт в движки в одном проекте (.notenovell).'
                    : 'NoteNovell Studio unifies outlining, scriptwriting, continuity linting, assets, and engine exports in one .notenovell project.'}
                </p>

                <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <strong>{isRu ? 'Пошаговый маршрут с нуля:' : 'Step-by-step workflow:'}</strong>
                  <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                    <li>
                      <strong>{isRu ? 'Создайте каркас:' : 'Outline:'}</strong>{' '}
                      {isRu
                        ? 'в «Сюжетном графе» набросайте сцены, условия (IF) и концовки, заведите переменные (симпатия, ключи, флаги).'
                        : 'in Story Graph, add scenes, IF branches, endings, and create variables.'}
                    </li>
                    <li>
                      <strong>{isRu ? 'Заполните героев и мир:' : 'Characters & Lore:'}</strong>{' '}
                      {isRu
                        ? 'добавьте манеру речи и эмоции в «Персонажах», а факты и термины — в «Таймлайне и Лоре».'
                        : 'define character voice notes/sprites and Story Bible facts with auto-highlight tags.'}
                    </li>
                    <li>
                      <strong>{isRu ? 'Пишите сценарий:' : 'Write Script:'}</strong>{' '}
                      {isRu
                        ? 'откройте «Сценарий и Сцена» — пишите чистые реплики и наблюдайте живое Stage-превью с проверкой текстбокса.'
                        : 'write in Script & Stage while checking live 16:9 composition and textbox limits.'}
                    </li>
                    <li>
                      <strong>{isRu ? 'Проверьте логику:' : 'Test & Lint:'}</strong>{' '}
                      {isRu
                        ? 'загляните в «Линтер логики» (тупики, невозможные условия) и прогоните ветки в «Плейтесте» с Time-Travel откатом.'
                        : 'review Story Linter warnings and run branches in Playtest with Time-Travel rewind.'}
                    </li>
                    <li>
                      <strong>{isRu ? 'Выгрузите в движок:' : 'Export:'}</strong>{' '}
                      {isRu
                        ? 'во вкладке «Экспорт / Импорт» получите готовый .rpy (Ren’Py), .ink, .yarn, JSON или сценарий для озвучки.'
                        : 'generate Ren’Py (.rpy), Ink, Yarn, JSON, or voice-acting scripts in Export / Import.'}
                    </li>
                  </ol>
                </div>
              </>
            )}

            {section === 'modules' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {TOUR_STEPS.map((step) => (
                  <div key={step.id} className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13.5 }}>{isRu ? step.titleRu : step.titleEn}</strong>
                      {step.tab && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setActiveTab(step.tab!);
                            setGuideOpen(false);
                          }}
                        >
                          {isRu ? 'Открыть' : 'Open'}
                        </button>
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {isRu ? step.bodyRu : step.bodyEn}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {section === 'shortcuts' && (
              <div className="card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <tbody>
                    {shortcuts.map((sc) => (
                      <tr key={sc.keys} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '10px 14px', width: 190 }}>
                          <code style={{ padding: '3px 7px', borderRadius: 5, background: 'var(--bg-elevated)', color: '#c7d2fe', fontWeight: 700 }}>
                            {sc.keys}
                          </code>
                        </td>
                        <td style={{ padding: '10px 14px', color: 'var(--text-secondary)' }}>
                          {isRu ? sc.ru : sc.en}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {section === 'pipeline' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="card" style={{ padding: 14 }}>
                  <strong style={{ fontSize: 13.5 }}>Ren'Py (.rpy)</strong>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {isRu
                      ? 'Генерирует define для персонажей, default для переменных, label для каждой сцены, scene/show/voice/play music, menu: с условиями if и мутациями $. Безопасные имена меток формируются автоматически даже для названий на русском или с цифрами.'
                      : 'Generates Character defines, variable defaults, scene labels, scene/show/voice/music commands, conditional menus, and variable mutations.'}
                  </p>
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <strong style={{ fontSize: 13.5 }}>Ink / Yarn Spinner / Godot / JSON</strong>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {isRu
                      ? 'Ink экспортирует VAR, knots ===, условные ветвления и выборы. Yarn Spinner генерирует title/tags/---/=== с <<if>>/<<set>>/<<jump>>. Универсальный JSON подходит для кастомных движков, Unity и Godot.'
                      : 'Exports full branching logic to Ink knots, Yarn Spinner nodes, or complete Universal JSON.'}
                  </p>
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <strong style={{ fontSize: 13.5 }}>{isRu ? 'Сценарий озвучки и локализация' : 'Voice Script & Localization'}</strong>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {isRu
                      ? 'В экспорте Markdown можно отфильтровать реплики конкретного персонажа вместе с тегами озвучки [aria_001.ogg] — удобно отправлять актёрам. А в «Локализации» строки синхронизируются по хешу и выгружаются в CSV.'
                      : 'Filter Markdown script by character for voice actors, and export/import CSV localization tables with automatic stale-translation detection.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
