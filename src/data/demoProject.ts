import { NovelProject, AppLanguage } from '../types/project';
import { hashText, uid } from '../utils/id';

export function createDemoProject(): NovelProject {
  const now = new Date().toISOString();

  const l1 = 'Туман накрыл Северный Причал раньше обычного. Медный колокол маяка ударил один раз — и стих.';
  const l2 = 'Ты всё-таки пришёл, Лео. Я думала, паром отменили ещё на рассвете.';
  const l3 = 'В таком тумане и правда легко заблудиться, но твоя записка звучала срочно.';
  const l4 = 'Смотритель исчез ночью. На столе остался только зашифрованный журнал и ключ от башни.';

  return {
    version: 1,
    id: 'demo_lighthouse',
    createdAt: now,
    updatedAt: now,
    settings: {
      title: 'Маяк Туманов (Demo)',
      author: 'NoteNovell Studio',
      genre: 'Мистическая визуальная новелла',
      targetEngine: 'renpy',
      baseLanguage: 'ru',
      languages: ['ru', 'en'],
      textboxMaxChars: 170,
      textboxMaxLines: 3,
      wordsPerMinute: 180
    },
    startNodeId: 'node_pier',
    chapters: [
      {
        id: 'ch_1',
        title: 'Акт I: Прибытие на остров',
        color: '#6366f1',
        order: 1,
        summary: 'Причал, встреча с Арией и первые странности вокруг маяка.'
      },
      {
        id: 'ch_2',
        title: 'Акт II: Внутри башни',
        color: '#ec4899',
        order: 2,
        summary: 'Расследование пропажи смотрителя, ветвление по уликам и доверию.'
      },
      {
        id: 'ch_3',
        title: 'Акт III: Финалы',
        color: '#10b981',
        order: 3,
        summary: 'Истинная концовка, рут Арии и плохая концовка.'
      }
    ],
    variables: [
      {
        id: 'var_aria_trust',
        name: 'aria_trust',
        type: 'number',
        category: 'affection',
        initialValue: 1,
        description: 'Уровень доверия Арии к протагонисту (0–10)'
      },
      {
        id: 'var_has_key',
        name: 'has_cipher_key',
        type: 'boolean',
        category: 'inventory',
        initialValue: false,
        description: 'Найден ли медный ключ от верхней линзы маяка'
      },
      {
        id: 'var_clue_found',
        name: 'storm_clue_found',
        type: 'boolean',
        category: 'flag',
        initialValue: false,
        description: 'Изучен ли судовой журнал со странными координатами'
      }
    ],
    characters: [
      {
        id: 'char_leo',
        name: 'Лео',
        shortTag: 'leo',
        role: 'protagonist',
        color: '#38bdf8',
        archetype: 'Бывший картограф',
        voiceNotes: 'Короткие, наблюдательные фразы. Замечает детали освещения и расстояний.',
        bio: 'Приехал на остров по срочной телеграмме подруги детства.',
        arcSummary: 'От скептика к человеку, готовому принять тайну маяка.',
        expressions: [
          { id: 'leo_neutral', name: 'Спокойный', codeTag: 'neutral', status: 'ready', moodColor: '#38bdf8' },
          { id: 'leo_tense', name: 'Настороженный', codeTag: 'tense', status: 'wip', moodColor: '#f59e0b' }
        ]
      },
      {
        id: 'char_aria',
        name: 'Ария',
        shortTag: 'aria',
        role: 'love_interest',
        color: '#f472b6',
        archetype: 'Помощница смотрителя',
        voiceNotes: 'Говорит мягко, но обрывает фразы, когда скрывает тревогу. Часто смотрит на море.',
        bio: 'Прожила на острове три зимы, ведёт дневник наблюдений за Хроно-приливом.',
        arcSummary: 'Учится доверять Лео и перестаёт нести вину смотрителя в одиночку.',
        expressions: [
          { id: 'aria_neutral', name: 'Задумчивая', codeTag: 'neutral', status: 'ready', moodColor: '#f472b6' },
          { id: 'aria_smile', name: 'Тёплая улыбка', codeTag: 'smile', status: 'ready', moodColor: '#34d399' },
          { id: 'aria_worried', name: 'Тревожная', codeTag: 'worried', status: 'sketch', moodColor: '#fb7185' }
        ]
      },
      {
        id: 'char_warden',
        name: 'Голос из тумана',
        shortTag: 'voice',
        role: 'antagonist',
        color: '#a78bfa',
        archetype: 'Эхо Хроно-прилива',
        voiceNotes: 'Медленный, чуть архаичный ритм речи, повторяющиеся метафоры времени и соли.',
        bio: 'Неизвестный собеседник по радиочастоте маяка.',
        arcSummary: 'Оказывается отпечатком прошлого смотрителя.',
        expressions: [
          { id: 'warden_shadow', name: 'Силуэт', codeTag: 'shadow', status: 'planned', moodColor: '#a78bfa' }
        ]
      }
    ],
    relationships: [
      {
        id: 'rel_1',
        fromCharId: 'char_leo',
        toCharId: 'char_aria',
        label: 'Друзья детства → Доверие',
        affinityDefault: 45,
        linkedVarId: 'var_aria_trust',
        notes: 'При доверии >= 3 Ария открывает секретную полку в холле.'
      },
      {
        id: 'rel_2',
        fromCharId: 'char_aria',
        toCharId: 'char_warden',
        label: 'Тайная сделка / Страх',
        affinityDefault: -20,
        notes: 'Ария слышала голос по рации, но боялась рассказать Лео.'
      }
    ],
    assets: [
      {
        id: 'bg_pier',
        name: 'Северный Причал (Туман)',
        codeTag: 'bg_pier_mist',
        kind: 'bg',
        status: 'ready',
        colorPreview: 'linear-gradient(135deg, #1e293b 0%, #334155 55%, #0f172a 100%)',
        owner: 'Арт-лид',
        notes: 'Сырой деревянный пирс, вдали силуэт маяка.'
      },
      {
        id: 'bg_hall',
        name: 'Холл Маяка (Свечи)',
        codeTag: 'bg_lighthouse_hall',
        kind: 'bg',
        status: 'wip',
        colorPreview: 'linear-gradient(135deg, #2b1d2e 0%, #432844 50%, #17131f 100%)',
        owner: 'Фоновик',
        notes: 'Винтовая лестница, карты на столе, тёплый свет лампы.'
      },
      {
        id: 'bg_tower',
        name: 'Зал Линзы (Шторм)',
        codeTag: 'bg_storm_tower',
        kind: 'bg',
        status: 'placeholder',
        colorPreview: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 60%, #090d16 100%)',
        owner: 'Фоновик',
        notes: 'Стеклянный купол и вспышки молнии за окном.'
      },
      {
        id: 'cg_lantern',
        name: 'CG: Фонарь над пропастью',
        codeTag: 'cg_lantern_cliff',
        kind: 'cg',
        status: 'planned',
        colorPreview: 'linear-gradient(135deg, #3b0764 0%, #db2777 65%, #1e1b4b 100%)',
        owner: 'CG-художник',
        notes: 'Ключевая сцена в руте Арии.'
      },
      {
        id: 'bgm_mist',
        name: 'Тема тумана (Фортепиано)',
        codeTag: 'bgm_mist_piano',
        kind: 'bgm',
        status: 'ready',
        owner: 'Композитор',
        notes: 'Медленный эмбиент 72 BPM.'
      },
      {
        id: 'sfx_bell',
        name: 'Медный колокол маяка',
        codeTag: 'sfx_copper_bell',
        kind: 'sfx',
        status: 'ready',
        owner: 'Саунд-дизайнер',
        notes: 'Одиночный гулкий удар с длинным хвостом.'
      }
    ],
    lore: [
      {
        id: 'lore_1',
        title: 'Северный Причал',
        category: 'location',
        tags: ['локация', 'причал', 'туман'],
        summary: 'Единственная гавань острова Олдер, куда приходит утренний паром.',
        playerKnowledge: 'Построен в 1924 году. В шторм волны полностью заливают нижние сваи.',
        authorSecret: 'Под третьей опорой причала спрятан старый водонепроницаемый контейнер смотрителя.'
      },
      {
        id: 'lore_2',
        title: 'Хроно-прилив',
        category: 'mystery',
        tags: ['хроно-прилив', 'линза', 'туман'],
        summary: 'Редкое явление, при котором свет маяка отражает события прошлых десятилетий.',
        playerKnowledge: 'Местные называют это «солёным миражом» и стараются не смотреть в воду ночью.',
        authorSecret: 'Линза Френеля работает как резонатор памяти, только если заведена медным ключом.'
      },
      {
        id: 'lore_3',
        title: 'Зашифрованный журнал',
        category: 'item',
        tags: ['журнал', 'улика', 'ключ'],
        summary: 'Кожаная тетрадь смотрителя с морскими координатами и отметками времени.',
        playerKnowledge: 'Страницы заполнены цифрами, не похожими на обычные сводки погоды.',
        authorSecret: 'Последние три даты в журнале относятся к будущему, а не к прошлому.',
        unlockVarId: 'var_clue_found'
      }
    ],
    timeline: [
      {
        id: 'tl_1',
        title: 'Исчезновение смотрителя',
        track: 'Предыстория',
        dateLabel: 'Ночь до старта',
        orderIndex: 1,
        summary: 'Смотритель оставляет журнал и поднимается к линзе перед началом Хроно-прилива.',
        involvedCharIds: ['char_warden'],
        status: 'polished'
      },
      {
        id: 'tl_2',
        title: 'Прибытие парома и встреча на причале',
        track: 'Основной сюжет',
        dateLabel: 'День 1 · 17:40',
        orderIndex: 2,
        summary: 'Лео находит Арию у причала среди густого тумана.',
        linkedNodeId: 'node_pier',
        involvedCharIds: ['char_leo', 'char_aria'],
        status: 'polished'
      },
      {
        id: 'tl_3',
        title: 'Осмотр стола смотрителя',
        track: 'Ветка расследования',
        dateLabel: 'День 1 · 18:15',
        orderIndex: 3,
        summary: 'Проверка журнала и поиск медного ключа в холле.',
        linkedNodeId: 'node_hall',
        involvedCharIds: ['char_leo', 'char_aria'],
        status: 'writing'
      },
      {
        id: 'tl_4',
        title: 'Откровенный разговор на балконе',
        track: 'Рут Арии',
        dateLabel: 'День 1 · 19:00',
        orderIndex: 4,
        summary: 'Ария делится страхом перед ночной рацией, если доверие >= 2.',
        linkedNodeId: 'node_aria_balcony',
        involvedCharIds: ['char_aria', 'char_leo'],
        status: 'draft'
      }
    ],
    nodes: [
      {
        id: 'node_pier',
        title: '01. Северный Причал',
        kind: 'scene',
        chapterId: 'ch_1',
        routeTag: 'Main',
        status: 'polished',
        position: { x: 80, y: 180 },
        summary: 'Знакомство с атмосферой острова и первая встреча с Арией.',
        defaultBgAssetId: 'bg_pier',
        defaultBgmAssetId: 'bgm_mist',
        blocks: [
          { id: 'b1', kind: 'audio', bgmAssetId: 'bgm_mist', sfxAssetId: 'sfx_bell', text: 'Звучит одиночный удар колокола, переходящий в тему тумана.' },
          { id: 'b2', kind: 'narration', text: l1 },
          { id: 'b3', kind: 'dialogue', speakerId: 'char_aria', expressionId: 'aria_worried', slot: 'center', text: l2, voiceCue: 'aria_001.ogg' },
          { id: 'b4', kind: 'dialogue', speakerId: 'char_leo', expressionId: 'leo_neutral', slot: 'left', text: l3 },
          { id: 'b5', kind: 'dialogue', speakerId: 'char_aria', expressionId: 'aria_neutral', slot: 'center', text: l4 }
        ],
        choices: [
          {
            id: 'ch_comfort',
            text: 'Поддержать Арию и пообещать разобраться вместе',
            targetNodeId: 'node_hall',
            choiceTag: 'flirt',
            effects: [
              { id: 'ef_1', variableId: 'var_aria_trust', operator: 'add', value: 1 }
            ]
          },
          {
            id: 'ch_investigate',
            text: 'Сразу потребовать показать зашифрованный журнал',
            targetNodeId: 'node_hall',
            choiceTag: 'clue',
            effects: [
              { id: 'ef_2', variableId: 'var_clue_found', operator: 'set', value: true }
            ]
          }
        ]
      },
      {
        id: 'node_hall',
        title: '02. Холл Маяка',
        kind: 'scene',
        chapterId: 'ch_2',
        routeTag: 'Main',
        status: 'writing',
        position: { x: 430, y: 180 },
        summary: 'Осмотр холла: можно обыскать стол или поговорить с Арией.',
        defaultBgAssetId: 'bg_hall',
        defaultBgmAssetId: 'bgm_mist',
        blocks: [
          { id: 'b6', kind: 'stage', bgAssetId: 'bg_hall', transition: 'dissolve', text: 'Смена фона на тёплый холл маяка.' },
          { id: 'b7', kind: 'narration', text: 'Внутри пахнет мокрой солью и керосином. На круглом столе разложен зашифрованный журнал.' },
          { id: 'b8', kind: 'dialogue', speakerId: 'char_leo', expressionId: 'leo_tense', slot: 'left', text: 'Лестница наверх закрыта на тяжёлый замок. Нужно понять, что происходило перед самым штормом.' }
        ],
        choices: [
          {
            id: 'ch_search_desk',
            text: 'Обыскать тайник под столом смотрителя',
            targetNodeId: 'node_desk_key',
            choiceTag: 'key',
            effects: [
              { id: 'ef_3', variableId: 'var_has_key', operator: 'set', value: true },
              { id: 'ef_4', variableId: 'var_clue_found', operator: 'set', value: true }
            ]
          },
          {
            id: 'ch_talk_aria',
            text: 'Выйти с Арией на балкон и расспросить о рации',
            targetNodeId: 'node_aria_balcony',
            choiceTag: 'flirt',
            condition: {
              mode: 'all',
              clauses: [{ id: 'cl_1', variableId: 'var_aria_trust', operator: '>=', value: 2 }]
            },
            effects: [
              { id: 'ef_5', variableId: 'var_aria_trust', operator: 'add', value: 2 }
            ]
          },
          {
            id: 'ch_rush_stairs',
            text: 'Попытаться выбить замок и прорваться к линзе без ключа',
            targetNodeId: 'node_tower_gate',
            choiceTag: 'risk',
            effects: []
          }
        ]
      },
      {
        id: 'node_desk_key',
        title: '03A. Тайник и Ключ',
        kind: 'scene',
        chapterId: 'ch_2',
        routeTag: 'Mystery',
        status: 'writing',
        position: { x: 790, y: 40 },
        summary: 'Лео находит медный ключ и узнаёт о Хроно-приливе.',
        defaultBgAssetId: 'bg_hall',
        blocks: [
          { id: 'b9', kind: 'narration', text: 'Под двойным дном ящика блестит холодный медный ключ. Рядом — записка о феномене Хроно-прилива.' },
          { id: 'b10', kind: 'dialogue', speakerId: 'char_aria', expressionId: 'aria_smile', slot: 'right', text: 'Ты нашёл его! Теперь дверь в Зал Линзы откроется.' }
        ],
        choices: [],
        nextNodeId: 'node_tower_gate'
      },
      {
        id: 'node_aria_balcony',
        title: '03B. Балкон в тумане',
        kind: 'scene',
        chapterId: 'ch_2',
        routeTag: 'Aria Route',
        status: 'draft',
        position: { x: 790, y: 220 },
        summary: 'Сцена доверия с Арией, открывающая правду о ночной передаче.',
        defaultBgAssetId: 'bg_pier',
        blocks: [
          { id: 'b11', kind: 'dialogue', speakerId: 'char_aria', expressionId: 'aria_worried', slot: 'center', text: 'Каждую полночь на частоте маяка звучит голос. Он знает, что случится до рассвета.' },
          { id: 'b12', kind: 'dialogue', speakerId: 'char_aria', expressionId: 'aria_smile', slot: 'center', text: 'Возьми запасной медный ключ. Я доверяю только тебе.' },
          {
            id: 'b13',
            kind: 'set_var',
            text: 'Ария передаёт Лео медный ключ.',
            mutations: [{ id: 'm_key', variableId: 'var_has_key', operator: 'set', value: true }]
          }
        ],
        choices: [],
        nextNodeId: 'node_tower_gate'
      },
      {
        id: 'node_tower_gate',
        title: '04. Проверка у Линзы',
        kind: 'condition',
        chapterId: 'ch_2',
        routeTag: 'Main',
        status: 'polished',
        position: { x: 1140, y: 180 },
        summary: 'Автоматическое ветвление по наличию ключа и улики.',
        defaultBgAssetId: 'bg_tower',
        blocks: [
          { id: 'b14', kind: 'narration', text: 'Под куполом маяка бушует электрический шторм. Замок ждёт решения.' }
        ],
        choices: [],
        conditionBranches: [
          {
            id: 'cb_true',
            label: 'Есть ключ И найдена улика',
            condition: {
              mode: 'all',
              clauses: [
                { id: 'c_k', variableId: 'var_has_key', operator: '==', value: true },
                { id: 'c_c', variableId: 'var_clue_found', operator: '==', value: true }
              ]
            },
            targetNodeId: 'node_end_true'
          },
          {
            id: 'cb_aria',
            label: 'Высокое доверие Арии (>= 3)',
            condition: {
              mode: 'all',
              clauses: [{ id: 'c_a', variableId: 'var_aria_trust', operator: '>=', value: 3 }]
            },
            targetNodeId: 'node_end_good'
          }
        ],
        nextNodeId: 'node_end_bad'
      },
      {
        id: 'node_end_true',
        title: 'Финал: Рассвет над Линзой',
        kind: 'ending',
        endingKind: 'true',
        chapterId: 'ch_3',
        routeTag: 'Mystery',
        status: 'polished',
        position: { x: 1500, y: 30 },
        summary: 'Истинная концовка: тайна Хроно-прилива раскрыта, смотритель спасён.',
        defaultBgAssetId: 'bg_tower',
        blocks: [
          { id: 'b15', kind: 'dialogue', speakerId: 'char_warden', expressionId: 'warden_shadow', slot: 'center', text: 'Вы сумели синхронизировать журнал и линзу. Время снова течёт ровно.' },
          { id: 'b16', kind: 'narration', text: 'ИСТИННАЯ КОНЦОВКА — Свет маяка прорезает туман, возвращая утренний паром.' }
        ],
        choices: []
      },
      {
        id: 'node_end_good',
        title: 'Финал: Обещание на причале',
        kind: 'ending',
        endingKind: 'good',
        chapterId: 'ch_3',
        routeTag: 'Aria Route',
        status: 'writing',
        position: { x: 1500, y: 200 },
        summary: 'Хорошая концовка ветки Арии.',
        defaultBgAssetId: 'bg_pier',
        blocks: [
          { id: 'b17', kind: 'dialogue', speakerId: 'char_aria', expressionId: 'aria_smile', slot: 'center', text: 'Когда туман рассеется, мы всё равно останемся на этом берегу вместе.' },
          { id: 'b18', kind: 'narration', text: 'ХОРОШАЯ КОНЦОВКА (Рут Арии) — Шторм отступает перед теплом двоих.' }
        ],
        choices: []
      },
      {
        id: 'node_end_bad',
        title: 'Финал: Запертые в тумане',
        kind: 'ending',
        endingKind: 'bad',
        chapterId: 'ch_3',
        routeTag: 'Main',
        status: 'draft',
        position: { x: 1500, y: 370 },
        summary: 'Плохая концовка: дверь не поддалась, маяк погас.',
        defaultBgAssetId: 'bg_tower',
        blocks: [
          { id: 'b19', kind: 'narration', text: 'Без медного ключа механизм заклинило. Хроно-прилив поглотил вершину башни.' },
          { id: 'b20', kind: 'narration', text: 'ПЛОХАЯ КОНЦОВКА — Попробуйте собрать больше доверия или улик.' }
        ],
        choices: []
      }
    ],
    localization: {
      'node:node_pier:block:b2': {
        key: 'node:node_pier:block:b2',
        context: '01. Северный Причал · Нарратив',
        sourceText: l1,
        sourceHash: hashText(l1),
        translations: {
          en: {
            text: 'Fog swallowed the North Pier earlier than usual. The lighthouse copper bell tolled once — and fell silent.',
            sourceHash: hashText(l1),
            status: 'done'
          }
        }
      },
      'node:node_pier:block:b3': {
        key: 'node:node_pier:block:b3',
        context: '01. Северный Причал · Ария',
        sourceText: l2,
        sourceHash: hashText(l2),
        translations: {
          en: {
            text: 'You came after all, Leo. I thought the morning ferry was cancelled.',
            sourceHash: 'outdated_hash_demo',
            status: 'needs_update'
          }
        }
      }
    }
  };
}

export function createEmptyProject(lang: AppLanguage, variant: 'empty' | 'vn' | 'mystery'): NovelProject {
  const now = new Date().toISOString();
  const isRu = lang === 'ru';
  const startId = uid('node');

  if (variant === 'empty') {
    return {
      version: 1,
      id: uid('proj'),
      createdAt: now,
      updatedAt: now,
      settings: {
        title: isRu ? 'Новая новелла' : 'Untitled Novel',
        author: '',
        genre: isRu ? 'Визуальная новелла' : 'Visual Novel',
        targetEngine: 'renpy',
        baseLanguage: lang,
        languages: [lang],
        textboxMaxChars: 180,
        textboxMaxLines: 3,
        wordsPerMinute: 180
      },
      startNodeId: startId,
      chapters: [
        { id: 'ch_1', title: isRu ? 'Глава 1' : 'Chapter 1', color: '#6366f1', order: 1, summary: '' }
      ],
      variables: [],
      characters: [
        {
          id: 'char_mc',
          name: isRu ? 'Главный герой' : 'Protagonist',
          shortTag: 'mc',
          role: 'protagonist',
          color: '#38bdf8',
          archetype: '',
          voiceNotes: '',
          bio: '',
          arcSummary: '',
          expressions: [{ id: uid('exp'), name: isRu ? 'Обычный' : 'Neutral', codeTag: 'neutral', status: 'planned', moodColor: '#38bdf8' }]
        }
      ],
      relationships: [],
      assets: [],
      lore: [],
      timeline: [],
      nodes: [
        {
          id: startId,
          title: isRu ? '01. Начало истории' : '01. Opening Scene',
          kind: 'scene',
          chapterId: 'ch_1',
          routeTag: 'Main',
          status: 'draft',
          position: { x: 160, y: 180 },
          summary: '',
          blocks: [
            {
              id: uid('blk'),
              kind: 'narration',
              text: isRu ? 'Начните писать первую сцену здесь…' : 'Start writing your opening scene here…'
            }
          ],
          choices: []
        }
      ],
      localization: {}
    };
  }

  const demo = createDemoProject();
  if (variant === 'mystery') {
    demo.id = uid('proj');
    demo.settings.title = isRu ? 'Новый детектив' : 'New Mystery Case';
    return demo;
  }
  demo.id = uid('proj');
  demo.settings.title = isRu ? 'Новая визуальная новелла' : 'New Visual Novel';
  return demo;
}
