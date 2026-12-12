import { Award, Check, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { DND_CLASSES, DND_FEATS } from '../data/dnd52Catalog';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  EPIC_BOON_ATTRIBUTE_CAP,
  NATURAL_ATTRIBUTE_CAP,
} from '../engine/rpgSystem';
import {
  getClassText,
  getFeatText,
  getSubclassText,
} from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
import type { AttributeId, Campaign, LanguageId } from '../types/game';

export interface LevelUpChoicePayload {
  subclassId?: string;
  asiIncreases?: Partial<Record<AttributeId, number>>;
  featId?: string;
  featAbility?: AttributeId;
  epicBoonId?: string;
  epicBoonAbility?: AttributeId;
}

interface LevelUpModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  onClose: () => void;
  onConfirm: (payload: LevelUpChoicePayload) => void;
}

const GENERAL_FEATS = Object.values(DND_FEATS).filter((f) => f.category === 'general');
const EPIC_BOONS = Object.values(DND_FEATS).filter((f) => f.category === 'epic_boon');

export function LevelUpModal({
  open,
  campaign,
  language,
  onClose,
  onConfirm,
}: LevelUpModalProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const dnd = campaign.player.dnd;
  const cls = dnd ? DND_CLASSES[dnd.classId] : undefined;
  const clsText = cls ? getClassText(cls.id, campaign.world.primaryTheme, false, false, language) : undefined;

  const needsSubclass = Boolean(dnd?.pendingSubclassChoice && !dnd.subclassId && cls);
  const needsAsi = (dnd?.pendingAsiOrFeat ?? 0) > 0;
  const needsBoon = Boolean(dnd?.pendingEpicBoon);

  const unownedGeneralFeats = GENERAL_FEATS.filter((f) => !dnd?.featIds.includes(f.id));
  const [subclassId, setSubclassId] = useState<string>(cls?.subclasses[0]?.id ?? '');
  const [asiMode, setAsiMode] = useState<'asi' | 'feat'>('asi');
  const [asiPoints, setAsiPoints] = useState<Partial<Record<AttributeId, number>>>({});
  const [selectedFeatId, setSelectedFeatId] = useState<string>(
    unownedGeneralFeats[0]?.id ?? GENERAL_FEATS[0]?.id ?? 'grappler',
  );
  const [featAbility, setFeatAbility] = useState<AttributeId>('str');
  const [epicBoonId, setEpicBoonId] = useState<string>(EPIC_BOONS[0]?.id ?? 'boon_combat_prowess');
  const [epicBoonAbility, setEpicBoonAbility] = useState<AttributeId>('str');

  if (!open || !dnd || !cls) return null;

  const spentAsi = Object.values(asiPoints).reduce((s, n) => s + (n ?? 0), 0);
  const chosenFeat = DND_FEATS[selectedFeatId];
  const featOpts = chosenFeat?.abilityBonusOptions ?? ATTRIBUTE_KEYS;
  const validFeatAbility = featOpts.includes(featAbility) ? featAbility : featOpts[0];
  const featAlreadyOwned = dnd.featIds.includes(selectedFeatId);

  const adjustAsi = (key: AttributeId, delta: number) => {
    const base = campaign.player.attributes[key] ?? 10;
    const cur = asiPoints[key] ?? 0;
    const next = cur + delta;
    if (next < 0 || next > 2) return;
    if (base + next > NATURAL_ATTRIBUTE_CAP) return;
    if (spentAsi + delta > 2) return;
    setAsiPoints((prev) => ({ ...prev, [key]: next }));
  };

  const canSubmit =
    (!needsSubclass || Boolean(subclassId)) &&
    (!needsAsi || (asiMode === 'asi' ? spentAsi === 2 : !featAlreadyOwned)) &&
    (!needsBoon || Boolean(epicBoonId));

  const handleConfirm = () => {
    if (!canSubmit) return;
    onConfirm({
      subclassId: needsSubclass ? subclassId : undefined,
      asiIncreases: needsAsi && asiMode === 'asi' ? asiPoints : undefined,
      featId: needsAsi && asiMode === 'feat' ? selectedFeatId : undefined,
      featAbility: needsAsi && asiMode === 'feat' ? validFeatAbility : undefined,
      epicBoonId: needsBoon ? epicBoonId : undefined,
      epicBoonAbility: needsBoon ? epicBoonAbility : undefined,
    });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t(
        'Evolução de Nível D&D 5.2',
        'D&D 5.2 Level Up',
        'Montée de niveau D&D 5.2',
      )}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-[var(--accent)]/50 bg-[var(--bg-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {t(
                  `Evolução D&D 5.2 · Nível ${campaign.player.level}`,
                  `D&D 5.2 Level Up · Level ${campaign.player.level}`,
                  `Évolution D&D 5.2 · Niveau ${campaign.player.level}`,
                )}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {clsText?.label ?? cls.label} ·{' '}
                {t(
                  'Escolha os avanços desbloqueados',
                  'Choose your unlocked advancements',
                  'Choisissez les améliorations débloquées',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-5 overflow-y-auto p-5">
          {/* Subclass Picker (Level 3) */}
          {needsSubclass ? (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {t(
                  '1. Escolha sua Subclasse (Nível 3)',
                  '1. Choose your Subclass (Level 3)',
                  '1. Choisissez votre Sous-classe (Niveau 3)',
                )}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {cls.subclasses.map((sub) => {
                  const subText = getSubclassText(cls.id, sub.id, language);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSubclassId(sub.id)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        subclassId === sub.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {subText?.label ?? sub.label}
                        </span>
                        <span className="rounded bg-black/30 px-1.5 py-0.5 text-[9px] uppercase text-[var(--text-muted)]">
                          {sub.source === 'srd52' ? 'SRD 5.2' : 'MYTHOS'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        {subText?.summary ?? sub.summary}
                      </p>
                      <p className="mt-1.5 text-[10px] font-semibold text-[var(--accent)]">
                        ★ {subText?.bonusFeatureLabel ?? sub.bonusFeatureLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* ASI (+2) vs 2024 General Feat (+1 stat + power) */}
          {needsAsi ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  {t(
                    'Aprimoramento (ASI) ou Talento Geral',
                    'Ability Score Improvement (ASI) or General Feat',
                    'Amélioration (ASI) ou Don général',
                  )}
                </h3>
                <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setAsiMode('asi')}
                    className={`rounded-md px-2.5 py-1 ${
                      asiMode === 'asi' ? 'bg-[var(--accent)] text-black' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t('+2 Atributos', '+2 Attributes', '+2 Attributs')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAsiMode('feat')}
                    className={`rounded-md px-2.5 py-1 ${
                      asiMode === 'feat' ? 'bg-[var(--accent)] text-black' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t('Talento (+1)', 'Feat (+1)', 'Don (+1)')}
                  </button>
                </div>
              </div>

              {asiMode === 'asi' ? (
                <div>
                  <p className="mb-2 text-[11px] text-[var(--text-muted)]">
                    {language === 'en' ? (
                      <>
                        Distribute <strong>{2 - spentAsi}</strong> remaining point(s) (natural cap{' '}
                        {NATURAL_ATTRIBUTE_CAP}):
                      </>
                    ) : language === 'fr' ? (
                      <>
                        Répartissez <strong>{2 - spentAsi}</strong> point(s) restant(s) (plafond naturel{' '}
                        {NATURAL_ATTRIBUTE_CAP}) :
                      </>
                    ) : (
                      <>
                        Distribua <strong>{2 - spentAsi}</strong> ponto(s) restante(s) (teto natural{' '}
                        {NATURAL_ATTRIBUTE_CAP}):
                      </>
                    )}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {ATTRIBUTE_KEYS.map((key) => {
                      const base = campaign.player.attributes[key] ?? 10;
                      const add = asiPoints[key] ?? 0;
                      return (
                        <div
                          key={key}
                          className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2"
                        >
                          <span className="text-[10px] font-bold text-[var(--text-muted)]">
                            {ATTRIBUTE_META[key].short[language]}
                          </span>
                          <span className="font-mono-tech text-base font-bold text-[var(--text-primary)]">
                            {base + add}
                            {add > 0 ? <span className="text-xs text-[var(--success)]"> (+{add})</span> : null}
                          </span>
                          <div className="mt-1.5 flex gap-1">
                            <button
                              type="button"
                              disabled={add <= 0}
                              onClick={() => adjustAsi(key, -1)}
                              className="h-6 w-6 rounded border border-[var(--border-strong)] text-xs font-bold disabled:opacity-35"
                            >
                              −
                            </button>
                            <button
                              type="button"
                              disabled={spentAsi >= 2 || base + add >= NATURAL_ATTRIBUTE_CAP}
                              onClick={() => adjustAsi(key, 1)}
                              className="h-6 w-6 rounded bg-[var(--accent)] text-xs font-bold text-black disabled:opacity-35"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid max-h-[240px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {GENERAL_FEATS.map((f) => {
                      const alreadyOwned = dnd.featIds.includes(f.id);
                      const fText = getFeatText(f.id, language);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={alreadyOwned}
                          onClick={() => setSelectedFeatId(f.id)}
                          className={`rounded-xl border p-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                            selectedFeatId === f.id && !alreadyOwned
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[var(--text-primary)]">{fText.label}</span>
                            {alreadyOwned ? (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                {t('Já possui', 'Already owned', 'Déjà acquis')}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{fText.summary}</p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {selectedFeatId === 'resilient'
                        ? t(
                            '+1 Atributo & Proficiência em Salvaguarda:',
                            '+1 Attribute & Saving Throw Proficiency:',
                            '+1 Attribut & Maîtrise de Sauvegarde :',
                          )
                        : t(
                            '+1 em Atributo (2024):',
                            '+1 Attribute (2024):',
                            '+1 Attribut (2024) :',
                          )}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {featOpts.map((a) => {
                        const alreadySave =
                          selectedFeatId === 'resilient' &&
                          dnd.savingThrowProficiencies.includes(a);
                        return (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setFeatAbility(a)}
                            title={
                              alreadySave
                                ? t(
                                    'Você já possui proficiência nesta salvaguarda',
                                    'You already have proficiency in this saving throw',
                                    'Vous maîtrisez déjà ce jet de sauvegarde',
                                  )
                                : selectedFeatId === 'resilient'
                                  ? t(
                                      'Nova proficiência em Salvaguarda!',
                                      'New Saving Throw proficiency!',
                                      'Nouvelle maîtrise de sauvegarde !',
                                    )
                                  : undefined
                            }
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              validFeatAbility === a
                                ? 'bg-[var(--accent)] text-black'
                                : alreadySave
                                  ? 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {ATTRIBUTE_META[a].short[language]}
                            {selectedFeatId === 'resilient' && !alreadySave ? ' ★' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* Level 19 Epic Boon (cap 30!) */}
          {needsBoon ? (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#fbbf24]">
                {t(
                  `Dádiva Épica (Nível 19 · +1 Atributo até ${EPIC_BOON_ATTRIBUTE_CAP})`,
                  `Epic Boon (Level 19 · +1 Attribute up to ${EPIC_BOON_ATTRIBUTE_CAP})`,
                  `Don épique (Niveau 19 · +1 Attribut jusqu'à ${EPIC_BOON_ATTRIBUTE_CAP})`,
                )}
              </h3>
              <div className="space-y-2">
                {EPIC_BOONS.map((b) => {
                  const bText = getFeatText(b.id, language);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setEpicBoonId(b.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        epicBoonId === b.id
                          ? 'border-[#fbbf24] bg-[#fbbf24]/15'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#fef08a]">{bText.label}</div>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{bText.summary}</p>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                <span>
                  {t(
                    'Atributo +1 (teto 30):',
                    'Attribute +1 (cap 30):',
                    'Attribut +1 (plafond 30) :',
                  )}
                </span>
                <div className="flex gap-1">
                  {ATTRIBUTE_KEYS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setEpicBoonAbility(a)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        epicBoonAbility === a
                          ? 'bg-[#fbbf24] text-black'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {ATTRIBUTE_META[a].short[language]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
          >
            {t('Depois', 'Later', 'Plus tard')}
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-black shadow transition hover:brightness-110 disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('Confirmar Evolução', 'Confirm Level Up', 'Confirmer la progression')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
