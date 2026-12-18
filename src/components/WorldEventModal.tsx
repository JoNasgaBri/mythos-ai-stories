import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CloudLightning,
  Dices,
  Heart,
  Home,
  Lock,
  Scale,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import {
  ATTRIBUTE_META,
  formatModifier,
  getAttributeModifier,
  getEffectiveAttributes,
  getSupplyMetaForTheme,
  RELATIONSHIP_META,
  SUPPLY_KEYS,
} from '../engine/rpgSystem';
import { computeNpcCombatProfile } from '../engine/dnd52Rules';
import { pickLang } from '../i18n/pure';
import type {
  AttributeId,
  Campaign,
  LanguageId,
  WorldEventCategory,
  WorldEventChoice,
  WorldEventRecord,
} from '../types/game';

interface WorldEventInlineCardProps {
  event: WorldEventRecord;
  campaign: Campaign;
  language: LanguageId;
  isBusy: boolean;
  onSelectChoice: (choice: WorldEventChoice, actorNpcId?: string) => void;
}

const CATEGORY_META: Record<
  WorldEventCategory,
  { pt: string; en: string; fr: string; accent: string; bg: string; Icon: typeof Zap }
> = {
  crisis: {
    pt: 'Emergência no Mundo',
    en: 'World Emergency',
    fr: 'Urgence Mondiale',
    accent: '#f87171',
    bg: 'rgba(248, 113, 113, 0.14)',
    Icon: AlertTriangle,
  },
  dilemma: {
    pt: 'Dilema Decisivo',
    en: 'Decisive Dilemma',
    fr: 'Dilemme Décisif',
    accent: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.14)',
    Icon: Scale,
  },
  opportunity: {
    pt: 'Oportunidade Rara',
    en: 'Rare Opportunity',
    fr: 'Opportunité Rare',
    accent: '#4ade80',
    bg: 'rgba(74, 222, 128, 0.14)',
    Icon: Sparkles,
  },
  encounter: {
    pt: 'Encontro Inesperado',
    en: 'Unexpected Encounter',
    fr: 'Rencontre Inattendue',
    accent: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    Icon: Users,
  },
  base: {
    pt: 'Evento na Base',
    en: 'Base Event',
    fr: 'Événement à la Base',
    accent: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.14)',
    Icon: Home,
  },
  weather: {
    pt: 'Clima & Ambiente',
    en: 'Weather & Environment',
    fr: 'Météo & Environnement',
    accent: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.14)',
    Icon: CloudLightning,
  },
};

export function WorldEventInlineCard({
  event,
  campaign,
  language,
  isBusy,
  onSelectChoice,
}: WorldEventInlineCardProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const [selectedActorId, setSelectedActorId] = useState<'player' | string>('player');
  useEffect(() => {
    setSelectedActorId('player');
  }, [event.id]);

  const partyCompanions = campaign.codex.npcs.filter(
    (n) => n.inParty && n.status === 'alive',
  );
  const selectedNpc =
    selectedActorId !== 'player'
      ? partyCompanions.find((n) => n.id === selectedActorId) ?? null
      : null;
  const heroAttrs = getEffectiveAttributes(campaign.player);
  const activeActorAttrs = selectedNpc
    ? computeNpcCombatProfile(selectedNpc, campaign.ruleset, campaign.difficulty).effectiveAttrs
    : heroAttrs;

  const meta = CATEGORY_META[event.category] ?? CATEGORY_META.dilemma;
  const categoryLabel = pickLang(language, meta.pt, meta.en, meta.fr);
  const CatIcon = meta.Icon;
  const supplyMeta = getSupplyMetaForTheme(campaign.world.primaryTheme, language);

  const reactionNpc = event.companionReaction
    ? campaign.codex.npcs.find((n) =>
        n.name
          .toLowerCase()
          .includes(event.companionReaction!.speaker.toLowerCase()),
      )
    : undefined;
  const reactionRel = reactionNpc
    ? RELATIONSHIP_META[reactionNpc.relationship ?? 'friend']
    : null;
  const isRomanticCompanion =
    reactionNpc?.relationship === 'romance' ||
    reactionNpc?.relationship === 'partner';

  const buildImpactChips = (choice: WorldEventChoice) => {
    const chips: Array<{ label: string; positive?: boolean; neutral?: boolean }> = [];

    if (choice.requiresRoll) {
      const attr: AttributeId = choice.attribute ?? 'wis';
      const attrShort = ATTRIBUTE_META[attr].short[language];
      const mod = getAttributeModifier(activeActorAttrs[attr] ?? 10);
      chips.push({
        label: `${t('Teste d20', 'd20 Check', 'Jet d20')} (${attrShort} ${formatModifier(mod)})`,
        neutral: true,
      });
    }

    if (choice.supplyDeltas) {
      for (const k of SUPPLY_KEYS) {
        const d = choice.supplyDeltas[k];
        if (typeof d === 'number' && d !== 0) {
          chips.push({
            label: `${d > 0 ? '+' : ''}${d} ${supplyMeta[k].label}`,
            positive: d > 0,
          });
        }
      }
    }
    if (typeof choice.currencyDelta === 'number' && choice.currencyDelta !== 0) {
      const unit = campaign.player.currency?.label ?? t('Ouro', 'Gold', 'Or');
      chips.push({
        label: `${choice.currencyDelta > 0 ? '+' : ''}${choice.currencyDelta} ${unit}`,
        positive: choice.currencyDelta > 0,
      });
    }
    if (typeof choice.defenseDelta === 'number' && choice.defenseDelta !== 0) {
      chips.push({
        label: `${choice.defenseDelta > 0 ? '+' : ''}${choice.defenseDelta} ${t('Defesa', 'Defense', 'Défense')}`,
        positive: choice.defenseDelta > 0,
      });
    }
    if (typeof choice.affinityDelta === 'number' && choice.affinityDelta !== 0) {
      chips.push({
        label: `${choice.affinityDelta > 0 ? '+' : ''}${choice.affinityDelta} ${t('Afinidade', 'Affinity', 'Affinité')}${choice.targetNpcName ? ` (${choice.targetNpcName})` : ''}`,
        positive: choice.affinityDelta > 0,
      });
    }
    if (typeof choice.vigorDelta === 'number' && choice.vigorDelta !== 0) {
      chips.push({
        label: `${choice.vigorDelta > 0 ? '+' : ''}${choice.vigorDelta} ${campaign.ruleset === 'dnd5e_2024' ? t('PV', 'HP', 'PV') : t('Vigor', 'Vigor', 'Vigueur')}`,
        positive: choice.vigorDelta > 0,
      });
    }
    if (typeof choice.tensionDelta === 'number' && choice.tensionDelta !== 0) {
      chips.push({
        label: `${choice.tensionDelta > 0 ? '+' : ''}${choice.tensionDelta} ${t('Tensão', 'Tension', 'Tension')}`,
        positive: choice.tensionDelta < 0,
      });
    }
    return chips;
  };

  return (
    <article
      aria-label={t('Evento Dinâmico do Mundo', 'Dynamic World Event', 'Événement Dynamique du Monde')}
      className="animate-modal-spring overflow-hidden rounded-2xl border-2 bg-[var(--bg-surface)] shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
      style={{ borderColor: `${meta.accent}80` }}
    >
      {/* Dramatic Category Banner */}
      <div
        className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4"
        style={{
          background: `linear-gradient(135deg, ${meta.bg}, transparent 75%)`,
        }}
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border"
            style={{
              borderColor: `${meta.accent}65`,
              backgroundColor: meta.bg,
              color: meta.accent,
            }}
          >
            <CatIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
              <span style={{ color: meta.accent }}>{categoryLabel}</span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="font-mono-tech text-[var(--text-secondary)]">
                {t('Dia', 'Day', 'Jour')} {event.dayTriggered} · {event.timeTriggered}
              </span>
              {event.urgency === 'urgent' ? (
                <span className="rounded-full bg-[#f87171]/20 px-2 py-0.5 text-[9px] text-[#f87171]">
                  {t('URGENTE', 'URGENT', 'URGENT')}
                </span>
              ) : null}
            </div>
            <h3 className="font-display mt-0.5 text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              {event.title}
            </h3>
            {event.triggerReason ? (
              <p className="mt-0.5 text-[10px] italic text-[var(--text-muted)]">
                {t('Mundo Vivo:', 'Living World:', 'Monde Vivant :')} {event.triggerReason}
              </p>
            ) : null}
          </div>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
          style={{
            borderColor: `${meta.accent}60`,
            backgroundColor: meta.bg,
            color: meta.accent,
          }}
        >
          <Lock className="h-3 w-3" />
          {t('Decisão Obrigatória', 'Mandatory Decision', 'Décision Obligatoire')}
        </span>
      </div>

      {/* Body */}
      <div className="space-y-4 p-5">
        <p className="font-reading text-[15px] leading-relaxed text-[var(--text-primary)] sm:text-base">
          {event.description}
        </p>

        {/* Companion Opinion Bubble */}
        {event.companionReaction ? (
          <div className="animate-bubble-left flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
            {reactionNpc?.portraitUrl ? (
              <img
                src={reactionNpc.portraitUrl}
                alt={event.companionReaction.speaker}
                className="h-9 w-9 shrink-0 rounded-xl border object-cover"
                style={{ borderColor: reactionRel?.color || 'var(--accent)' }}
              />
            ) : (
              <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                {event.companionReaction.speaker.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <span style={{ color: reactionRel?.color || 'var(--accent)' }}>
                  {event.companionReaction.speaker}
                </span>
                {isRomanticCompanion ? (
                  <Heart className="h-3 w-3 fill-[#f472b6] text-[#f472b6]" />
                ) : null}
                <span className="text-[10px] font-normal text-[var(--text-muted)]">
                  {t('reage ao evento', 'reacts to event', 'réagit à l’événement')}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed italic text-[var(--text-secondary)] sm:text-[13px]">
                “{event.companionReaction.quote}”
              </p>
            </div>
          </div>
        ) : null}

        {/* Mandatory Choices */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5" style={{ color: meta.accent }} />
              {t('Escolha uma decisão para continuar', 'Choose a decision to continue', 'Choisissez une décision pour continuer')}
            </span>
          </div>

          {partyCompanions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-2.5 py-2 text-[11px]">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Quem age / rola (BG3):', 'Acting Character (BG3):', 'Personnage actif (BG3) :')}
              </span>
              <button
                type="button"
                onClick={() => setSelectedActorId('player')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                  !selectedNpc
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                ★ {campaign.player.name.split(' ')[0]}
              </button>
              {partyCompanions.map((npc) => {
                const prof = computeNpcCombatProfile(npc, campaign.ruleset, campaign.difficulty);
                const mainAttr = npc.assistAttribute ?? 'wis';
                const mod = getAttributeModifier(prof.effectiveAttrs[mainAttr] ?? 10);
                const active = selectedNpc?.id === npc.id;
                return (
                  <button
                    key={npc.id}
                    type="button"
                    onClick={() => setSelectedActorId(npc.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{npc.name.split(' ')[0]}</span>
                    <span className="font-mono-tech text-[9px] opacity-80">
                      {ATTRIBUTE_META[mainAttr].short[language]} {formatModifier(mod)}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="space-y-2">
            {event.choices.map((choice, idx) => {
              const chips = buildImpactChips(choice);
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={isBusy}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  onClick={() => onSelectChoice(choice, selectedNpc?.id)}
                  className="animate-choice-in group block w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)]/95 hover:shadow-md disabled:opacity-45"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-sm">
                      {idx + 1}. {choice.label}
                    </span>
                    {choice.requiresRoll ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--warning)]/40 bg-[var(--warning)]/12 px-1.5 py-0.5 text-[10px] font-bold text-[var(--warning)]">
                        <Dices className="h-3 w-3" />
                        d20
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {choice.consequenceHint}
                  </p>

                  {chips.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {chips.map((chip, cIdx) => (
                        <span
                          key={cIdx}
                          className={`font-mono-tech rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            chip.neutral
                              ? 'bg-[var(--warning)]/14 text-[var(--warning)]'
                              : chip.positive
                                ? 'bg-[var(--success)]/14 text-[var(--success)]'
                                : 'bg-[var(--danger)]/14 text-[var(--danger)]'
                          }`}
                        >
                          {chip.label}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}
