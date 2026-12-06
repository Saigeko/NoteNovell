import React, { useMemo } from 'react';
import { AlertTriangle, Image as ImageIcon, Music, Volume2 } from 'lucide-react';
import {
  AppLanguage,
  Character,
  DialogueBlock,
  NovelProject,
  StageSlot,
  StoryNode
} from '../types/project';

interface StagePreviewProps {
  project: NovelProject;
  node: StoryNode;
  activeBlockId?: string | null;
  lang: AppLanguage;
  showChoices?: boolean;
  onSelectChoice?: (choiceId: string) => void;
}

interface StageOccupant {
  character: Character;
  expressionName: string;
  dataUrl?: string;
  moodColor: string;
  isSpeaking: boolean;
}

export const StagePreview: React.FC<StagePreviewProps> = ({
  project,
  node,
  activeBlockId,
  lang,
  showChoices = false,
  onSelectChoice
}) => {
  const isRu = lang === 'ru';

  const activeIndex = useMemo(() => {
    if (!activeBlockId) return Math.max(0, node.blocks.length - 1);
    const idx = node.blocks.findIndex((b) => b.id === activeBlockId);
    return idx >= 0 ? idx : Math.max(0, node.blocks.length - 1);
  }, [node.blocks, activeBlockId]);

  const stageState = useMemo(() => {
    let bgAssetId = node.defaultBgAssetId;
    let bgmAssetId = node.defaultBgmAssetId;
    let sfxAssetId: string | undefined;
    const slots: Partial<Record<Exclude<StageSlot, 'hide'>, StageOccupant>> = {};
    const charMap = new Map(project.characters.map((c) => [c.id, c]));

    const limit = Math.min(activeIndex, node.blocks.length - 1);
    for (let i = 0; i <= limit; i++) {
      const blk = node.blocks[i];
      if (!blk) continue;
      if (blk.bgAssetId) bgAssetId = blk.bgAssetId;
      if (blk.bgmAssetId) bgmAssetId = blk.bgmAssetId;
      if (i === limit && blk.sfxAssetId) sfxAssetId = blk.sfxAssetId;

      if (blk.speakerId && charMap.has(blk.speakerId)) {
        const ch = charMap.get(blk.speakerId)!;
        const exp =
          ch.expressions.find((e) => e.id === blk.expressionId) || ch.expressions[0];

        // Remove character from previous slot if moving
        for (const s of ['left', 'center', 'right'] as const) {
          if (slots[s]?.character.id === ch.id) {
            delete slots[s];
          }
        }
        if (blk.slot !== 'hide') {
          const slotKey: Exclude<StageSlot, 'hide'> = blk.slot || 'center';
          slots[slotKey] = {
            character: ch,
            expressionName: exp?.name || 'Neutral',
            dataUrl: exp?.dataUrl,
            moodColor: exp?.moodColor || ch.color,
            isSpeaking: i === limit
          };
        }
      }
    }

    const currentBlock: DialogueBlock | undefined = node.blocks[limit];
    return { bgAssetId, bgmAssetId, sfxAssetId, slots, currentBlock };
  }, [node, activeIndex, project.characters]);

  const bgAsset = project.assets.find((a) => a.id === stageState.bgAssetId);
  const bgmAsset = project.assets.find((a) => a.id === stageState.bgmAssetId);
  const sfxAsset = project.assets.find((a) => a.id === stageState.sfxAssetId);

  const cur = stageState.currentBlock;
  const speaker = cur?.speakerId ? project.characters.find((c) => c.id === cur.speakerId) : undefined;
  const text = cur?.text || '';
  const maxChars = project.settings.textboxMaxChars || 180;
  const maxLines = project.settings.textboxMaxLines || 3;
  const lineCount = text ? text.split('\n').length : 0;
  const isOverflow = (cur?.kind === 'dialogue' || cur?.kind === 'narration') && (text.length > maxChars || lineCount > maxLines);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 16:9 Stage Frame */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: 10,
          overflow: 'hidden',
          border: '1px solid var(--border-strong)',
          background: bgAsset?.dataUrl
            ? `#090d16 url(${bgAsset.dataUrl}) center/cover no-repeat`
            : bgAsset?.colorPreview || 'linear-gradient(135deg, #111827 0%, #1e1b4b 60%, #090d16 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end'
        }}
      >
        {/* Top Stage HUD */}
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            right: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
            pointerEvents: 'none'
          }}
        >
          <span className="badge" style={{ background: 'rgba(9,13,22,0.78)', backdropFilter: 'blur(4px)' }}>
            <ImageIcon size={11} /> {bgAsset ? bgAsset.name : isRu ? 'Фон не выбран' : 'No background'}
          </span>
          <div style={{ display: 'flex', gap: 5 }}>
            {bgmAsset && (
              <span className="badge badge-accent" style={{ background: 'rgba(9,13,22,0.82)' }}>
                <Music size={11} /> {bgmAsset.codeTag}
              </span>
            )}
            {sfxAsset && (
              <span className="badge badge-ok" style={{ background: 'rgba(9,13,22,0.82)' }}>
                <Volume2 size={11} /> {sfxAsset.codeTag}
              </span>
            )}
          </div>
        </div>

        {/* Character Sprite Slots */}
        <div
          style={{
            position: 'absolute',
            inset: '26px 14px 36% 14px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            alignItems: 'end',
            gap: 8,
            pointerEvents: 'none'
          }}
        >
          {(['left', 'center', 'right'] as const).map((slotKey) => {
            const occ = stageState.slots[slotKey];
            if (!occ) return <div key={slotKey} />;
            return (
              <div
                key={slotKey}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: '100%',
                  opacity: occ.isSpeaking || !speaker ? 1 : 0.65,
                  transform: occ.isSpeaking ? 'scale(1.03)' : 'scale(0.96)',
                  transition: 'all 0.2s ease'
                }}
              >
                {occ.dataUrl ? (
                  <img
                    src={occ.dataUrl}
                    alt={occ.character.name}
                    style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain', filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.65))' }}
                  />
                ) : (
                  <div
                    style={{
                      width: 82,
                      height: '88%',
                      minHeight: 74,
                      borderRadius: '44px 44px 8px 8px',
                      background: `linear-gradient(180deg, ${occ.moodColor}55 0%, ${occ.character.color}22 100%)`,
                      border: `2px solid ${occ.isSpeaking ? occ.character.color : 'rgba(255,255,255,0.18)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 6,
                      textAlign: 'center',
                      boxShadow: occ.isSpeaking ? `0 0 22px ${occ.character.color}44` : 'none'
                    }}
                  >
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: occ.character.color,
                        color: '#090d16',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 4
                      }}
                    >
                      {occ.character.name.slice(0, 1).toUpperCase()}
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#f8fafc' }}>
                      {occ.character.name}
                    </span>
                    <span style={{ fontSize: 9, color: '#cbd5e1', opacity: 0.9 }}>
                      [{occ.expressionName}]
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Optional Interactive Choices Overlay */}
        {showChoices && node.choices.length > 0 && (
          <div
            style={{
              position: 'relative',
              zIndex: 5,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              padding: '0 24px 8px 24px'
            }}
          >
            {node.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChoice?.(ch.id)}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(129, 140, 248, 0.55)',
                  color: '#f8fafc',
                  padding: '6px 12px',
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: 500,
                  textAlign: 'center'
                }}
              >
                {ch.text}
              </button>
            ))}
          </div>
        )}

        {/* VN Dialogue Textbox */}
        <div
          style={{
            position: 'relative',
            zIndex: 4,
            margin: '0 10px 10px 10px',
            padding: '10px 14px',
            borderRadius: 9,
            background: 'rgba(9, 12, 20, 0.88)',
            backdropFilter: 'blur(6px)',
            border: isOverflow ? '1px solid var(--warning)' : '1px solid rgba(148, 163, 184, 0.25)',
            minHeight: 74
          }}
        >
          {speaker && (
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: speaker.color,
                marginBottom: 4
              }}
            >
              {speaker.name}
            </div>
          )}
          <div
            style={{
              fontSize: 12.5,
              lineHeight: 1.45,
              color: cur?.kind === 'stage' || cur?.kind === 'audio' ? '#94a3b8' : '#f1f5f9',
              fontStyle: cur?.kind === 'narration' || cur?.kind === 'stage' ? 'italic' : 'normal',
              whiteSpace: 'pre-wrap'
            }}
          >
            {cur ? cur.text || (isRu ? '(Пустая строка)' : '(Empty line)') : isRu ? 'Сцена пуста' : 'Empty scene'}
          </div>
        </div>
      </div>

      {/* Textbox Metrics & Audio Preview */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>
            {text.length} / {maxChars} {isRu ? 'симв.' : 'chars'} • {lineCount} / {maxLines} {isRu ? 'стр.' : 'lines'}
          </span>
          {isOverflow && (
            <span className="badge badge-warn">
              <AlertTriangle size={11} /> {isRu ? 'Переполнение текстбокса' : 'Overflow'}
            </span>
          )}
        </div>
        {bgmAsset?.dataUrl && (
          <audio controls src={bgmAsset.dataUrl} style={{ height: 26, maxWidth: 190 }} />
        )}
      </div>
    </div>
  );
};
