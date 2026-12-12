import {
  Award,
  Check,
  Pencil,
  RotateCcw,
  Ruler,
  Scale,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ASI_LEVELS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  BG3_BUILD_PRESETS,
  EPIC_BOON_ATTRIBUTE_CAP,
  formatModifier,
  getAttributeModifier,
  getAttributeTierMeta,
  getEquippedGearBonuses,
  getNextAsiLevel,
  getProficiencyBonus,
  MAX_LEVEL,
  NATURAL_ATTRIBUTE_CAP,
} from '../engine/rpgSystem';
import { isDndRuleset } from '../engine/dnd52Rules';
import { getBg3PresetText } from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
import type {
  Campaign,
  CharacterAttributes,
  LanguageId,
  PlayerState,
} from '../types/game';

interface ProtagonistEditModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  onClose: () => void;
  onOpenRespec?: () => void;
  onSaveProfile: (
    patch: Partial<
      Pick<
        PlayerState,
        | 'name'
        | 'age'
        | 'occupation'
        | 'height'
        | 'physique'
        | 'appearance'
        | 'attributes'
      >
    >,
  ) => void;
}

const PHYSIQUE_PRESETS_LOCALIZED: Array<{
  pt: string;
  en: string;
  fr: string;
}> = [
  { pt: 'Franzino', en: 'Frail', fr: 'Chétif' },
  { pt: 'Comum / Não atlético', en: 'Average / Non-athletic', fr: 'Ordinaire / Non athlétique' },
  { pt: 'Médio', en: 'Medium', fr: 'Moyen' },
  { pt: 'Atlético', en: 'Athletic', fr: 'Athlétique' },
  { pt: 'Forte / Robusto', en: 'Strong / Sturdy', fr: 'Fort / Robuste' },
];

export function ProtagonistEditModal({
  open,
  campaign,
  language,
  onClose,
  onOpenRespec,
  onSaveProfile,
}: ProtagonistEditModalProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const player = campaign.player;
  const [name, setName] = useState(player.name);
  const [age, setAge] = useState(String(player.age));
  const [occupation, setOccupation] = useState(player.occupation);
  const [height, setHeight] = useState(player.height ?? '');
  const [physique, setPhysique] = useState(player.physique ?? '');
  const [appearance, setAppearance] = useState(player.appearance ?? '');
  const [attrs, setAttrs] = useState<CharacterAttributes>({
    ...player.attributes,
  });
  const [gmOverrideOpen, setGmOverrideOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(player.name);
    setAge(String(player.age));
    setOccupation(player.occupation);
    setHeight(player.height ?? '');
    setPhysique(player.physique ?? '');
    setAppearance(player.appearance ?? '');
    setAttrs({ ...player.attributes });
    setGmOverrideOpen(false);
  }, [open, player]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isDnd = isDndRuleset(campaign);
  const hasEpicBoon = Boolean(
    player.dnd?.featIds.some((id) => id.startsWith('boon_')),
  );
  const attrCap = isDnd && hasEpicBoon ? EPIC_BOON_ATTRIBUTE_CAP : NATURAL_ATTRIBUTE_CAP;
  const gearBonuses = getEquippedGearBonuses(player.inventory);
  const level = Math.max(1, Math.min(MAX_LEVEL, player.level));
  const profBonus = getProficiencyBonus(level);
  const earnedAsis = ASI_LEVELS.filter((lv) => lv <= level).length;
  const nextAsi = getNextAsiLevel(level);

  // Authentic D&D 5.2 / BG3 baseline sum: 72–75 at Lv1 (27-pt buy + background +2/+1) + 2 per ASI earned
  const baseSum = ATTRIBUTE_KEYS.reduce((acc, k) => acc + (attrs[k] ?? 10), 0);
  const recommendedMin = 71 + earnedAsis * 2;
  const recommendedMax = 76 + earnedAsis * 2;
  const rulesLabel = isDnd ? 'D&D 5.2 (2024)' : 'BG3';
  const balanceStatus =
    baseSum > recommendedMax
      ? {
          label: t(
            `Acima da curva ${rulesLabel} para Nv.${level} (recomendado ${recommendedMin}–${recommendedMax})`,
            `Above ${rulesLabel} curve for Lv.${level} (recommended ${recommendedMin}–${recommendedMax})`,
            `Au-dessus de la courbe ${rulesLabel} pour Nv.${level} (recommandé ${recommendedMin}–${recommendedMax})`,
          ),
          color: '#fb923c',
        }
      : baseSum < recommendedMin
        ? {
            label: t(
              `Build desafiadora para Nv.${level} (padrão ${rulesLabel}: ${recommendedMin}–${recommendedMax})`,
              `Challenging build for Lv.${level} (${rulesLabel} standard: ${recommendedMin}–${recommendedMax})`,
              `Build exigeant pour Nv.${level} (standard ${rulesLabel} : ${recommendedMin}–${recommendedMax})`,
            ),
            color: '#38bdf8',
          }
        : {
            label: t(
              `Equilibrada no padrão ${rulesLabel} Nv.${level} (${recommendedMin}–${recommendedMax} pts totais)`,
              `Balanced on ${rulesLabel} Lv.${level} standard (${recommendedMin}–${recommendedMax} total pts)`,
              `Équilibré selon ${rulesLabel} Nv.${level} (${recommendedMin}–${recommendedMax} pts au total)`,
            ),
            color: 'var(--success)',
          };

  const applyPreset = (presetAttrs: CharacterAttributes) => {
    // Apply preset + distribute earned ASIs evenly onto highest 1-2 stats without exceeding cap
    const next: CharacterAttributes = { ...presetAttrs };
    const sorted = [...ATTRIBUTE_KEYS].sort((a, b) => next[b] - next[a]);
    let asiPoints = earnedAsis * 2;
    let idx = 0;
    while (asiPoints > 0 && idx < sorted.length) {
      const key = sorted[idx];
      if (next[key] < attrCap) {
        next[key] += 1;
        asiPoints -= 1;
      } else {
        idx += 1;
      }
    }
    setAttrs(next);
  };

  const handleSave = () => {
    const clampedAttrs: CharacterAttributes = {
      str: Math.max(6, Math.min(attrCap, Math.round(attrs.str))),
      dex: Math.max(6, Math.min(attrCap, Math.round(attrs.dex))),
      con: Math.max(6, Math.min(attrCap, Math.round(attrs.con))),
      int: Math.max(6, Math.min(attrCap, Math.round(attrs.int))),
      wis: Math.max(6, Math.min(attrCap, Math.round(attrs.wis))),
      cha: Math.max(6, Math.min(attrCap, Math.round(attrs.cha))),
    };

    onSaveProfile({
      name: name.trim() || player.name,
      age: Math.max(14, Math.min(120, Math.round(Number(age) || player.age))),
      occupation: occupation.trim() || player.occupation,
      height: height.trim() || undefined,
      physique: physique.trim() || undefined,
      appearance: appearance.trim() || undefined,
      attributes: clampedAttrs,
    });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-md"
      role="dialog"
      aria-label={t(
        'Editar Ficha do Protagonista',
        'Edit Protagonist Sheet',
        'Modifier la fiche du protagoniste',
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/65 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Pencil className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)] sm:text-base">
                {isDnd
                  ? t(
                      'Editar Protagonista · D&D 5.2 (2024)',
                      'Edit Protagonist · D&D 5.2 (2024)',
                      'Modifier le protagoniste · D&D 5.2 (2024)',
                    )
                  : t(
                      'Editar Protagonista & Build BG3',
                      'Edit Protagonist & BG3 Build',
                      'Modifier protagoniste et build BG3',
                    )}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t(
                  `Nível ${level}/${MAX_LEVEL} · Proficiência +${profBonus}`,
                  `Level ${level}/${MAX_LEVEL} · Proficiency +${profBonus}`,
                  `Niveau ${level}/${MAX_LEVEL} · Maîtrise +${profBonus}`,
                )}{' '}
                ·{' '}
                {nextAsi
                  ? t(
                      `Próx. ASI/Talento: Nv.${nextAsi}`,
                      `Next ASI/Feat: Lv.${nextAsi}`,
                      `Prochain ASI/Don : Nv.${nextAsi}`,
                    )
                  : t('Nível Máximo', 'Max Level', 'Niveau maximum')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Identity & Biometrics */}
          <section className="space-y-3">
            <h3 className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              <User className="h-3.5 w-3.5" />
              {t('Identidade & Biometria', 'Identity & Biometrics', 'Identité & Biométrie')}
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {t('Nome do Protagonista', 'Protagonist Name', 'Nom du protagoniste')}
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('Ex.: Jonas', 'E.g.: Jonas', 'Ex. : Jonas')}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <label className="block">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {t('Idade', 'Age', 'Âge')}
                </span>
                <input
                  type="number"
                  min={14}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {t('Ocupação / Classe', 'Occupation / Class', 'Profession / Classe')}
                </span>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder={t(
                    'Ex.: Investigador / Estrategista Civil',
                    'E.g.: Investigator / Civil Strategist',
                    'Ex. : Enquêteur / Stratège civil',
                  )}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <label className="block">
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <Ruler className="h-3 w-3 text-[var(--accent)]" />
                  {t('Altura', 'Height', 'Taille')}
                </span>
                <input
                  type="text"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder={t('Ex.: 1,70m', 'E.g.: 5\'7" / 1.70m', 'Ex. : 1,70 m')}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>
            </div>

            <div>
              <label className="block">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {t(
                    'Porte Físico (influencia testes físicos e realismo da IA)',
                    'Physique (affects physical checks and AI realism)',
                    'Corpulence (influence les tests physiques et le réalisme IA)',
                  )}
                </span>
                <input
                  type="text"
                  value={physique}
                  onChange={(e) => setPhysique(e.target.value)}
                  placeholder={t(
                    'Ex.: Comum / Não atlético',
                    'E.g.: Average / Non-athletic',
                    'Ex. : Ordinaire / Non athlétique',
                  )}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {PHYSIQUE_PRESETS_LOCALIZED.map((preset) => {
                  const presetLabel = t(preset.pt, preset.en, preset.fr);
                  return (
                    <button
                      key={preset.pt}
                      type="button"
                      onClick={() => setPhysique(presetLabel)}
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium transition ${
                        physique === presetLabel
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {presetLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="text-[11px] text-[var(--text-muted)]">
                {t(
                  'Aparência & Detalhes (usado pela IA e geração de retrato)',
                  'Appearance & Details (used by AI and portrait generation)',
                  'Apparence & Détails (utilisés par l’IA et la création de portrait)',
                )}
              </span>
              <textarea
                rows={2}
                value={appearance}
                onChange={(e) => setAppearance(e.target.value)}
                placeholder={t(
                  'Ex.: 1,70m, porte comum não atlético, cabelo castanho curto, olhar atento...',
                  'E.g.: 1.70m, average build, short brown hair, sharp gaze...',
                  'Ex. : 1,70 m, corpulence moyenne, cheveux châtains courts, regard attentif...',
                )}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </label>
          </section>

          {/* BG3 Attributes & Build Calibration */}
          <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Award className="h-3.5 w-3.5" />
                {isDnd
                  ? t(
                      'Build D&D 5.2 (2024) — Point Buy & Marcos',
                      'D&D 5.2 (2024) Build — Point Buy & Milestones',
                      'Build D&D 5.2 (2024) — Point Buy & Paliers',
                    )
                  : t(
                      `Atributos Base — Escala BG3 / D&D 5e (6 a ${NATURAL_ATTRIBUTE_CAP})`,
                      `Base Attributes — BG3 / D&D 5e Scale (6 to ${NATURAL_ATTRIBUTE_CAP})`,
                      `Attributs de base — Échelle BG3 / D&D 5e (6 à ${NATURAL_ATTRIBUTE_CAP})`,
                    )}
              </h3>
              <span
                className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[10px] font-semibold"
                style={{ color: balanceStatus.color }}
              >
                <Scale className="h-3 w-3" />
                {t(`Soma: ${baseSum} pts`, `Total: ${baseSum} pts`, `Somme : ${baseSum} pts`)}
              </span>
            </div>

            {isDnd ? (
              <div className="space-y-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {t(
                        'Atributos controlados por Point Buy (27 pts) + Antecedente (+2/+1) + Marcos',
                        'Attributes governed by Point Buy (27 pts) + Background (+2/+1) + Milestones',
                        'Attributs régis par Point Buy (27 pts) + Historique (+2/+1) + Paliers',
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {language === 'en' ? (
                        <>
                          To redistribute stats without breaking the D&amp;D 5.2 curve, use{' '}
                          <strong className="text-[var(--accent)]">Official Respec</strong> (shows exact remaining points).
                        </>
                      ) : language === 'fr' ? (
                        <>
                          Pour redistribuer sans briser la courbe D&amp;D 5.2, utilisez le{' '}
                          <strong className="text-[var(--accent)]">Respec officiel</strong> (affiche exactement les points restants).
                        </>
                      ) : (
                        <>
                          Para redistribuir atributos sem quebrar a curva D&amp;D 5.2, use o{' '}
                          <strong className="text-[var(--accent)]">Respec Oficial</strong> (mostra exatamente quantos pontos restam).
                        </>
                      )}
                    </p>
                  </div>
                  {(player.dnd?.pendingAsiOrFeat ?? 0) > 0 ||
                  player.dnd?.pendingSubclassChoice ||
                  player.dnd?.pendingEpicBoon ||
                  player.attributePoints > 0 ? (
                    <span className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-300">
                      {t(
                        '⚠ Evolução/Pontos pendentes',
                        '⚠ Pending level up/points',
                        '⚠ Évolution/Points en attente',
                      )}
                    </span>
                  ) : (
                    <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                      {t(
                        '✓ Build completa · 0 pts pendentes',
                        '✓ Complete build · 0 pts left',
                        '✓ Build complet · 0 pt restant',
                      )}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-1.5 text-center">
                  {ATTRIBUTE_KEYS.map((key) => {
                    const meta = ATTRIBUTE_META[key];
                    const baseVal = attrs[key] ?? 10;
                    const gearAdd = gearBonuses[key] ?? 0;
                    const effVal = Math.min(24, baseVal + gearAdd);
                    return (
                      <div
                        key={`sum_${key}`}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-2"
                      >
                        <div className="text-[9px] font-bold text-[var(--text-muted)]">
                          {meta.short[language]}
                        </div>
                        <div className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                          {effVal}
                        </div>
                        <div className="font-mono-tech text-[10px] text-[var(--accent)]">
                          {formatModifier(getAttributeModifier(effVal))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {onOpenRespec ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenRespec();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[#111] shadow transition hover:brightness-110"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t(
                        'Abrir Respec Oficial (27 pts + Marcos)',
                        'Open Official Respec (27 pts + Milestones)',
                        'Ouvrir Respec officiel (27 pts + Paliers)',
                      )}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setGmOverrideOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil className="h-3 w-3" />
                    {gmOverrideOpen
                      ? t(
                          'Ocultar Edição Livre (Modo Mestre)',
                          'Hide Free Edit (GM Mode)',
                          'Masquer l’édition libre (Mode MJ)',
                        )
                      : t(
                          'Modo Mestre: Edição Livre de Atributos',
                          'GM Mode: Free Attribute Edit',
                          'Mode MJ : Édition libre des attributs',
                        )}
                  </button>
                </div>
              </div>
            ) : null}

            {!isDnd || gmOverrideOpen ? (
              <>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  <div className="font-semibold" style={{ color: balanceStatus.color }}>
                    {balanceStatus.label}
                  </div>
                  <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                    {language === 'en' ? (
                      <>
                        <strong>{rulesLabel} Scale:</strong> <strong>8–9</strong> = below average ·{' '}
                        <strong>10–11</strong> = common citizen · <strong>14–15</strong> = professional ·{' '}
                        <strong>16–17</strong> = elite · <strong>20</strong> = natural cap ({isDnd ? 'Epic Boons at Lv.19 allow up to 30' : 'only legendary gear goes up to 24'}). ASIs/Feats arrive at levels{' '}
                        <strong>4, 8, 12, 16, and 19</strong>.
                      </>
                    ) : language === 'fr' ? (
                      <>
                        <strong>Échelle {rulesLabel} :</strong> <strong>8–9</strong> = sous la moyenne ·{' '}
                        <strong>10–11</strong> = civil commun · <strong>14–15</strong> = professionnel ·{' '}
                        <strong>16–17</strong> = élite · <strong>20</strong> = plafond naturel ({isDnd ? 'les Dons épiques au Nv.19 permettent jusqu’à 30' : 'seul l’équipement légendaire monte jusqu’à 24'}). ASI/Dons aux niveaux{' '}
                        <strong>4, 8, 12, 16 et 19</strong>.
                      </>
                    ) : (
                      <>
                        <strong>Escala {rulesLabel}:</strong> <strong>8–9</strong> = abaixo da média ·{' '}
                        <strong>10–11</strong> = civil comum · <strong>14–15</strong> = profissional ·{' '}
                        <strong>16–17</strong> = elite · <strong>20</strong> = teto natural ({isDnd ? 'Dádivas Épicas no Nv.19 permitem até 30' : 'só equipamentos lendários ultrapassam até 24'}). ASIs/Talentos vêm nos níveis{' '}
                        <strong>4, 8, 12, 16 e 19</strong>.
                      </>
                    )}
                  </p>
                </div>

                {/* 1-Click BG3 Build Presets */}
                <div>
                  <div className="mb-1.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                    {t(
                      `Presets Equilibrados de Build (ajustados para Nv.${level})`,
                      `Balanced Build Presets (scaled to Lv.${level})`,
                      `Préréglages équilibrés de build (ajustés Nv.${level})`,
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {BG3_BUILD_PRESETS.map((preset) => {
                      const presetText = getBg3PresetText(preset.id, language);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset.attributes)}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40"
                        >
                          <div className="text-xs font-semibold text-[var(--text-primary)]">
                            {presetText.label}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {presetText.summary}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Attribute Steppers with live BG3 Tier Labels */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {ATTRIBUTE_KEYS.map((key) => {
                    const meta = ATTRIBUTE_META[key];
                    const baseVal = attrs[key] ?? 10;
                    const gearAdd = gearBonuses[key] ?? 0;
                    const effVal = Math.min(24, baseVal + gearAdd);
                    const mod = getAttributeModifier(effVal);
                    const tier = getAttributeTierMeta(baseVal, language);

                    return (
                      <div
                        key={key}
                        className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-center"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          {meta.short[language]} · {meta.full[language]}
                        </span>
                        <div className="mt-1 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={baseVal <= 6}
                            onClick={() =>
                              setAttrs((prev) => ({
                                ...prev,
                                [key]: Math.max(6, (prev[key] ?? 10) - 1),
                              }))
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35"
                          >
                            -
                          </button>
                          <div className="min-w-[44px]">
                            <div className="font-display text-lg font-bold text-[var(--text-primary)]">
                              {baseVal}
                            </div>
                            <div className="font-mono-tech text-[10px] text-[var(--accent)]">
                              {formatModifier(mod)}
                              {gearAdd !== 0 ? (
                                <span className="ml-0.5 text-[var(--success)]">
                                  ({gearAdd > 0 ? `+${gearAdd}` : gearAdd})
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={baseVal >= attrCap}
                            onClick={() =>
                              setAttrs((prev) => ({
                                ...prev,
                                [key]: Math.min(
                                  attrCap,
                                  (prev[key] ?? 10) + 1,
                                ),
                              }))
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35"
                          >
                            +
                          </button>
                        </div>
                        <span
                          className="mt-1.5 rounded-full bg-[var(--bg-canvas)]/80 px-2 py-0.5 text-[9px] font-semibold"
                          style={{ color: tier.color }}
                        >
                          {tier.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
            {t(
              'Sincronizado na hora com dados e memória da IA',
              'Synced live with rolls and AI memory',
              'Synchronisé en direct avec les jets et la mémoire IA',
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            >
              {t('Cancelar', 'Cancel', 'Annuler')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] transition hover:brightness-110"
            >
              <Check className="h-3.5 w-3.5" />
              {t('Salvar Ficha', 'Save Sheet', 'Enregistrer la fiche')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
