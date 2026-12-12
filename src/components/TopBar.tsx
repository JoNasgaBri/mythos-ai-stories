import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  Compass,
  MapPin,
  Moon,
  PanelLeft,
  PanelRight,
  Settings,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  WifiOff,
  Zap,
} from 'lucide-react';
import { UI_COPY } from '../data/presets';
import { formatClockTime, WEATHER_META } from '../engine/rpgSystem';
import { SUPPORTED_LANGUAGES, useI18n } from '../i18n';
import type { AppSettings, AppView, Campaign, LanguageId } from '../types/game';
import { WEATHER_ICON } from './ClockWeatherPopover';
import type { ZenRailMode } from './ZenLeftRail';

interface TopBarProps {
  view: AppView;
  campaign: Campaign | null;
  settings: AppSettings;
  usingGemini: boolean;
  isOnline?: boolean;
  leftRailMode: ZenRailMode;
  rightHudOpen: boolean;
  onBackHome: () => void;
  onToggleLeftRail: () => void;
  onToggleRightHud: () => void;
  onOpenClock?: () => void;
  onOpenMap?: () => void;
  onOpenWorldEvent?: () => void;
  isGeneratingEvent?: boolean;
  onToggleAmbientSound?: () => void;
  onToggleColorMode: () => void;
  onOpenDocs?: () => void;
  onOpenSettings: (initialTab?: 'ai' | 'game' | 'reading') => void;
  onChangeLanguage?: (lang: LanguageId) => void;
}

export function TopBar({
  view,
  campaign,
  settings,
  usingGemini,
  isOnline = true,
  leftRailMode,
  rightHudOpen,
  onBackHome,
  onToggleLeftRail,
  onToggleRightHud,
  onOpenClock,
  onOpenMap,
  onOpenWorldEvent,
  isGeneratingEvent,
  onToggleAmbientSound,
  onToggleColorMode,
  onOpenDocs,
  onOpenSettings,
  onChangeLanguage,
}: TopBarProps) {
  const copy = UI_COPY[settings.language];
  const { tr } = useI18n();
  const isStage = view === 'stage' && Boolean(campaign);
  const clock = campaign?.worldClock;
  const weatherType = clock?.weatherType ?? 'cloudy';
  const WeatherIcon = WEATHER_ICON[weatherType];
  const weatherMeta = WEATHER_META[weatherType];
  const timeStr = clock
    ? formatClockTime(clock.hour ?? 8, clock.minute ?? 30)
    : null;
  const urgentCountdown =
    Boolean(clock?.countdown) && (clock?.countdown?.daysLeft ?? 99) <= 2;

  return (
    <header
      className="pointer-events-none sticky top-0 z-30 w-full shrink-0 px-2 pb-1 sm:px-4"
      style={{ paddingTop: 'max(0.45rem, env(safe-area-inset-top))' }}
    >
      <div className="mx-auto grid h-9 w-full max-w-[1860px] grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
        {/* Left Floating Island: Zen Left Toggle + Navigation + Brand */}
        <div className="flex min-w-0 items-center justify-start">
          <div className="animate-island-drop pointer-events-auto inline-flex h-9 max-w-full items-center gap-0.5 sm:gap-1 rounded-full border border-[var(--border-subtle)]/90 bg-[var(--bg-glass)] px-1 sm:px-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.28)] backdrop-blur-2xl transition-all duration-200 hover:border-[var(--border-strong)]">
            {isStage ? (
              <button
                type="button"
                data-tour="left-rail-toggle"
                onClick={onToggleLeftRail}
                title={
                  leftRailMode === 'pinned'
                    ? tr('Modo Zen Compacto (Barra Esquerda)', 'Zen Compact Mode (Left Bar)', 'Mode Zen Compact (Barre Gauche)')
                    : leftRailMode === 'compact'
                      ? tr('Fixar Barra Esquerda em Split', 'Pin Left Bar in Split', 'Épingler Barre Gauche')
                      : tr('Mostrar Barra Esquerda', 'Show Left Bar', 'Afficher Barre Gauche')
                }
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                  leftRailMode === 'pinned'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
              >
                <PanelLeft className="h-3.5 w-3.5" />
              </button>
            ) : null}

            {view !== 'home' ? (
              <button
                type="button"
                onClick={onBackHome}
                title={copy.backHome}
                className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 sm:px-2 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{copy.backHome}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onBackHome}
              className={`flex h-7 shrink-0 items-center gap-1.5 rounded-full px-1.5 sm:px-2 text-left transition hover:bg-[var(--bg-surface)] ${
                isStage ? 'hidden sm:flex' : 'flex'
              }`}
            >
              <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="font-display text-xs font-semibold tracking-[0.18em] text-[var(--text-primary)]">
                MYTHOS
              </span>
            </button>

            {isStage && campaign ? (
              <span
                title={campaign.world.title}
                className="hidden max-w-[180px] truncate border-l border-[var(--border-subtle)]/80 pr-2 pl-2.5 text-[11px] font-medium text-[var(--text-muted)] xl:inline"
              >
                {campaign.world.title}
              </span>
            ) : null}
          </div>
        </div>

        {/* Center Floating Dynamic Island (iPhone-inspired pill, only during stage) */}
        <div className="flex min-w-0 items-center justify-center">
          {isStage && campaign ? (
            <div
              data-tour="topbar-island"
              style={{ animationDelay: '45ms' }}
              className={`animate-island-drop pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border bg-[var(--bg-surface)]/92 px-2 shadow-[0_8px_30px_rgba(0,0,0,0.42)] backdrop-blur-2xl transition-all duration-300 hover:scale-[1.02] ${
                urgentCountdown
                  ? 'border-[var(--warning)]/55'
                  : 'border-[var(--border-strong)]/80 hover:border-[var(--accent)]/60'
              }`}
            >
              {clock && timeStr ? (
                <button
                  type="button"
                  onClick={onOpenClock}
                  title={`${tr('Dia', 'Day', 'Jour')} ${clock.day} · ${timeStr} · ${weatherMeta.label[settings.language]} — ${tr('Clique para ajustar relógio, ritmo e clima', 'Click to adjust clock, pacing & weather', 'Cliquer pour régler horloge, rythme et météo')}`}
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
                >
                  <WeatherIcon
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: weatherMeta.color }}
                  />
                  <span className="font-mono-tech font-semibold tracking-tight">
                    <span className="hidden sm:inline">D{clock.day} · </span>
                    {timeStr}
                  </span>
                </button>
              ) : null}

              {clock && timeStr ? (
                <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
              ) : null}

              <button
                type="button"
                onClick={onOpenMap}
                title={`${tr('Local atual:', 'Current location:', 'Lieu actuel :')} ${campaign.currentLocation} (${tr('Abrir Mapa Visual', 'Open Visual Map', 'Ouvrir Carte Visuelle')})`}
                className="inline-flex h-7 max-w-[200px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 sm:px-2 text-[11px] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] xl:max-w-[250px]"
              >
                <MapPin className="h-3.5 w-3.5 md:h-3 md:w-3 shrink-0 text-[var(--accent)]" />
                <span className="hidden truncate md:inline">{campaign.currentLocation}</span>
              </button>

              {clock?.countdown ? (
                <>
                  <span className="hidden h-3.5 w-px bg-[var(--border-subtle)] lg:block" />
                  <button
                    type="button"
                    onClick={onOpenClock}
                    title={`${clock.countdown.daysLeft}d · ${clock.countdown.label}`}
                    className={`hidden h-6 max-w-[200px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[10px] font-semibold transition hover:brightness-110 lg:inline-flex xl:max-w-[260px] ${
                      urgentCountdown
                        ? 'bg-[var(--warning)]/18 text-[var(--warning)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--warning)]'
                    }`}
                  >
                    <AlertTriangle
                      className={`h-3 w-3 shrink-0 ${
                        urgentCountdown ? 'animate-pulse' : ''
                      }`}
                    />
                    <span className="truncate">
                      {clock.countdown.daysLeft}d · {clock.countdown.label}
                    </span>
                  </button>
                </>
              ) : null}

              {campaign.activeWorldEvent && onOpenWorldEvent ? (
                <>
                  <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
                  <button
                    type="button"
                    onClick={onOpenWorldEvent}
                    title={`${tr('Evento ativo:', 'Active event:', 'Événement actif :')} ${campaign.activeWorldEvent.title} — ${tr('Clique para decidir!', 'Click to decide!', 'Cliquez pour décider !')}`}
                    className="inline-flex h-6 max-w-[165px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#fbbf24]/55 bg-[#fbbf24]/20 px-2.5 text-[10px] font-bold text-[#fbbf24] shadow-sm transition hover:scale-[1.03] hover:bg-[#fbbf24]/30"
                  >
                    <Zap className="h-3 w-3 shrink-0 animate-pulse" />
                    <span className="truncate">
                      {campaign.activeWorldEvent.title}
                    </span>
                  </button>
                </>
              ) : isGeneratingEvent ? (
                <>
                  <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
                  <span className="inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--bg-elevated)] px-2 text-[10px] font-medium text-[#fbbf24]">
                    <Zap className="h-3 w-3 animate-pulse" />
                    <span className="hidden sm:inline">{tr('Mundo...', 'World...', 'Monde...')}</span>
                  </span>
                </>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Right Floating Island: System Controls + Zen Right Split Toggle */}
        <div className="flex items-center justify-end">
          <div
            style={{ animationDelay: '90ms' }}
            className="animate-island-drop pointer-events-auto inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-[var(--border-subtle)]/90 bg-[var(--bg-glass)] px-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.28)] backdrop-blur-2xl transition-all duration-200 hover:border-[var(--border-strong)]"
          >
            {!isOnline ? (
              <span
                title={tr(
                  'Sem internet — Modo Leitura ativo (suas crônicas, Codex, Docs e Árvore funcionam offline)',
                  'Offline — Reader Mode active (chronicles, Codex, Docs & Timeline work offline)',
                  'Hors ligne — Mode Lecture actif (chroniques, Codex, Docs et Arbre fonctionnent hors ligne)',
                )}
                className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--warning)]/45 bg-[var(--warning)]/15 px-2 text-[10px] font-semibold text-[var(--warning)]"
              >
                <WifiOff className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">{tr('Offline · Leitura', 'Offline · Read', 'Hors ligne')}</span>
              </span>
            ) : null}

            {view === 'home' && onChangeLanguage ? (
              <div
                className="mr-0.5 inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-0.5"
                role="group"
                aria-label={tr('Idioma da Interface', 'Interface Language', 'Langue de l’interface')}
              >
                {SUPPORTED_LANGUAGES.map((langOpt) => {
                  const active = settings.language === langOpt.id;
                  return (
                    <button
                      key={langOpt.id}
                      type="button"
                      onClick={() => onChangeLanguage(langOpt.id)}
                      title={langOpt.label}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {langOpt.short}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => onOpenSettings('ai')}
              title={
                usingGemini
                  ? tr('Gemini IA Conectado', 'Gemini AI Connected', 'Gemini IA Connectée')
                  : tr('Modo Demo Local', 'Local Demo Mode', 'Mode Démo Local')
              }
              className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[10px] font-semibold transition ${
                usingGemini
                  ? 'text-[var(--success)] hover:bg-[var(--success)]/12'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">
                {usingGemini ? tr('IA', 'AI', 'IA') : tr('Demo', 'Demo', 'Démo')}
              </span>
            </button>

            {onToggleAmbientSound ? (
              <button
                type="button"
                onClick={onToggleAmbientSound}
                title={
                  settings.ambientSoundEnabled
                    ? tr('Silenciar Som Ambiente', 'Mute Ambient Audio', 'Couper Ambiance Sonore')
                    : tr('Ativar Som Ambiente', 'Enable Ambient Audio', 'Activer Ambiance Sonore')
                }
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  settings.ambientSoundEnabled
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
              >
                {settings.ambientSoundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={onToggleColorMode}
              title={
                settings.colorMode === 'dark'
                  ? tr('Modo Papel Claro', 'Light Paper Mode', 'Mode Papier Clair')
                  : tr('Modo Atmosférico Escuro', 'Dark Atmospheric Mode', 'Mode Sombre Atmosphérique')
              }
              className="hidden h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] sm:flex"
            >
              {settings.colorMode === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            {onOpenDocs ? (
              <button
                type="button"
                data-tour="topbar-docs"
                onClick={onOpenDocs}
                title={
                  view === 'docs'
                    ? tr('Fechar Documentação e voltar', 'Close Docs and return', 'Fermer la Docs et revenir')
                    : tr('Documentação & Guias do MYTHOS', 'MYTHOS Docs & Guides', 'Documentation & Guides MYTHOS')
                }
                className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[10px] font-semibold transition ${
                  view === 'docs'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">Docs</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onOpenSettings('game')}
              title={copy.settings}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            {isStage ? (
              <>
                <span className="mx-0.5 h-3.5 w-px bg-[var(--border-subtle)]" />
                <button
                  type="button"
                  data-tour="right-hud-toggle"
                  onClick={onToggleRightHud}
                  title={
                    rightHudOpen
                      ? tr('Recolher Painel Direito (Ficha & Mundo)', 'Collapse Right Panel (Sheet & World)', 'Replier Panneau Droit (Fiche & Monde)')
                      : tr('Expandir Painel Direito (Ficha & Mundo)', 'Expand Right Panel (Sheet & World)', 'Déplier Panneau Droit (Fiche & Monde)')
                  }
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                    rightHudOpen
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <PanelRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
