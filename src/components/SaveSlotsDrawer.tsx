import {
  Clock,
  Download,
  FolderOpen,
  Heart,
  MapPin,
  QrCode,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import type { Campaign, SaveSlot } from '../types/game';

interface SaveSlotsDrawerProps {
  open: boolean;
  campaign: Campaign | null;
  slots: SaveSlot[];
  onClose: () => void;
  onCreateSave: (slotName: string) => void;
  onLoadSave: (slot: SaveSlot) => void;
  onDeleteSave: (slotId: string) => void;
  onExportJson: () => void;
  onImportJson: (rawJson: string) => void;
  onOpenQrSync?: () => void;
}

export function SaveSlotsDrawer({
  open,
  campaign,
  slots,
  onClose,
  onCreateSave,
  onLoadSave,
  onDeleteSave,
  onExportJson,
  onImportJson,
  onOpenQrSync,
}: SaveSlotsDrawerProps) {
  const { tr, fmtDate } = useI18n();
  const [slotName, setSlotName] = useState('');
  const [confirmLoadId, setConfirmLoadId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && campaign) {
      setSlotName(
        `${tr('Cap.', 'Ch.', 'Ch.')} ${campaign.currentChapter} · ${campaign.currentLocation} (T${campaign.turnCount})`,
      );
      setConfirmLoadId(null);
      setConfirmDeleteId(null);
    }
  }, [open, campaign, tr]);

  if (!open || !campaign) return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportJson(text);
    e.target.value = '';
  };

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="animate-drawer-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-[var(--text-primary)]">
              {tr('Salvamentos & Memória', 'Saves & Memory', 'Sauvegardes & Mémoire')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {tr(
                'Pontos salvos preservam toda a Bíblia do Mundo, NPCs, fatos e histórico.',
                'Save points preserve your entire World Bible, NPCs, facts, and log.',
                'Les sauvegardes préservent toute la Bible du Monde, PNJ, faits et historique.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Create Checkpoint */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-5">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            {tr('Novo Ponto de Salvamento', 'New Save Point', 'Nouveau Point de Sauvegarde')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={slotName}
              onChange={(e) => setSlotName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && slotName.trim()) {
                  onCreateSave(slotName);
                }
              }}
              placeholder={tr('Nome do ponto salvo...', 'Save point name...', 'Nom de la sauvegarde...')}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => onCreateSave(slotName)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{tr('Salvar', 'Save', 'Sauver')}</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            {tr(
              'Armazenado em IndexedDB para aguentar crônicas com centenas de turnos sem limite.',
              'Stored in IndexedDB to support chronicles with hundreds of turns effortlessly.',
              'Stocké dans IndexedDB pour supporter des chroniques de centaines de tours.',
            )}
          </p>
        </div>

        {/* Saved Slots List */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <span>
              {tr('Pontos Salvos', 'Saved Points', 'Sauvegardes')} ({slots.length})
            </span>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {tr('Auto-save ativo', 'Auto-save active', 'Auto-save actif')}
            </span>
          </div>

          {slots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs leading-relaxed text-[var(--text-muted)]">
              {tr(
                'Nenhum ponto manual salvo ainda. Crie um salvamento antes de escolhas decisivas ou para guardar capítulos favoritos.',
                'No manual saves yet. Create a checkpoint before key choices or to keep favorite chapters.',
                'Aucune sauvegarde manuelle. Créez un point avant les choix décisifs.',
              )}
            </div>
          ) : (
            slots.map((slot) => {
              const confirmingLoad = confirmLoadId === slot.id;
              const confirmingDelete = confirmDeleteId === slot.id;
              return (
                <div
                  key={slot.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 transition hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {slot.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[var(--accent)]" />
                          {slot.location}
                        </span>
                        <span className="font-mono-tech">
                          {tr('Cap.', 'Ch.', 'Ch.')} {slot.chapter} · T{slot.turnCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3 w-3 text-[var(--danger)]" />
                          {slot.snapshot?.ruleset === 'dnd5e_2024'
                            ? `${slot.vigor}/${slot.maxVigor ?? slot.snapshot.player.maxVigor} ${tr('PV', 'HP', 'PV')}`
                            : `${Math.round((slot.vigor / Math.max(1, slot.maxVigor ?? slot.snapshot?.player?.maxVigor ?? 100)) * 100)}%`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                      <Clock className="h-3 w-3" />
                      {fmtDate(slot.savedAt, {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {confirmingDelete ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSave(slot.id);
                            setConfirmDeleteId(null);
                          }}
                          onMouseLeave={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[var(--danger)] bg-[var(--danger)]/15 px-2.5 py-1 text-[11px] font-semibold text-[var(--danger)]"
                        >
                          {tr('Confirmar?', 'Confirm?', 'Confirmer ?')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(slot.id)}
                          title={tr('Excluir ponto salvo', 'Delete save point', 'Supprimer')}
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {confirmingLoad ? (
                        <button
                          type="button"
                          onClick={() => {
                            onLoadSave(slot);
                            setConfirmLoadId(null);
                          }}
                          onMouseLeave={() => setConfirmLoadId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-contrast)]"
                        >
                          {tr('Confirmar Carga', 'Confirm Load', 'Confirmer')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmLoadId(slot.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                        >
                          <FolderOpen className="h-3 w-3" />
                          <span>{tr('Carregar', 'Load', 'Charger')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer QR Sync + Export / Import Backup */}
        <div
          className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {onOpenQrSync ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQrSync();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] py-2.5 text-xs font-semibold text-[var(--accent)] transition hover:brightness-110"
            >
              <QrCode className="h-4 w-4" />
              <span>
                {tr(
                  'Enviar / Receber por QR Code (PC ↔ Celular)',
                  'Send / Receive via QR Code (PC ↔ Phone)',
                  'Envoyer / Recevoir par QR Code (PC ↔ Mobile)',
                )}
              </span>
            </button>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{tr('Importar JSON', 'Import JSON', 'Importer JSON')}</span>
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{tr('Exportar JSON', 'Export JSON', 'Exporter JSON')}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
