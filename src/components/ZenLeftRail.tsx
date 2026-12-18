import {
  ChevronRight,
  Crown,
  FastForward,
  Flame,
  GitBranch,
  Hammer,
  Heart,
  Images,
  Layers,
  Map as MapIcon,
  PanelLeftClose,
  Pause,
  Pin,
  PinOff,
  Play,
  Radio,
  Save,
  Shield,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { UI_COPY } from '../data/presets';
import { getOrgMembers, getOrgRailLabelForTheme } from '../engine/orgSystem';
import { useI18n } from '../i18n';
import type { AppSettings, Campaign } from '../types/game';

export type ZenRailMode = 'compact' | 'pinned' | 'hidden';

interface ZenLeftRailProps {
  campaign: Campaign;
  settings: AppSettings;
  saveSlotCount: number;
  isBusy: boolean;
  mode: ZenRailMode;
  mobileOpen: boolean;
  pulsePaused: boolean;
  pulseSecondsLeft: number;
  onChangeMode: (mode: ZenRailMode) => void;
  onCloseMobile: () => void;
  onOpenInventory: () => void;
  onOpenRelationships: () => void;
  onOpenOrganization?: () => void;
  onOpenRumors: () => void;
  onOpenWorkbench: () => void;
  onOpenBaseBlueprint: () => void;
  onOpenMap: () => void;
  onOpenMediaPack?: () => void;
  onOpenTimeline?: () => void;
  timelineBranchCount?: number;
  onOpenClashLauncher?: () => void;
  onOpenRest: () => void;
  onOpenSaves: () => void;
  onOpenOrTriggerWorldEvent?: () => void;
  isGeneratingEvent?: boolean;
  onTogglePulsePause: () => void;
  onAdvanceWorldNow: () => void;
}

interface RailActionItem {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof Shield;
  accent: string;
  badge?: number;
  disabled?: boolean;
  dataTour?: string;
  onClick: () => void;
}

export function ZenLeftRail({
  campaign,
  settings,
  saveSlotCount,
  isBusy,
  mode,
  mobileOpen,
  pulsePaused,
  pulseSecondsLeft,
  onChangeMode,
  onCloseMobile,
  onOpenInventory,
  onOpenRelationships,
  onOpenOrganization,
  onOpenRumors,
  onOpenWorkbench,
  onOpenBaseBlueprint,
  onOpenMap,
  onOpenMediaPack,
  onOpenTimeline,
  timelineBranchCount = 1,
  onOpenClashLauncher,
  onOpenRest,
  onOpenSaves,
  onOpenOrTriggerWorldEvent,
  isGeneratingEvent,
  onTogglePulsePause,
  onAdvanceWorldNow,
}: ZenLeftRailProps) {
  const [hoverPeek, setHoverPeek] = useState(false);
  const { language, tr } = useI18n();
  const copy = UI_COPY[language];

  const partyCount = campaign.codex.npcs.filter(
    (n) => n.inParty && n.status === 'alive',
  ).length;
  const orgMembersCount = getOrgMembers(campaign.codex.npcs).length;
  const orgReadyOps =
    campaign.organization?.operations.filter((o) => o.status === 'ready_to_claim')
      .length ?? 0;
  const orgActiveOps =
    campaign.organization?.operations.filter((o) => o.status === 'active').length ??
    0;
  const freshRumors = (campaign.rumors ?? []).filter((r) => !r.investigated).length;
  const materials = campaign.stronghold?.supplies?.materials ?? 0;
  const vehicleCount = campaign.stronghold?.vehicles?.length ?? 0;
  const defense = campaign.stronghold?.defense ?? 20;

  const progressPct =
    settings.livingWorldSeconds > 0
      ? Math.max(
          0,
          Math.min(
            100,
            ((settings.livingWorldSeconds - pulseSecondsLeft) /
              settings.livingWorldSeconds) *
              100,
          ),
        )
      : 0;

  const items: RailActionItem[] = [
    {
      id: 'inventory',
      label: tr('Inventário', 'Inventory', 'Inventaire'),
      subtitle: `${campaign.player.inventory.length} ${tr('itens', 'items', 'objets')}`,
      icon: Shield,
      accent: 'var(--accent)',
      onClick: onOpenInventory,
    },
    {
      id: 'relationships',
      label: tr('Vínculos', 'Bonds', 'Liens'),
      subtitle:
        partyCount > 0
          ? `${partyCount} ${tr('no grupo', 'in party', 'en groupe')}`
          : `${campaign.codex.npcs.length} ${tr('pessoas', 'NPCs', 'PNJ')}`,
      icon: Heart,
      accent: '#f472b6',
      badge: partyCount > 0 ? partyCount : undefined,
      onClick: onOpenRelationships,
    },
    ...(onOpenOrganization
      ? [
          {
            id: 'organization',
            label:
              campaign.organization?.name ||
              getOrgRailLabelForTheme(campaign.world.primaryTheme, language),
            subtitle: campaign.organization
              ? orgReadyOps > 0
                ? `${orgReadyOps} ${tr('relatório pronto!', 'report ready!', 'rapport prêt !')}`
                : orgActiveOps > 0
                  ? `${orgActiveOps} ${tr('op em campo', 'active ops', 'op. en cours')} · ${orgMembersCount} ${tr('memb.', 'mbrs', 'memb.')}`
                  : `${tr('Tier', 'Tier', 'Rang')} ${campaign.organization.tier} · ${orgMembersCount} ${tr('memb.', 'mbrs', 'memb.')}`
              : tr('Fundar guilda / facção', 'Found guild / faction', 'Fonder guilde / faction'),
            icon: Crown,
            accent: '#fbbf24',
            badge:
              orgReadyOps > 0
                ? orgReadyOps
                : orgMembersCount > 0
                  ? orgMembersCount
                  : undefined,
            onClick: onOpenOrganization,
          },
        ]
      : []),
    {
      id: 'rumors',
      label: tr('Rádio & Rumores', 'Radio & Rumors', 'Radio & Rumeurs'),
      subtitle:
        freshRumors > 0
          ? `${freshRumors} ${tr('boletins', 'bulletins', 'bulletins')}`
          : tr('Sintonizar mundo', 'Tune the world', 'Écouter le monde'),
      icon: Radio,
      accent: '#38bdf8',
      badge: freshRumors > 0 ? freshRumors : undefined,
      onClick: onOpenRumors,
    },
    ...(campaign.status === 'active' && onOpenOrTriggerWorldEvent
      ? [
          {
            id: 'world-event',
            label: campaign.activeWorldEvent
              ? tr('Evento Pendente!', 'Pending Event!', 'Événement en cours !')
              : tr('Evento do Mundo', 'World Event', 'Événement du Monde'),
            subtitle:
              campaign.activeClash?.status === 'active'
                ? tr('Pausado no confronto', 'Paused in clash', 'En pause au combat')
                : isGeneratingEvent
                  ? tr('Gerando dilema...', 'Generating dilemma...', 'Génération...')
                  : campaign.activeWorldEvent
                    ? campaign.activeWorldEvent.title
                    : tr('Disparar dilema vivo', 'Trigger live dilemma', 'Déclencher un dilemme'),
            icon: Zap,
            accent: '#fbbf24',
            badge: campaign.activeWorldEvent ? 1 : undefined,
            disabled:
              isBusy ||
              isGeneratingEvent ||
              campaign.activeClash?.status === 'active',
            onClick: onOpenOrTriggerWorldEvent,
          },
        ]
      : []),
    ...(campaign.status === 'active' && onOpenClashLauncher
      ? [
          {
            id: 'clash',
            label:
              campaign.activeClash?.status === 'active'
                ? tr('Confronto Ativo!', 'Active Clash!', 'Affrontement Actif !')
                : tr('Confronto Tático', 'Tactical Clash', 'Affrontement Tactique'),
            subtitle:
              campaign.activeClash?.status === 'active'
                ? `${tr('Rodada', 'Round', 'Tour')} ${campaign.activeClash.round} · ${campaign.activeClash.title}`
                : tr('Combate · Fuga · Social · Cerco', 'Combat · Chase · Social · Siege', 'Combat · Fuite · Social · Siège'),
            icon: Swords,
            accent: '#f87171',
            badge:
              campaign.activeClash?.status === 'active'
                ? campaign.activeClash.round
                : undefined,
            disabled: isBusy,
            onClick: onOpenClashLauncher,
          },
        ]
      : []),
    {
      id: 'workbench',
      label: tr('Bancada', 'Workbench', 'Établi'),
      subtitle:
        vehicleCount > 0
          ? `${materials} ${tr('mat', 'mat', 'mat')} · ${vehicleCount} ${tr('veíc', 'veh', 'véh')}`
          : `${materials} ${tr('materiais', 'materials', 'matériaux')}`,
      icon: Hammer,
      accent: '#fb923c',
      onClick: onOpenWorkbench,
    },
    {
      id: 'base',
      label: tr('Planta da Base', 'Base Blueprint', 'Plan de Base'),
      subtitle: `${tr('Defesa', 'Defense', 'Défense')} ${defense}`,
      icon: Layers,
      accent: '#c084fc',
      onClick: onOpenBaseBlueprint,
    },
    {
      id: 'map',
      label: tr('Mapa Visual', 'Visual Map', 'Carte Visuelle'),
      subtitle: `${campaign.codex.locations.length} ${tr('locais', 'places', 'lieux')}`,
      icon: MapIcon,
      accent: '#4ade80',
      onClick: onOpenMap,
    },
    ...(onOpenMediaPack
      ? [
          {
            id: 'media-pack',
            label: tr('Galeria & Tags', 'Media Pack', 'Galerie & Tags'),
            subtitle:
              (campaign.mediaAssets?.length ?? 0) > 0
                ? `${campaign.mediaAssets!.length} ${tr('imagens', 'images', 'images')}`
                : tr('Expressões & Cenas', 'Emotions & Scenes', 'Expressions & Scènes'),
            icon: Images,
            accent: '#38bdf8',
            badge:
              (campaign.mediaAssets?.length ?? 0) > 0
                ? campaign.mediaAssets!.length
                : undefined,
            onClick: onOpenMediaPack,
          },
        ]
      : []),
    ...(onOpenTimeline
      ? [
          {
            id: 'timeline',
            label: tr('Linhas Temporais', 'Timelines', 'Lignes Temporelles'),
            subtitle:
              timelineBranchCount > 1
                ? `${timelineBranchCount} ${tr('linhas · E Se?', 'branches · What If?', 'lignes · Et Si ?')}`
                : tr('Árvore & E Se?', 'Tree & What If?', 'Arbre & Et Si ?'),
            icon: GitBranch,
            accent: '#a78bfa',
            badge: timelineBranchCount > 1 ? timelineBranchCount : undefined,
            dataTour: 'timeline-btn',
            onClick: onOpenTimeline,
          },
        ]
      : []),
    ...(campaign.status === 'active'
      ? [
          {
            id: 'rest',
            label: tr('Descansar', 'Rest', 'Se Reposer'),
            subtitle:
              campaign.activeClash?.status === 'active'
                ? tr('Indisponível em confronto', 'Unavailable in clash', 'Indisponible en combat')
                : tr('Pausa curta / longa', 'Short / Long rest', 'Repos court / long'),
            icon: Flame,
            accent: '#f59e0b',
            disabled: isBusy || campaign.activeClash?.status === 'active',
            onClick: onOpenRest,
          },
        ]
      : []),
  ];

  const isPinned = mode === 'pinned';
  const isHidden = mode === 'hidden';
  const isExpanded = isPinned || hoverPeek;

  const renderActionList = (expanded: boolean, closeOnTap: boolean) => (
    <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-1.5 py-2">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            data-tour={item.dataTour}
            disabled={item.disabled}
            onClick={() => {
              item.onClick();
              if (closeOnTap) onCloseMobile();
            }}
            title={!expanded ? `${item.label} · ${item.subtitle}` : undefined}
            className={`group relative flex items-center rounded-xl border border-transparent transition-all duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] disabled:opacity-45 ${
              expanded ? 'gap-2.5 px-2.5 py-2 text-left' : 'h-10 w-10 justify-center'
            }`}
          >
            <span
              className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 transition group-hover:scale-105"
              style={{ color: item.accent }}
            >
              <Icon className="h-3.5 w-3.5" />
              {!expanded && item.badge ? (
                <span
                  className="font-mono-tech absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-black shadow-sm"
                  style={{ backgroundColor: item.accent }}
                >
                  {item.badge}
                </span>
              ) : null}
            </span>

            {expanded ? (
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className="font-mono-tech shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                      style={{
                        color: item.accent,
                        backgroundColor: `${item.accent}22`,
                      }}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <div className="truncate text-[10px] text-[var(--text-muted)]">
                  {item.subtitle}
                </div>
              </div>
            ) : null}
          </button>
        );
      })}

      <div className="my-1 border-t border-[var(--border-subtle)]/70" />

      <button
        type="button"
        data-tour="saves-btn"
        onClick={() => {
          onOpenSaves();
          if (closeOnTap) onCloseMobile();
        }}
        title={!expanded ? `Saves (${saveSlotCount})` : undefined}
        className={`group relative flex items-center rounded-xl border border-transparent transition-all duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] ${
          expanded ? 'gap-2.5 px-2.5 py-2 text-left' : 'h-10 w-10 justify-center'
        }`}
      >
        <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)]/60 bg-[var(--accent-soft)] text-[var(--accent)]">
          <Save className="h-3.5 w-3.5" />
          {!expanded && saveSlotCount > 0 ? (
            <span className="font-mono-tech absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-[var(--accent-ink)]">
              {saveSlotCount}
            </span>
          ) : null}
        </span>
        {expanded ? (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-xs font-semibold text-[var(--accent)]">
                {tr('Saves', 'Saves', 'Sauves')}
              </span>
              {saveSlotCount > 0 ? (
                <span className="font-mono-tech rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--accent)]">
                  {saveSlotCount}
                </span>
              ) : null}
            </div>
            <div className="truncate text-[10px] text-[var(--text-muted)]">
              {tr('Pontos salvos & JSON', 'Checkpoints & JSON', 'Jalons & JSON')}
            </div>
          </div>
        ) : null}
      </button>
    </div>
  );

  const renderLivingPulse = (expanded: boolean) =>
    campaign.status === 'active' && settings.livingWorldEnabled ? (
      <div className="border-t border-[var(--border-subtle)]/70 p-2">
        {expanded ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2">
            <div className="flex items-center justify-between gap-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    pulsePaused
                      ? 'bg-[var(--text-muted)]'
                      : 'animate-world-pulse bg-[var(--accent)]'
                  }`}
                />
                {pulsePaused ? copy.paused : `${pulseSecondsLeft}s`}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onTogglePulsePause}
                  title={pulsePaused ? tr('Retomar Mundo Vivo', 'Resume Living World', 'Reprendre Monde Vivant') : tr('Pausar Mundo Vivo', 'Pause Living World', 'Mettre en Pause')}
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  {pulsePaused ? (
                    <Play className="h-3 w-3" />
                  ) : (
                    <Pause className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onAdvanceWorldNow}
                  title={copy.advanceWorld}
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] disabled:opacity-40"
                >
                  <FastForward className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-700"
                style={{ width: `${pulsePaused ? 0 : progressPct}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex justify-center" title={`${copy.livingWorld} · ${pulseSecondsLeft}s`}>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                pulsePaused
                  ? 'bg-[var(--text-muted)]'
                  : 'animate-world-pulse bg-[var(--accent)]'
              }`}
            />
          </div>
        )}
      </div>
    ) : null;

  return (
    <>
      {/* Desktop Zen Left Split / Compact / Auto-Peek Rail */}
      <aside
        data-tour="left-rail"
        className={`relative hidden shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block ${
          isPinned ? 'w-[220px]' : isHidden ? 'w-0' : 'w-[54px]'
        }`}
      >
        {/* Zen Edge Pull-Handle when hidden */}
        {isHidden && !hoverPeek ? (
          <button
            type="button"
            onMouseEnter={() => setHoverPeek(true)}
            onClick={() => onChangeMode('compact')}
            title={tr('Puxar Barra Lateral Esquerda (Ferramentas RPG)', 'Open Left Sidebar (RPG Tools)', 'Ouvrir Barre Latérale (Outils JDR)')}
            className="fixed top-1/2 left-0 z-30 flex -translate-y-1/2 flex-col items-center gap-1 rounded-r-xl border border-l-0 border-[var(--border-strong)] bg-[var(--bg-glass)] px-1 py-4 text-[var(--text-muted)] shadow-lg backdrop-blur-xl transition hover:px-1.5 hover:text-[var(--accent)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="h-6 w-0.5 rounded-full bg-[var(--accent)]/60" />
          </button>
        ) : null}

        {/* Actual Sliding Zen Panel */}
        {!isHidden || hoverPeek ? (
          <div
            onMouseEnter={() => {
              if (!isPinned) setHoverPeek(true);
            }}
            onMouseLeave={() => {
              if (!isPinned) setHoverPeek(false);
            }}
            className={`flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isPinned
                ? 'w-[220px] shadow-[var(--shadow-card)]'
                : hoverPeek
                  ? 'absolute top-0 left-0 z-40 h-full w-[228px] border-[var(--border-strong)] shadow-[0_18px_50px_rgba(0,0,0,0.55)]'
                  : 'w-[54px] shadow-[var(--shadow-card)]'
            }`}
          >
            {/* Zen Rail Top Controls */}
            <div
              className={`flex items-center border-b border-[var(--border-subtle)]/70 px-2 py-2 ${
                isExpanded ? 'justify-between' : 'justify-center'
              }`}
            >
              {isExpanded ? (
                <span className="pl-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {tr('Atalhos', 'Shortcuts', 'Raccourcis')}
                </span>
              ) : null}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setHoverPeek(false);
                    onChangeMode(isPinned ? 'compact' : 'pinned');
                  }}
                  title={
                    isPinned
                      ? tr('Modo Zen Compacto (expande ao passar o mouse)', 'Zen Compact Mode (expand on hover)', 'Mode Zen Compact (déplier au survol)')
                      : tr('Fixar barra aberta em Split', 'Pin sidebar open', 'Épingler la barre')
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                    isPinned
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isPinned ? (
                    <PinOff className="h-3.5 w-3.5" />
                  ) : (
                    <Pin className="h-3.5 w-3.5" />
                  )}
                </button>
                {isExpanded ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHoverPeek(false);
                      onChangeMode('hidden');
                    }}
                    title={tr('Ocultar na borda esquerda (Zen Foco)', 'Hide to left edge (Zen Focus)', 'Masquer au bord gauche (Zen Focus)')}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[var(--text-muted)] transition hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <PanelLeftClose className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>

            {renderActionList(isExpanded, false)}
            {renderLivingPulse(isExpanded)}
          </div>
        ) : null}
      </aside>

      {/* Mobile Left Slide-Over Drawer */}
      {mobileOpen ? (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-start bg-black/60 backdrop-blur-sm lg:hidden">
          <div
            className="animate-drawer-left relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col border-r border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <div className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  {tr('Painel Tático', 'Tactical Panel', 'Panneau Tactique')}
                </div>
                <div className="truncate text-[11px] text-[var(--text-muted)]">
                  {campaign.world.title}
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderActionList(true, true)}
            {renderLivingPulse(true)}
          </div>
          <div
            className="flex-1"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        </div>
      ) : null}
    </>
  );
}
