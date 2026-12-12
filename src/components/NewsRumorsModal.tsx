import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Compass,
  MapPin,
  Newspaper,
  Radio,
  RefreshCw,
  ScrollText,
  Signal,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  formatClockTime,
  WEATHER_META,
} from '../engine/rpgSystem';
import { pickLang } from '../i18n/pure';
import type {
  Campaign,
  LanguageId,
  RumorUrgency,
  WorldRumorItem,
  WorldThemeId,
} from '../types/game';

interface NewsRumorsModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  isFetching: boolean;
  isBusy: boolean;
  onClose: () => void;
  onFetchRumors: () => void;
  onInvestigateRumor: (rumor: WorldRumorItem) => void;
  onTrackRumorQuest: (rumor: WorldRumorItem) => void;
}

const CHANNEL_THEME_META: Record<
  WorldThemeId,
  {
    title: { pt: string; en: string; fr: string };
    subtitle: { pt: string; en: string; fr: string };
    buttonLabel: { pt: string; en: string; fr: string };
    accent: string;
    Icon: typeof Radio;
  }
> = {
  zombies: {
    title: {
      pt: 'Frequência de Rádio & Boletins',
      en: 'Radio Frequency & Bulletins',
      fr: 'Fréquence Radio & Bulletins',
    },
    subtitle: {
      pt: 'Monitoramento de emergência, notícias civis e transmissões locais',
      en: 'Emergency monitoring, civil broadcasts, and local transmissions',
      fr: 'Veille d’urgence, informations civiles et transmissions locales',
    },
    buttonLabel: {
      pt: 'Sintonizar Frequências',
      en: 'Scan Frequencies',
      fr: 'Scanner les Fréquences',
    },
    accent: '#86efac',
    Icon: Radio,
  },
  apocalyptic: {
    title: {
      pt: 'Onda Curta & Rádio dos Comboios',
      en: 'Shortwave & Convoy Radio',
      fr: 'Ondes Courtes & Radio des Convois',
    },
    subtitle: {
      pt: 'Sinais interceptados nas estradas, alertas e trocas entre refúgios',
      en: 'Intercepted road signals, alerts, and shelter dispatches',
      fr: 'Signaux interceptés sur les routes, alertes et échanges entre refuges',
    },
    buttonLabel: {
      pt: 'Varrer Onda Curta',
      en: 'Sweep Shortwave',
      fr: 'Balayer les Ondes Courtes',
    },
    accent: '#fb923c',
    Icon: Radio,
  },
  cyberpunk: {
    title: {
      pt: 'Feed Darknet & Rede Urbana',
      en: 'Darknet Feed & Urban Net',
      fr: 'Flux Darknet & Réseau Urbain',
    },
    subtitle: {
      pt: 'Vazamentos corporativos, contratos de sombra e alertas de setor',
      en: 'Corporate leaks, shadow contracts, and sector alerts',
      fr: 'Fuites corporatives, contrats de l’ombre et alertes de secteur',
    },
    buttonLabel: {
      pt: 'Atualizar Feed Darknet',
      en: 'Refresh Darknet Feed',
      fr: 'Actualiser le Flux Darknet',
    },
    accent: '#38bdf8',
    Icon: Terminal,
  },
  mystery: {
    title: {
      pt: 'Edição Extra & Boletim Policial',
      en: 'Extra Edition & Police Blotter',
      fr: 'Édition Spéciale & Main Courante',
    },
    subtitle: {
      pt: 'Recortes do dia, ocorrências discretas e sussurros na cidade',
      en: 'Daily clippings, discreet incidents, and city whispers',
      fr: 'Coupures du jour, incidents discrets et rumeurs en ville',
    },
    buttonLabel: {
      pt: 'Buscar Novas Pistas',
      en: 'Search New Leads',
      fr: 'Chercher de Nouvelles Pistes',
    },
    accent: '#fbbf24',
    Icon: Newspaper,
  },
  fantasy: {
    title: {
      pt: 'Quadro da Taverna & Pergaminhos',
      en: 'Tavern Board & Scrolls',
      fr: 'Tableau de Taverne & Parchemins',
    },
    subtitle: {
      pt: 'Contratos afixados, rumores de estradas e notícias dos reinos',
      en: 'Posted contracts, road rumors, and news from the realms',
      fr: 'Contrats affichés, rumeurs des routes et nouvelles des royaumes',
    },
    buttonLabel: {
      pt: 'Ouvir Novos Boatos',
      en: 'Hear New Rumors',
      fr: 'Écouter les Rumeurs',
    },
    accent: '#d4af37',
    Icon: ScrollText,
  },
};

const URGENCY_META: Record<
  RumorUrgency,
  { pt: string; en: string; fr: string; color: string; bg: string }
> = {
  urgent: {
    pt: 'URGENTE',
    en: 'URGENT',
    fr: 'URGENT',
    color: '#f87171',
    bg: 'rgba(248, 113, 113, 0.14)',
  },
  medium: {
    pt: 'EM DESTAQUE',
    en: 'HIGHLIGHTED',
    fr: 'À LA UNE',
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.14)',
  },
  low: {
    pt: 'RUMOR',
    en: 'RUMOR',
    fr: 'RUMEUR',
    color: '#93c5fd',
    bg: 'rgba(147, 197, 253, 0.14)',
  },
};

export function NewsRumorsModal({
  open,
  campaign,
  language,
  isFetching,
  isBusy,
  onClose,
  onFetchRumors,
  onInvestigateRumor,
  onTrackRumorQuest,
}: NewsRumorsModalProps) {
  if (!open) return null;

  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const theme = campaign.world.primaryTheme;
  const meta = CHANNEL_THEME_META[theme] ?? CHANNEL_THEME_META.fantasy;
  const titleText = pickLang(language, meta.title.pt, meta.title.en, meta.title.fr);
  const subtitleText = pickLang(language, meta.subtitle.pt, meta.subtitle.en, meta.subtitle.fr);
  const btnText = pickLang(language, meta.buttonLabel.pt, meta.buttonLabel.en, meta.buttonLabel.fr);
  const ThemeIcon = meta.Icon;
  const clock = campaign.worldClock;
  const rumors = campaign.rumors ?? [];
  const isEnded =
    campaign.status === 'ended_fallen' || campaign.status === 'ended_victory';

  const weatherMeta = clock
    ? WEATHER_META[clock.weatherType ?? 'cloudy']
    : null;

  return (
    <div
      onClick={onClose}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)]"
              style={{ backgroundColor: `${meta.accent}18`, color: meta.accent }}
            >
              <ThemeIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                  {titleText}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                  <Signal className="h-2.5 w-2.5" />
                  {t('AO VIVO', 'LIVE', 'EN DIRECT')}
                </span>
              </div>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {subtitleText}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEnded ? (
              <button
                type="button"
                disabled={isFetching}
                onClick={onFetchRumors}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-ink)] transition hover:brightness-110 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
                />
                <span>{isFetching ? t('Sintonizando...', 'Tuning in...', 'Réglage...') : btnText}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Context Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-4 py-2 text-[11px] text-[var(--text-secondary)] sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-[var(--accent)]" />
              {campaign.currentLocation}
            </span>
            {clock ? (
              <span className="font-mono-tech text-[var(--text-primary)]">
                {t('Dia', 'Day', 'Jour')} {clock.day} · {formatClockTime(clock.hour ?? 8, clock.minute ?? 30)}
              </span>
            ) : null}
            {weatherMeta ? (
              <span style={{ color: weatherMeta.color }}>
                {weatherMeta.label[language]}
              </span>
            ) : null}
          </div>
          {clock?.countdown ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warning)]/40 bg-[var(--warning)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--warning)]">
              <AlertTriangle className="h-3 w-3" />
              {clock.countdown.daysLeft}d · {clock.countdown.label}
            </span>
          ) : null}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {rumors.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-6 text-center">
              <ThemeIcon
                className="mb-3 h-10 w-10 opacity-75"
                style={{ color: meta.accent }}
              />
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {t('Nenhum boletim captado ainda', 'No bulletins picked up yet', 'Aucun bulletin capté pour le moment')}
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                {t(
                  'Clique em',
                  'Click',
                  'Cliquez sur',
                )}{' '}
                <strong>{btnText}</strong>{' '}
                {t(
                  'para ouvir o que está acontecendo no mundo agora (no dia e hora exatos da sua campanha) e descobrir ganchos, suprimentos e missões extras.',
                  'to hear what is happening in the world right now (at the exact day and hour of your campaign) and uncover leads, supplies, and side quests.',
                  'pour entendre ce qui se passe dans le monde maintenant (au jour et à l’heure exacts de votre campagne) et découvrir pistes, vivres et quêtes.',
                )}
              </p>
              {!isEnded ? (
                <button
                  type="button"
                  disabled={isFetching}
                  onClick={onFetchRumors}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition hover:brightness-110 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {isFetching ? t('Captando sinais do mundo...', 'Picking up world signals...', 'Réception des signaux...') : btnText}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              {rumors.map((rumor) => {
                const urg = URGENCY_META[rumor.urgency] ?? URGENCY_META.medium;
                const alreadyTracked = campaign.player.quests.some(
                  (q) =>
                    q.title.toLowerCase() ===
                    (rumor.questTitle || rumor.headline).toLowerCase(),
                );
                return (
                  <article
                    key={rumor.id}
                    className={`rounded-2xl border p-4 transition ${
                      rumor.investigated
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 opacity-75'
                        : 'border-[var(--border-strong)]/60 bg-[var(--bg-elevated)] hover:border-[var(--accent)]/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px]">
                          <span
                            className="rounded-full px-2 py-0.5 font-bold tracking-wider"
                            style={{ color: urg.color, backgroundColor: urg.bg }}
                          >
                            {pickLang(language, urg.pt, urg.en, urg.fr)}
                          </span>
                          <span className="font-semibold text-[var(--text-secondary)]">
                            {rumor.source}
                          </span>
                          <span className="text-[var(--text-muted)]">·</span>
                          <span className="font-mono-tech text-[var(--text-muted)]">
                            {t('Dia', 'Day', 'Jour')} {rumor.dayGenerated}, {rumor.timeGenerated}
                          </span>
                          {rumor.locationHint ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[var(--accent)]">
                              <MapPin className="h-2.5 w-2.5" />
                              {rumor.locationHint}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] sm:text-[15px]">
                          {rumor.headline}
                        </h3>
                      </div>

                      {rumor.investigated ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--success)]/40 bg-[var(--success)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                          <CheckCircle2 className="h-3 w-3" />
                          {t('Investigado', 'Investigated', 'Enquêté')}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13px]">
                      {rumor.body}
                    </p>

                    {!isEnded ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            onInvestigateRumor(rumor);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition hover:brightness-110 disabled:opacity-45"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          {t('Investigar Agora', 'Investigate Now', 'Enquêter Maintenant')}
                        </button>

                        <button
                          type="button"
                          disabled={alreadyTracked}
                          onClick={() => onTrackRumorQuest(rumor)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                          {alreadyTracked
                            ? t('Já está em Missões', 'Already in Quests', 'Déjà dans les Quêtes')
                            : t('Salvar como Missão', 'Save as Quest', 'Enregistrer en Quête')}
                        </button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
