import {
  Box,
  Car,
  CheckCircle2,
  Coins,
  Hammer,
  Home,
  Layers,
  Shield,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  defaultBaseSuppliesForTheme,
  getSupplyMetaForTheme,
  STRONGHOLD_UPGRADE_CATALOG,
  SUPPLY_KEYS,
} from '../engine/rpgSystem';
import { fmtNumberForLang, pickLang } from '../i18n/pure';
import type { Campaign, LanguageId } from '../types/game';

interface BaseBlueprintModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  onClose: () => void;
  onBuildUpgrade: (upgradeId: string) => void;
  onOpenInventory: () => void;
  onOpenWorkbench?: () => void;
}

type BlueprintRoomId =
  | 'barricade'
  | 'depot'
  | 'medbay'
  | 'training'
  | 'workshop'
  | 'garage';

interface RoomDef {
  id: BlueprintRoomId;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle: string;
  accent: string;
  upgradeId?: string;
}

const ROOMS: RoomDef[] = [
  {
    id: 'barricade',
    x: 55,
    y: 52,
    w: 210,
    h: 138,
    title: 'Perímetro & Defesas',
    subtitle: 'Trancas, barricada e vigília',
    accent: '#4ade80',
    upgradeId: 'barricade',
  },
  {
    id: 'depot',
    x: 295,
    y: 52,
    w: 210,
    h: 138,
    title: 'Depósito & Suprimentos',
    subtitle: 'Estoque da base & recursos',
    accent: '#fbbf24',
  },
  {
    id: 'medbay',
    x: 535,
    y: 52,
    w: 210,
    h: 138,
    title: 'Enfermaria',
    subtitle: 'Recuperação & kits médicos',
    accent: '#f472b6',
    upgradeId: 'medbay',
  },
  {
    id: 'training',
    x: 55,
    y: 238,
    w: 210,
    h: 138,
    title: 'Estação de Treino',
    subtitle: '+25% progresso em skills',
    accent: '#38bdf8',
    upgradeId: 'training',
  },
  {
    id: 'workshop',
    x: 295,
    y: 238,
    w: 210,
    h: 138,
    title: 'Oficina & Arsenal',
    subtitle: 'Crafting & manutenção',
    accent: '#c084fc',
    upgradeId: 'workshop',
  },
  {
    id: 'garage',
    x: 535,
    y: 238,
    w: 210,
    h: 138,
    title: 'Garagem / Frota',
    subtitle: 'Veículos & combustível',
    accent: '#fb923c',
  },
];

export function BaseBlueprintModal({
  open,
  campaign,
  language,
  onClose,
  onBuildUpgrade,
  onOpenInventory,
  onOpenWorkbench,
}: BaseBlueprintModalProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const [selectedRoomId, setSelectedRoomId] =
    useState<BlueprintRoomId>('depot');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const { stronghold, player } = campaign;
  const isEnded =
    campaign.status === 'ended_fallen' || campaign.status === 'ended_victory';
  const builtIds = new Set((stronghold?.upgrades ?? []).map((u) => u.id));
  const baseItems = player.inventory.filter((i) => i.storage === 'base');
  const vehicles = stronghold?.vehicles ?? [];
  const supplies =
    stronghold?.supplies ??
    defaultBaseSuppliesForTheme(campaign.world.primaryTheme);
  const localizedRooms = ROOMS.map((r) => {
    const labels: Record<BlueprintRoomId, { title: string; subtitle: string }> = {
      barricade: {
        title: t('Perímetro & Defesas', 'Perimeter & Defenses', 'Périmètre & Défenses'),
        subtitle: t('Trancas, barricada e vigília', 'Locks, barricades & watch', 'Verrous, barricades & veille'),
      },
      depot: {
        title: t('Depósito & Suprimentos', 'Depot & Supplies', 'Dépôt & Ravitaillement'),
        subtitle: t('Estoque da base & recursos', 'Base storage & supplies', 'Stock de la base & ressources'),
      },
      medbay: {
        title: t('Enfermaria', 'Medbay', 'Infirmerie'),
        subtitle: t('Recuperação & kits médicos', 'Recovery & medkits', 'Récupération & kits médicaux'),
      },
      training: {
        title: t('Estação de Treino', 'Training Station', 'Salle d’entraînement'),
        subtitle: t('+25% progresso em skills', '+25% skill progression', '+25 % progression compétences'),
      },
      workshop: {
        title: t('Oficina & Arsenal', 'Workshop & Armory', 'Atelier & Arsenal'),
        subtitle: t('Crafting & manutenção', 'Crafting & maintenance', 'Fabrication & entretien'),
      },
      garage: {
        title: t('Garagem / Frota', 'Garage / Fleet', 'Garage / Flotte'),
        subtitle: t('Veículos & combustível', 'Vehicles & fuel', 'Véhicules & carburant'),
      },
    };
    return { ...r, ...labels[r.id] };
  });

  const supplyMeta = getSupplyMetaForTheme(campaign.world.primaryTheme, language);
  const totalSupplyUnits = SUPPLY_KEYS.reduce(
    (sum, k) => sum + (supplies[k] ?? 0),
    0,
  );

  const isRoomActive = (room: RoomDef): boolean => {
    if (room.id === 'depot') return true;
    if (room.id === 'garage') return vehicles.length > 0;
    return Boolean(room.upgradeId && builtIds.has(room.upgradeId));
  };

  const selectedRoom =
    localizedRooms.find((r) => r.id === selectedRoomId) ?? localizedRooms[1];
  const selectedBlueprint = selectedRoom.upgradeId
    ? STRONGHOLD_UPGRADE_CATALOG.find((u) => u.id === selectedRoom.upgradeId)
    : undefined;
  const selectedActive = isRoomActive(selectedRoom);
  const canAffordSelected = selectedBlueprint
    ? (player.currency?.amount ?? 0) >= selectedBlueprint.cost
    : false;

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-label={t('Planta Visual do Refúgio', 'Visual Stronghold Blueprint', 'Plan visuel du refuge')}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-wide text-[var(--text-primary)]">
                {t('Planta do Refúgio', 'Stronghold Blueprint', 'Plan du refuge')} · {stronghold?.name || t('Base', 'Base', 'Base')}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {stronghold?.location || campaign.currentLocation} · {t('Defesa', 'Defense', 'Défense')}{' '}
                <strong className="text-[var(--success)]">
                  {stronghold?.defense ?? 20}
                </strong>{' '}
                · {builtIds.size}/{STRONGHOLD_UPGRADE_CATALOG.length} {t('módulos ativos', 'active modules', 'modules actifs')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenWorkbench ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWorkbench();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#fb923c]/45 bg-[#fb923c]/12 px-3 py-1.5 text-xs font-semibold text-[#fb923c] transition hover:bg-[#fb923c]/20"
              >
                <Hammer className="h-3.5 w-3.5" />
                <span>{t('Abrir Bancada', 'Open Workbench', 'Ouvrir l’établi')}</span>
              </button>
            ) : null}
            <span className="font-mono-tech inline-flex items-center gap-1 rounded-xl border border-[#fbbf24]/40 bg-[#fbbf24]/10 px-2.5 py-1 text-xs font-semibold text-[#fbbf24]">
              <Coins className="h-3.5 w-3.5" />
              {fmtNumberForLang(player.currency?.amount ?? 0, language)}{' '}
              {player.currency?.label ?? t('Ouro', 'Gold', 'Or')}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive SVG Architectural Blueprint */}
        <div className="relative flex-1 overflow-hidden bg-[var(--bg-canvas)]">
          <svg
            viewBox="0 0 800 428"
            className="h-[320px] w-full sm:h-[390px]"
            role="img"
            aria-label={t('Planta interativa dos setores do refúgio', 'Interactive stronghold sectors blueprint', 'Plan interactif des secteurs du refuge')}
          >
            <defs>
              <pattern
                id="baseBlueprintGrid"
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 28 0 L 0 0 0 28"
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="0.6"
                  strokeOpacity="0.45"
                />
              </pattern>
            </defs>

            <rect width="800" height="428" fill="url(#baseBlueprintGrid)" />

            {/* Outer Stronghold Perimeter Frame */}
            <rect
              x="28"
              y="26"
              width="744"
              height="376"
              rx="22"
              fill="none"
              stroke={builtIds.has('barricade') ? '#4ade80' : 'var(--border-strong)'}
              strokeWidth={builtIds.has('barricade') ? '2.5' : '1.5'}
              strokeDasharray={builtIds.has('barricade') ? 'none' : '8 6'}
              strokeOpacity="0.65"
            />

            {/* Connecting Central Hallway */}
            <line
              x1="160"
              y1="214"
              x2="640"
              y2="214"
              stroke="var(--border-strong)"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeOpacity="0.65"
            />
            {[160, 400, 640].map((cx) => (
              <line
                key={cx}
                x1={cx}
                y1="190"
                x2={cx}
                y2="238"
                stroke="var(--border-strong)"
                strokeWidth="2"
                strokeOpacity="0.6"
              />
            ))}

            {/* 6 Interactive Rooms */}
            {localizedRooms.map((room) => {
              const active = isRoomActive(room);
              const selected = selectedRoom.id === room.id;
              const statusText =
                room.id === 'depot'
                  ? `${baseItems.length} ${t('itens', 'items', 'objets')} · ${totalSupplyUnits} ${t('supr.', 'supp.', 'rav.')}`
                  : room.id === 'garage'
                    ? vehicles.length > 0
                      ? `${vehicles.length} ${t('veículo(s)', 'vehicle(s)', 'véhicule(s)')}`
                      : t('Vazia', 'Empty', 'Vide')
                    : active
                      ? t('ATIVO ✓', 'ACTIVE ✓', 'ACTIF ✓')
                      : t('NÃO INSTALADO', 'NOT INSTALLED', 'NON INSTALLÉ');

              return (
                <g
                  key={room.id}
                  onClick={() => setSelectedRoomId(room.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={room.x}
                    y={room.y}
                    width={room.w}
                    height={room.h}
                    rx="16"
                    fill="var(--bg-surface)"
                    fillOpacity={active ? '0.96' : '0.68'}
                    stroke={
                      selected
                        ? 'var(--accent)'
                        : active
                          ? room.accent
                          : 'var(--border-subtle)'
                    }
                    strokeWidth={selected ? '3' : active ? '2' : '1.2'}
                    strokeDasharray={active ? 'none' : '5 4'}
                  />

                  {/* Subtle top accent bar */}
                  <rect
                    x={room.x + 14}
                    y={room.y + 12}
                    width={room.w - 28}
                    height="4"
                    rx="2"
                    fill={active ? room.accent : 'var(--border-subtle)'}
                    fillOpacity={active ? '0.9' : '0.4'}
                  />

                  <text
                    x={room.x + 18}
                    y={room.y + 42}
                    fill="var(--text-primary)"
                    fontSize="13"
                    fontWeight="700"
                  >
                    {room.title}
                  </text>

                  <text
                    x={room.x + 18}
                    y={room.y + 62}
                    fill="var(--text-muted)"
                    fontSize="10.5"
                  >
                    {room.subtitle}
                  </text>

                  {/* Status Pill inside room */}
                  <rect
                    x={room.x + 16}
                    y={room.y + 92}
                    width={room.w - 32}
                    height="28"
                    rx="8"
                    fill={active ? room.accent : 'var(--bg-elevated)'}
                    fillOpacity={active ? '0.16' : '0.85'}
                  />
                  <text
                    x={room.x + room.w / 2}
                    y={room.y + 110}
                    textAnchor="middle"
                    fill={active ? room.accent : 'var(--text-muted)'}
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {statusText}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom Selected Sector Detail Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {selectedRoom.id === 'garage' ? (
                <Car className="h-4 w-4" style={{ color: selectedRoom.accent }} />
              ) : selectedRoom.id === 'depot' ? (
                <Box className="h-4 w-4" style={{ color: selectedRoom.accent }} />
              ) : (
                <Home className="h-4 w-4" style={{ color: selectedRoom.accent }} />
              )}
              <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {selectedRoom.title}
              </span>
              {selectedActive ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                  <CheckCircle2 className="h-3 w-3" />
                  {t('Operacional', 'Operational', 'Opérationnel')}
                </span>
              ) : (
                <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                  {t('Disponível para instalar', 'Available to install', 'Disponible à installer')}
                </span>
              )}
            </div>

            {selectedRoom.id === 'depot' ? (
              <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                {SUPPLY_KEYS.map((k) => (
                  <span
                    key={k}
                    className="font-mono-tech rounded-md bg-[var(--bg-surface)] px-2 py-0.5"
                  >
                    {supplyMeta[k].label}:{' '}
                    <strong style={{ color: supplyMeta[k].color }}>
                      {supplies[k] ?? 0}
                    </strong>
                  </span>
                ))}
              </div>
            ) : selectedRoom.id === 'garage' ? (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {vehicles.length > 0
                  ? vehicles
                      .map((v) => `${v.name} (${t('Tanque', 'Fuel', 'Carburant')} ${v.fuel}% · ${t('Estado', 'Condition', 'État')} ${v.condition}%)`)
                      .join(' · ')
                  : t(
                      'Nenhum veículo estacionado. Use Auto-Organizar no Inventário para mover carros/montarias para cá.',
                      'No vehicles parked. Use Auto-Sort in Inventory to move vehicles/mounts here.',
                      'Aucun véhicule garé. Utilisez le tri automatique dans l’inventaire pour les déplacer ici.',
                    )}
              </p>
            ) : selectedBlueprint ? (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {selectedBlueprint.description[language]}{' '}
                <strong className="text-[var(--success)]">
                  ({selectedBlueprint.bonusLabel[language]})
                </strong>
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {selectedRoom.id === 'depot' || selectedRoom.id === 'garage' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInventory();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#111] shadow transition hover:brightness-110"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{t('Gerenciar Estoque & Frota', 'Manage Stock & Fleet', 'Gérer Stock & Flotte')}</span>
              </button>
            ) : selectedBlueprint && !selectedActive && !isEnded ? (
              <button
                type="button"
                disabled={!canAffordSelected}
                onClick={() => onBuildUpgrade(selectedBlueprint.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#111] shadow transition hover:brightness-110 disabled:opacity-45"
              >
                <Hammer className="h-3.5 w-3.5" />
                <span>
                  {t('Construir', 'Build', 'Construire')} ({selectedBlueprint.cost}{' '}
                  {player.currency?.label ?? t('Ouro', 'Gold', 'Or')})
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
