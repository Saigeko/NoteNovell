import React, { useMemo, useState } from 'react';
import { FileAudio, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { createTranslator } from '../i18n/translations';
import { AssetKind, AssetStatus } from '../types/project';

export const AssetsView: React.FC = () => {
  const { project, uiLang, addAsset, updateAsset, deleteAsset } = useProjectStore();
  const t = createTranslator(uiLang);
  const isRu = uiLang === 'ru';
  const [kindFilter, setKindFilter] = useState<AssetKind | 'all'>('all');

  const usageMap = useMemo(() => {
    const map = new Map<string, number>();
    const inc = (id?: string) => {
      if (!id) return;
      map.set(id, (map.get(id) || 0) + 1);
    };
    for (const node of project.nodes) {
      inc(node.defaultBgAssetId);
      inc(node.defaultBgmAssetId);
      for (const blk of node.blocks) {
        inc(blk.bgAssetId);
        inc(blk.bgmAssetId);
        inc(blk.sfxAssetId);
      }
    }
    return map;
  }, [project.nodes]);

  const handlePickFile = async (assetId: string, kind: AssetKind) => {
    if (!window.electronAPI) return;
    const filterKind = kind === 'bgm' || kind === 'sfx' ? 'audio' : 'image';
    const picked = await window.electronAPI.pickAssetFile(filterKind);
    if (!picked) return;
    updateAsset(assetId, {
      filePath: picked.filePath,
      dataUrl: picked.dataUrl,
      status: 'ready'
    });
  };

  const visible = kindFilter === 'all' ? project.assets : project.assets.filter((a) => a.kind === kindFilter);

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t('assetsTitle')}</h2>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            {isRu
              ? 'Фоны, CG, музыка и звуки с автоподсчётом использований в сценарии и статусами готовности.'
              : 'Backgrounds, CGs, BGM, and SFX with automatic script usage count and production status.'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as AssetKind | 'all')}>
            <option value="all">All ({project.assets.length})</option>
            <option value="bg">Background (BG)</option>
            <option value="cg">CG</option>
            <option value="bgm">Music (BGM)</option>
            <option value="sfx">Sound (SFX)</option>
            <option value="ui">UI</option>
          </select>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              addAsset({
                name: isRu ? 'Новый ассет' : 'New Asset',
                codeTag: `asset_${project.assets.length + 1}`,
                kind: kindFilter === 'all' ? 'bg' : kindFilter,
                status: 'planned',
                notes: ''
              })
            }
          >
            <Plus size={13} /> {t('addAsset')}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {visible.map((asset) => {
          const isAudio = asset.kind === 'bgm' || asset.kind === 'sfx';
          const usages = usageMap.get(asset.id) || 0;

          return (
            <div key={asset.id} className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  height: isAudio ? 56 : 112,
                  borderRadius: 7,
                  background: asset.dataUrl && !isAudio
                    ? `#0b0d13 url(${asset.dataUrl}) center/cover no-repeat`
                    : asset.colorPreview || 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 8
                }}
              >
                {isAudio && asset.dataUrl ? (
                  <audio controls src={asset.dataUrl} style={{ width: '100%', height: 34 }} />
                ) : isAudio ? (
                  <FileAudio size={22} color="#818cf8" />
                ) : !asset.dataUrl ? (
                  <span style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 600 }}>{asset.codeTag}</span>
                ) : null}
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  value={asset.name}
                  onChange={(e) => updateAsset(asset.id, { name: e.target.value })}
                  style={{ flex: 1, fontWeight: 700 }}
                />
                <select
                  value={asset.kind}
                  onChange={(e) => updateAsset(asset.id, { kind: e.target.value as AssetKind })}
                  style={{ width: 72 }}
                >
                  <option value="bg">bg</option>
                  <option value="cg">cg</option>
                  <option value="bgm">bgm</option>
                  <option value="sfx">sfx</option>
                  <option value="ui">ui</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  value={asset.codeTag}
                  onChange={(e) => updateAsset(asset.id, { codeTag: e.target.value })}
                  style={{ flex: 1, fontSize: 11.5, color: '#93c5fd' }}
                />
                <select
                  value={asset.status}
                  onChange={(e) => updateAsset(asset.id, { status: e.target.value as AssetStatus })}
                  style={{ width: 108, fontSize: 11.5 }}
                >
                  <option value="planned">planned</option>
                  <option value="placeholder">placeholder</option>
                  <option value="wip">wip</option>
                  <option value="ready">ready</option>
                </select>
              </div>

              <input
                value={asset.notes}
                onChange={(e) => updateAsset(asset.id, { notes: e.target.value })}
                placeholder={isRu ? 'Комментарий для художника / композитора…' : 'Notes for artist / composer…'}
                style={{ fontSize: 11.5 }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                <span className="badge">{t('usedInCount')}: {usages}</span>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button type="button" className="btn btn-sm" onClick={() => handlePickFile(asset.id, asset.kind)}>
                    <ImagePlus size={12} /> {t('pickFile')}
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteAsset(asset.id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
