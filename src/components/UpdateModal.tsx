import React from 'react';
import {
  ArrowUpCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Github,
  Info,
  RefreshCw,
  Scale,
  UserCheck,
  X
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { APP_META } from '../config/appMeta';
import { StudioConfig, UpdateCheckResult } from '../types/electron';
import { BrandIcon } from './BrandIcon';

interface UpdateBannerProps {
  updateInfo: UpdateCheckResult | null;
  dismissed: boolean;
  onOpenModal: () => void;
  onDismiss: () => void;
  onSkipVersion: (version: string) => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({
  updateInfo,
  dismissed,
  onOpenModal,
  onDismiss,
  onSkipVersion
}) => {
  const { uiLang } = useProjectStore();
  const isRu = uiLang === 'ru';

  if (!updateInfo || updateInfo.status !== 'update-available' || dismissed) {
    return null;
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '7px 14px',
        background: 'linear-gradient(90deg, rgba(79,70,229,0.28) 0%, rgba(14,165,233,0.18) 100%)',
        borderBottom: '1px solid rgba(129, 140, 248, 0.45)',
        fontSize: 12.5
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <ArrowUpCircle size={16} color="#818cf8" />
        <strong style={{ color: '#e0e7ff' }}>
          {isRu ? 'Доступно обновление!' : 'Update available!'}
        </strong>
        <span className="badge badge-accent">
          v{updateInfo.currentVersion} → {updateInfo.latestVersion}
        </span>
        {updateInfo.releaseName && (
          <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {updateInfo.releaseName}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenModal}>
          <Download size={12} /> {isRu ? 'Обновить / Подробнее' : 'Update / Details'}
        </button>
        {updateInfo.latestVersion && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onSkipVersion(updateInfo.latestVersion!)}
          >
            {isRu ? 'Пропустить версию' : 'Skip version'}
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={onDismiss} title="Close">
          <X size={13} />
        </button>
      </div>
    </div>
  );
};

interface AboutUpdateModalProps {
  config: StudioConfig;
  appVersion: string;
  updateInfo: UpdateCheckResult | null;
  checking: boolean;
  onSaveConfig: (next: StudioConfig) => Promise<void>;
  onCheckUpdates: (repoOverride?: string) => Promise<void>;
  onOpenExternal: (url: string) => void;
  onSkipVersion: (version: string) => void;
}

export const AboutUpdateModal: React.FC<AboutUpdateModalProps> = ({
  config,
  appVersion,
  updateInfo,
  checking,
  onSaveConfig,
  onCheckUpdates,
  onOpenExternal,
  onSkipVersion
}) => {
  const { aboutOpen, setAboutOpen, uiLang } = useProjectStore();
  const isRu = uiLang === 'ru';

  if (!aboutOpen) return null;

  return (
    <div className="modal-backdrop" onClick={() => setAboutOpen(false)}>
      <div
        className="modal-panel"
        style={{ width: 'min(600px, 94vw)', padding: 22, gap: 16, overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandIcon size={40} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 17 }}>{APP_META.name}</strong>
                <span className="badge badge-accent">v{appVersion}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {isRu ? 'Студия создания визуальных и ветвящихся новелл' : 'Visual Novel & Narrative Design IDE'}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setAboutOpen(false)}>
            <X size={14} />
          </button>
        </div>

        {/* Fixed Authorship, License & GitHub Info */}
        <div className="card" style={{ padding: 14, background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <UserCheck size={12} color="#38bdf8" /> {isRu ? 'Разработчик' : 'Developer'}
              </span>
              <strong style={{ fontSize: 13.5 }}>{APP_META.defaultAuthor}</strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Scale size={12} color="#10b981" /> {isRu ? 'Лицензия' : 'License'}
              </span>
              <strong style={{ fontSize: 13.5 }}>{APP_META.license} License</strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Github size={12} color="#a78bfa" /> GitHub
              </span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'flex-start', width: 'fit-content', padding: '3px 8px' }}
                onClick={() => onOpenExternal(APP_META.githubUrl)}
              >
                <span>{APP_META.defaultGithubRepo}</span>
                <ExternalLink size={11} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={config.autoCheckUpdates}
                onChange={(e) => onSaveConfig({ ...config, autoCheckUpdates: e.target.checked })}
              />
              {isRu ? 'Проверять обновления при запуске' : 'Auto-check updates on startup'}
            </label>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={checking}
              onClick={() => onCheckUpdates(APP_META.defaultGithubRepo)}
            >
              <RefreshCw size={13} /> {checking ? (isRu ? 'Проверка…' : 'Checking…') : (isRu ? 'Проверить обновления' : 'Check for Updates')}
            </button>
          </div>
        </div>

        {/* Update Status Card */}
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong style={{ fontSize: 13 }}>{isRu ? 'Статус обновлений' : 'Update Status'}</strong>

          {!updateInfo && (
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {isRu ? 'Нажмите «Проверить обновления», чтобы проверить последний релиз на GitHub.' : 'Click "Check for Updates" to inspect GitHub Releases.'}
            </div>
          )}

          {updateInfo?.status === 'update-available' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span className="badge badge-accent" style={{ fontSize: 12, padding: '4px 10px' }}>
                  <ArrowUpCircle size={14} /> {isRu ? 'Новая версия:' : 'New version:'} {updateInfo.latestVersion}
                </span>
                {updateInfo.publishedAt && (
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {new Date(updateInfo.publishedAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              {updateInfo.releaseName && (
                <div style={{ fontWeight: 700, fontSize: 14 }}>{updateInfo.releaseName}</div>
              )}

              {updateInfo.releaseNotes && (
                <pre
                  style={{
                    margin: 0,
                    padding: 10,
                    borderRadius: 8,
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12,
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                    maxHeight: 170,
                    overflowY: 'auto',
                    fontFamily: 'inherit'
                  }}
                >
                  {updateInfo.releaseNotes}
                </pre>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {updateInfo.downloadAssetUrl && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onOpenExternal(updateInfo.downloadAssetUrl!)}
                  >
                    <Download size={14} /> {isRu ? 'Скачать сборку' : 'Download Installer / Build'}
                  </button>
                )}
                {updateInfo.releaseUrl && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onOpenExternal(updateInfo.releaseUrl!)}
                  >
                    <ExternalLink size={14} /> {isRu ? 'Открыть релиз на GitHub' : 'Open GitHub Release'}
                  </button>
                )}
                {updateInfo.latestVersion && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onSkipVersion(updateInfo.latestVersion!)}
                  >
                    {isRu ? 'Пропустить версию' : 'Skip Version'}
                  </button>
                )}
              </div>
            </div>
          )}

          {updateInfo?.status === 'up-to-date' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6ee7b7', fontSize: 13 }}>
              <CheckCircle2 size={16} />
              <span>
                {isRu
                  ? `У вас актуальная версия (v${updateInfo.currentVersion}${updateInfo.latestVersion ? `, последний релиз ${updateInfo.latestVersion}` : ''}).`
                  : `You are up to date (v${updateInfo.currentVersion}).`}
              </span>
            </div>
          )}

          {updateInfo?.status === 'no-releases' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: 12.5 }}>
              <Info size={15} color="#38bdf8" />
              <span>
                {isRu
                  ? `В репозитории ${APP_META.defaultGithubRepo} пока нет опубликованных релизов (Releases).`
                  : `No published GitHub Releases found in ${APP_META.defaultGithubRepo} yet.`}
              </span>
            </div>
          )}

          {updateInfo?.status === 'error' && (
            <div style={{ fontSize: 12.5, color: '#fda4af' }}>
              {isRu ? 'Не удалось проверить обновления:' : 'Update check failed:'} {updateInfo.errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
