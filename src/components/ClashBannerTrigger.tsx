import {
  Flame,
  Footprints,
  Loader2,
  Scale,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CLASH_ARCHETYPE_META } from '../engine/clashSystem';
import { useI18n } from '../i18n';
import { getClashArchetypeText } from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
import type { ClashArchetype, SuggestedClashCue } from '../types/game';

interface ClashSuggestionCardProps {
  suggestion: SuggestedClashCue;
  isStarting: boolean;
  onAccept: (archetype: ClashArchetype) => void;
  onDismiss: () => void;
}

export function ClashSuggestionCard({
  suggestion,
  isStarting,
  onAccept,
  onDismiss,
}: ClashSuggestionCardProps) {
  const { language } = useI18n();
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const meta = CLASH_ARCHETYPE_META[suggestion.archetype];
  const archText = getClashArchetypeText(suggestion.archetype, language);
  return (
    <div
      style={{ borderColor: `${meta.color}66` }}
      className="animate-beat-enter rounded-2xl border bg-[var(--bg-surface)]/95 p-4 shadow-[var(--shadow-elevated)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            style={{
              backgroundColor: `${meta.color}1F`,
              color: meta.color,
              borderColor: `${meta.color}4D`,
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
          >
            <Zap className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{ color: meta.color }}
                className="text-[10px] font-bold uppercase tracking-wider"
              >
                {t('Confronto Detectado', 'Clash Detected', 'Affrontement Détecté')} · {archText.label}
              </span>
            </div>
            <h4 className="font-display mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
              {suggestion.title}
            </h4>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {suggestion.reason}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isStarting}
            onClick={() => onAccept(suggestion.archetype)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-contrast)] shadow-md transition hover:brightness-110 disabled:opacity-50"
          >
            {isStarting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Swords className="h-3.5 w-3.5" />
            )}
            <span>
              {isStarting
                ? t('Preparando arena...', 'Preparing arena...', 'Préparation de l’arène...')
                : t('Ativar Modo Confronto', 'Enter Clash Mode', 'Activer le Mode Affrontement')}
            </span>
          </button>
          <button
            type="button"
            disabled={isStarting}
            onClick={onDismiss}
            className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            {t('Continuar só no texto', 'Continue text only', 'Continuer en texte seul')}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ClashLauncherModalProps {
  open: boolean;
  isStarting: boolean;
  onClose: () => void;
  onStartClash: (opts: {
    requestedArchetype?: ClashArchetype;
    customPremise?: string;
  }) => void;
}

const ARCHETYPE_CARDS: Array<{
  id: ClashArchetype | 'auto';
  title: { pt: string; en: string; fr: string };
  desc: { pt: string; en: string; fr: string };
  color: string;
  icon: typeof Swords;
}> = [
  {
    id: 'auto',
    title: {
      pt: 'Detectar da Cena (Auto)',
      en: 'Detect from Scene (Auto)',
      fr: 'Détecter de la Scène (Auto)',
    },
    desc: {
      pt: 'A IA lê a cena atual e monta o arquétipo e inimigos automaticamente.',
      en: 'AI reads the current scene and configures the clash archetype and enemies automatically.',
      fr: 'L’IA lit la scène actuelle et configure automatiquement l’archétype et les ennemis.',
    },
    color: '#d4af37',
    icon: Sparkles,
  },
  {
    id: 'combat',
    title: {
      pt: 'Combate / Chefe',
      en: 'Combat / Boss Fight',
      fr: 'Combat / Boss',
    },
    desc: {
      pt: 'Vigor, Postura/Quebra, 3 zonas de distância, terreno e combos.',
      en: 'Vigor, Posture/Break, 3 distance zones, terrain, and combos.',
      fr: 'Vigueur, Posture/Rupture, 3 zones de distance, terrain et combos.',
    },
    color: '#f87171',
    icon: Swords,
  },
  {
    id: 'chase',
    title: {
      pt: 'Perseguição & Fuga',
      en: 'Chase & Escape',
      fr: 'Poursuite & Fuite',
    },
    desc: {
      pt: 'Cabo-de-guerra Fuga vs. Perseguidor com atalhos e obstáculos.',
      en: 'Escape vs. Pursuer tug-of-war with shortcuts and obstacles.',
      fr: 'Bras de fer Évasion vs. Poursuivant avec raccourcis et obstacles.',
    },
    color: '#38bdf8',
    icon: Footprints,
  },
  {
    id: 'social',
    title: {
      pt: 'Duelo Social / Interrogatório',
      en: 'Social Duel / Interrogation',
      fr: 'Duel Social / Interrogatoire',
    },
    desc: {
      pt: 'Compostura no lugar de HP + Provas e Fatos Canônicos como armas.',
      en: 'Composure instead of HP + Evidence and Canon Facts as weapons.',
      fr: 'Sang-froid au lieu des PV + Preuves et Faits Canoniques comme armes.',
    },
    color: '#c084fc',
    icon: Scale,
  },
  {
    id: 'siege',
    title: {
      pt: 'Cerco / Horda',
      en: 'Siege / Horde',
      fr: 'Siège / Horde',
    },
    desc: {
      pt: 'Ondas sucessivas + integridade da Barricada + suprimentos.',
      en: 'Successive waves + Barricade integrity + supplies.',
      fr: 'Vagues successives + intégrité de la Barricade + provisions.',
    },
    color: '#fb923c',
    icon: Flame,
  },
];

export function ClashLauncherModal({
  open,
  isStarting,
  onClose,
  onStartClash,
}: ClashLauncherModalProps) {
  const { language } = useI18n();
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const [selected, setSelected] = useState<ClashArchetype | 'auto'>('auto');
  const [customPremise, setCustomPremise] = useState('');

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Iniciar Modo Confronto Tático', 'Start Tactical Clash Mode', 'Lancer le Mode Affrontement Tactique')}
        className="w-full max-w-lg rounded-t-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:rounded-3xl"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#f87171]/45 bg-[#f87171]/15 text-[#f87171]">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {t('Modo Confronto Tático', 'Tactical Clash Mode', 'Mode Affrontement Tactique')}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {t(
                  'Escolha o arquétipo para transformar esta cena em confronto tático.',
                  'Choose an archetype to turn this scene into a tactical clash.',
                  'Choisissez l’archétype pour transformer cette scène en affrontement tactique.',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {ARCHETYPE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = selected === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelected(card.id)}
                style={
                  active
                    ? {
                        borderColor: card.color,
                        backgroundColor: `${card.color}18`,
                      }
                    : undefined
                }
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                  active
                    ? ''
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 hover:border-[var(--border-strong)]'
                }`}
              >
                <div
                  style={{ color: card.color }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/30"
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {pickLang(language, card.title.pt, card.title.en, card.title.fr)}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {pickLang(language, card.desc.pt, card.desc.en, card.desc.fr)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t(
              'Contexto opcional (se quiser guiar quem enfrenta)',
              'Optional context (to guide who you face)',
              'Contexte optionnel (pour préciser qui vous affrontez)',
            )}
          </label>
          <input
            type="text"
            value={customPremise}
            onChange={(e) => setCustomPremise(e.target.value)}
            placeholder={t(
              'Ex.: Emboscada de 2 mercenários no estacionamento...',
              'e.g. Ambush by 2 mercenaries in the parking lot...',
              'Ex. : Embuscade de 2 mercenaires sur le parking...',
            )}
            className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {t('Cancelar', 'Cancel', 'Annuler')}
          </button>
          <button
            type="button"
            disabled={isStarting}
            onClick={() =>
              onStartClash({
                requestedArchetype: selected === 'auto' ? undefined : selected,
                customPremise: customPremise.trim() || undefined,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] shadow-md transition hover:brightness-110 disabled:opacity-50"
          >
            {isStarting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            <span>
              {isStarting
                ? t('Iniciando...', 'Starting...', 'Démarrage...')
                : t('Iniciar Confronto', 'Start Clash', 'Lancer l’Affrontement')}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
