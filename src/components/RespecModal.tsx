import { Check, RotateCcw, Shield, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DND_BACKGROUNDS,
  DND_CLASSES,
  DND_FEATS,
  DND_SKILLS,
} from '../data/dnd52Catalog';
import {
  computeArmorClass,
  computeMaxHpForRuleset,
  getThemedClassLabel,
  getThemedSkillLabel,
} from '../engine/dnd52Rules';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  computePointBuySpent,
  EPIC_BOON_ATTRIBUTE_CAP,
  formatModifier,
  getAttributeModifier,
  NATURAL_ATTRIBUTE_CAP,
  POINT_BUY_BUDGET,
  POINT_BUY_MAX,
  POINT_BUY_MIN,
} from '../engine/rpgSystem';
import type {
  AttributeId,
  Campaign,
  CharacterAttributes,
  DndSkillId,
  LanguageId,
  PlayerState,
} from '../types/game';

export interface RespecPayload {
  attributes: CharacterAttributes;
  subclassId?: string;
  featIds: string[];
  skillProficiencies: DndSkillId[];
  savingThrowProficiencies: AttributeId[];
}

interface AsiSlotChoice {
  level: number;
  mode: 'asi' | 'feat';
  asiPoints: Partial<Record<AttributeId, number>>;
  featId: string;
  featAbility: AttributeId;
}

interface RespecModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  onClose: () => void;
  onConfirm: (payload: RespecPayload) => void;
}

const GENERAL_FEATS = Object.values(DND_FEATS).filter((f) => f.category === 'general');
const EPIC_BOONS = Object.values(DND_FEATS).filter((f) => f.category === 'epic_boon');

function buildClassAlignedBaseScores(classId: keyof typeof DND_CLASSES): CharacterAttributes {
  const cls = DND_CLASSES[classId] ?? DND_CLASSES.fighter;
  const standard = [15, 14, 13, 12, 10, 8];
  const ordered: AttributeId[] = [
    ...cls.primaryAbilities,
    ...ATTRIBUTE_KEYS.filter((k) => !cls.primaryAbilities.includes(k)),
  ];
  const result = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  ordered.forEach((attr, idx) => {
    result[attr] = standard[idx] ?? 10;
  });
  return result;
}

export function RespecModal({
  open,
  campaign,
  language,
  onClose,
  onConfirm,
}: RespecModalProps) {
  const dnd = campaign.player.dnd;
  const cls = dnd ? DND_CLASSES[dnd.classId] : undefined;
  const bg = dnd ? DND_BACKGROUNDS[dnd.backgroundId] : undefined;
  const theme = campaign.world.primaryTheme;

  const [baseAttrs, setBaseAttrs] = useState<CharacterAttributes>(() =>
    buildClassAlignedBaseScores(dnd?.classId ?? 'fighter'),
  );
  const [bgPlusTwo, setBgPlusTwo] = useState<AttributeId>(
    bg?.abilityOptions[0] ?? 'str',
  );
  const [bgPlusOne, setBgPlusOne] = useState<AttributeId>(
    bg?.abilityOptions[1] ?? 'con',
  );
  const [subclassId, setSubclassId] = useState<string>(
    dnd?.subclassId ?? cls?.subclasses[0]?.id ?? '',
  );
  const [asiSlots, setAsiSlots] = useState<AsiSlotChoice[]>([]);
  const [epicBoonId, setEpicBoonId] = useState<string>(
    EPIC_BOONS[0]?.id ?? 'boon_combat_prowess',
  );
  const [epicBoonAbility, setEpicBoonAbility] = useState<AttributeId>('str');
  const [chosenClassSkills, setChosenClassSkills] = useState<DndSkillId[]>([]);

  useEffect(() => {
    if (!open || !dnd || !cls || !bg) return;

    setBaseAttrs(buildClassAlignedBaseScores(cls.id));
    setBgPlusTwo(cls.primaryAbilities[0] ?? bg.abilityOptions[0]);
    const fallbackPlusOne =
      bg.abilityOptions.find((a) => a !== (cls.primaryAbilities[0] ?? bg.abilityOptions[0])) ??
      bg.abilityOptions[1];
    setBgPlusOne(fallbackPlusOne);
    setSubclassId(dnd.subclassId ?? cls.subclasses[0]?.id ?? '');

    const unlockedMilestones = cls.asiLevels.filter(
      (lv) => lv <= campaign.player.level && lv < 19,
    );
    const pendingCount = dnd.pendingAsiOrFeat ?? 0;
    const earnedMilestones = unlockedMilestones.slice(
      0,
      Math.max(0, unlockedMilestones.length - pendingCount),
    );
    const existingGeneral = dnd.featIds.filter(
      (id) => DND_FEATS[id]?.category === 'general',
    );
    setAsiSlots(
      earnedMilestones.map((lv, idx) => {
        const preFeat = existingGeneral[idx];
        return {
          level: lv,
          mode: preFeat ? 'feat' : 'asi',
          asiPoints: preFeat ? {} : { [cls.primaryAbilities[0] ?? 'str']: 2 },
          featId: preFeat ?? GENERAL_FEATS[idx % GENERAL_FEATS.length].id,
          featAbility: cls.primaryAbilities[0] ?? 'str',
        };
      }),
    );

    const curBoon = dnd.featIds.find((id) => DND_FEATS[id]?.category === 'epic_boon');
    setEpicBoonId(curBoon ?? EPIC_BOONS[0]?.id ?? 'boon_combat_prowess');
    setEpicBoonAbility(cls.primaryAbilities[0] ?? 'str');

    const initSkills = cls.allowedSkills
      .filter((s) => dnd.skillProficiencies.includes(s) && !bg.skills.includes(s))
      .slice(0, cls.skillChoicesCount);
    setChosenClassSkills(
      initSkills.length === cls.skillChoicesCount
        ? initSkills
        : [...cls.defaultSkills].slice(0, cls.skillChoicesCount),
    );
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !dnd || !cls || !bg) return null;

  const pointsSpent = computePointBuySpent(baseAttrs);
  const pointsRemaining = POINT_BUY_BUDGET - pointsSpent;
  const storyBoons = dnd.storyAttributeBoons ?? {};
  const needsSubclass = campaign.player.level >= 3;
  const hasEpicBoon = campaign.player.level >= 19 && !dnd.pendingEpicBoon;

  // Compute live Final Attributes across Point Buy -> +2/+1 Background -> ASIs/Feats -> Epic Boon -> Preserved Story Boons
  const computedAttrs: CharacterAttributes = ATTRIBUTE_KEYS.reduce((acc, k) => {
    let val =
      (baseAttrs[k] ?? 10) +
      (bgPlusTwo === k ? 2 : 0) +
      (bgPlusOne === k ? 1 : 0);

    for (const slot of asiSlots) {
      if (slot.mode === 'asi') {
        val = Math.min(NATURAL_ATTRIBUTE_CAP, val + (slot.asiPoints[k] ?? 0));
      } else {
        const featMeta = DND_FEATS[slot.featId];
        const opts = featMeta?.abilityBonusOptions ?? ATTRIBUTE_KEYS;
        const resolvedAttr = opts.includes(slot.featAbility) ? slot.featAbility : opts[0];
        if (resolvedAttr === k) {
          val = Math.min(NATURAL_ATTRIBUTE_CAP, val + 1);
        }
      }
    }

    if (hasEpicBoon && epicBoonAbility === k) {
      val = Math.min(EPIC_BOON_ATTRIBUTE_CAP, val + 1);
    }

    const boonAdd = storyBoons[k] ?? 0;
    if (boonAdd > 0) {
      val = Math.min(24, val + boonAdd);
    }

    acc[k] = val;
    return acc;
  }, {} as CharacterAttributes);

  // Validate feats & skills
  const preservedOriginAndStyleFeats = dnd.featIds.filter((id) => {
    const cat = DND_FEATS[id]?.category;
    return cat === 'origin' || cat === 'fighting_style';
  });
  const selectedGeneralFeats = asiSlots
    .filter((s) => s.mode === 'feat')
    .map((s) => s.featId);
  const hasDuplicateFeats =
    new Set(selectedGeneralFeats).size !== selectedGeneralFeats.length;

  const nextFeatIds = Array.from(
    new Set([
      ...preservedOriginAndStyleFeats,
      ...selectedGeneralFeats,
      ...(hasEpicBoon && epicBoonId ? [epicBoonId] : []),
    ]),
  );

  const nextSavingThrows = Array.from(
    new Set<AttributeId>([
      ...cls.savingThrows,
      ...asiSlots
        .filter((s) => s.mode === 'feat' && s.featId === 'resilient')
        .map((s) => s.featAbility),
    ]),
  );

  const nextSkills = Array.from(
    new Set<DndSkillId>([
      ...bg.skills,
      ...chosenClassSkills,
      ...(dnd.speciesId === 'elf' ? (['perception'] as DndSkillId[]) : []),
    ]),
  );

  const previewStub = {
    ...campaign.player,
    attributes: computedAttrs,
    dnd: {
      ...dnd,
      subclassId: needsSubclass ? subclassId : dnd.subclassId,
      featIds: nextFeatIds,
      skillProficiencies: nextSkills,
      savingThrowProficiencies: nextSavingThrows,
    },
  } as PlayerState;

  const previewHp = computeMaxHpForRuleset(
    campaign.ruleset,
    previewStub,
    campaign.difficulty,
  );
  const previewAc = computeArmorClass(previewStub).ac;

  const asiValid = asiSlots.every((slot) => {
    if (slot.mode === 'feat') return Boolean(slot.featId);
    const total = Object.values(slot.asiPoints).reduce((s, n) => s + (n ?? 0), 0);
    return total === 2;
  });

  const canConfirm =
    pointsRemaining >= 0 &&
    bgPlusTwo !== bgPlusOne &&
    asiValid &&
    !hasDuplicateFeats &&
    chosenClassSkills.length === cls.skillChoicesCount;

  const adjustBase = (attr: AttributeId, delta: 1 | -1) => {
    const cur = baseAttrs[attr] ?? 10;
    const nextVal = cur + delta;
    if (nextVal < POINT_BUY_MIN || nextVal > POINT_BUY_MAX) return;
    const candidate = { ...baseAttrs, [attr]: nextVal };
    if (computePointBuySpent(candidate) > POINT_BUY_BUDGET) return;
    setBaseAttrs(candidate);
  };

  const adjustSlotAsi = (idx: number, attr: AttributeId, delta: 1 | -1) => {
    setAsiSlots((prev) =>
      prev.map((slot, i) => {
        if (i !== idx) return slot;
        const cur = slot.asiPoints[attr] ?? 0;
        const next = cur + delta;
        const sum = Object.values(slot.asiPoints).reduce((s, n) => s + (n ?? 0), 0);
        if (next < 0 || next > 2 || sum + delta > 2) return slot;
        return { ...slot, asiPoints: { ...slot.asiPoints, [attr]: next } };
      }),
    );
  };

  const toggleClassSkill = (sk: DndSkillId) => {
    if (bg.skills.includes(sk)) return;
    setChosenClassSkills((prev) => {
      if (prev.includes(sk)) return prev.filter((x) => x !== sk);
      if (prev.length >= cls.skillChoicesCount) {
        return [...prev.slice(1), sk];
      }
      return [...prev, sk];
    });
  };

  const handleConfirm = () => {
    if (!canConfirm) return;
    onConfirm({
      attributes: computedAttrs,
      subclassId: needsSubclass ? subclassId : dnd.subclassId,
      featIds: nextFeatIds,
      skillProficiencies: nextSkills,
      savingThrowProficiencies: nextSavingThrows,
    });
    onClose();
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Respec de Personagem (BG3)"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--accent)]/50 bg-[var(--bg-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <RotateCcw className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Respec · Redistribuir Build ({campaign.player.name})
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {getThemedClassLabel(cls.id, theme)} Nv.{campaign.player.level} · {bg.label} · 27 pts Point Buy + Marcos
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

        {/* Live Preview Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {ATTRIBUTE_KEYS.map((k) => (
              <span
                key={k}
                className="font-mono-tech rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px]"
              >
                <span className="text-[var(--text-muted)]">{ATTRIBUTE_META[k].short[language]} </span>
                <strong className="text-[var(--text-primary)]">{computedAttrs[k]}</strong>
                <span className="text-[var(--accent)]">
                  {' '}({formatModifier(getAttributeModifier(computedAttrs[k]))})
                </span>
              </span>
            ))}
          </div>
          <div className="font-mono-tech flex items-center gap-2">
            <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
              ❤ {previewHp} PV
            </span>
            <span className="rounded-lg bg-sky-500/15 px-2 py-0.5 font-bold text-sky-300">
              <Shield className="mr-1 inline h-3 w-3" />CA {previewAc}
            </span>
          </div>
        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5">
          {/* 1. Point Buy + Background */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                1. Atributos Base (Point Buy) &amp; Antecedente (+2/+1)
              </h3>
              <span
                className={`font-mono-tech rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                  pointsRemaining === 0
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                }`}
              >
                Restam {pointsRemaining}/{POINT_BUY_BUDGET} pts
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {ATTRIBUTE_KEYS.map((k) => {
                const score = baseAttrs[k];
                const bgAdd = (bgPlusTwo === k ? 2 : 0) + (bgPlusOne === k ? 1 : 0);
                const boonAdd = storyBoons[k] ?? 0;
                return (
                  <div
                    key={k}
                    className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2"
                  >
                    <span className="text-[10px] font-bold text-[var(--text-muted)]">
                      {ATTRIBUTE_META[k].short[language]}
                    </span>
                    <span className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                      {score}
                      {bgAdd > 0 ? (
                        <span className="text-[10px] text-amber-300"> +{bgAdd}</span>
                      ) : null}
                      {boonAdd > 0 ? (
                        <span className="text-[10px] text-fuchsia-300" title="Bônus Permanente de História preservado">
                          {' '}★+{boonAdd}
                        </span>
                      ) : null}
                    </span>
                    <div className="mt-1.5 flex gap-1">
                      <button
                        type="button"
                        disabled={score <= POINT_BUY_MIN}
                        onClick={() => adjustBase(k, -1)}
                        className="h-6 w-6 rounded border border-[var(--border-strong)] text-xs font-bold disabled:opacity-30"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        disabled={
                          score >= POINT_BUY_MAX ||
                          computePointBuySpent({ ...baseAttrs, [k]: score + 1 }) > POINT_BUY_BUDGET
                        }
                        onClick={() => adjustBase(k, 1)}
                        className="h-6 w-6 rounded bg-[var(--accent)] text-xs font-bold text-black disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-secondary)]">Antecedente +2:</span>
                {bg.abilityOptions.map((a) => (
                  <button
                    key={`p2_${a}`}
                    type="button"
                    onClick={() => {
                      if (bgPlusOne === a) setBgPlusOne(bgPlusTwo);
                      setBgPlusTwo(a);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      bgPlusTwo === a
                        ? 'bg-[var(--accent)] text-black'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {ATTRIBUTE_META[a].short[language]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-secondary)]">+1:</span>
                {bg.abilityOptions.map((a) => (
                  <button
                    key={`p1_${a}`}
                    type="button"
                    disabled={bgPlusTwo === a}
                    onClick={() => setBgPlusOne(a)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold disabled:opacity-30 ${
                      bgPlusOne === a
                        ? 'bg-sky-400 text-black'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {ATTRIBUTE_META[a].short[language]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Subclass (Nv. 3+) */}
          {needsSubclass ? (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                2. Subclasse
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {cls.subclasses.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSubclassId(sc.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      subclassId === sc.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[var(--text-primary)]">{sc.label}</div>
                    <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{sc.summary}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* 3. Unlocked ASI / General Feats */}
          {asiSlots.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  3. Marcos de ASI / Talentos Gerais ({asiSlots.length})
                </h3>
                {hasDuplicateFeats ? (
                  <span className="text-[11px] font-semibold text-rose-400">
                    Escolha talentos diferentes em cada marco!
                  </span>
                ) : null}
              </div>

              {asiSlots.map((slot, idx) => {
                const featMeta = DND_FEATS[slot.featId];
                const featOpts = featMeta?.abilityBonusOptions ?? ATTRIBUTE_KEYS;
                const slotSum = Object.values(slot.asiPoints).reduce((s, n) => s + (n ?? 0), 0);
                return (
                  <div
                    key={slot.level}
                    className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        Marco Nível {slot.level}
                      </span>
                      <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() =>
                            setAsiSlots((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, mode: 'asi' } : s)),
                            )
                          }
                          className={`rounded px-2 py-0.5 ${
                            slot.mode === 'asi' ? 'bg-[var(--accent)] text-black' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          +2 Atributos
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAsiSlots((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, mode: 'feat' } : s)),
                            )
                          }
                          className={`rounded px-2 py-0.5 ${
                            slot.mode === 'feat' ? 'bg-[var(--accent)] text-black' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          Talento (+1)
                        </button>
                      </div>
                    </div>

                    {slot.mode === 'asi' ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] text-[var(--text-muted)]">
                          Restam {2 - slotSum}:
                        </span>
                        {ATTRIBUTE_KEYS.map((attr) => {
                          const add = slot.asiPoints[attr] ?? 0;
                          return (
                            <div
                              key={`${slot.level}_${attr}`}
                              className="flex items-center gap-1 rounded-lg bg-[var(--bg-canvas)] px-2 py-1 text-[11px]"
                            >
                              <span>{ATTRIBUTE_META[attr].short[language]}</span>
                              <button
                                type="button"
                                disabled={add <= 0}
                                onClick={() => adjustSlotAsi(idx, attr, -1)}
                                className="px-1 font-bold disabled:opacity-30"
                              >
                                −
                              </button>
                              <strong className="text-[var(--accent)]">+{add}</strong>
                              <button
                                type="button"
                                disabled={slotSum >= 2 || add >= 2}
                                onClick={() => adjustSlotAsi(idx, attr, 1)}
                                className="px-1 font-bold disabled:opacity-30"
                              >
                                +
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={slot.featId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            const nextOpts =
                              DND_FEATS[nextId]?.abilityBonusOptions ?? ATTRIBUTE_KEYS;
                            setAsiSlots((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      featId: nextId,
                                      featAbility: nextOpts.includes(s.featAbility)
                                        ? s.featAbility
                                        : nextOpts[0],
                                    }
                                  : s,
                              ),
                            );
                          }}
                          className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                        >
                          {GENERAL_FEATS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label} — {f.summary}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-[var(--text-muted)]">+1:</span>
                          {featOpts.map((a) => (
                            <button
                              key={`${slot.level}_fa_${a}`}
                              type="button"
                              onClick={() =>
                                setAsiSlots((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, featAbility: a } : s,
                                  ),
                                )
                              }
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                (featOpts.includes(slot.featAbility)
                                  ? slot.featAbility
                                  : featOpts[0]) === a
                                  ? 'bg-[var(--accent)] text-black'
                                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {ATTRIBUTE_META[a].short[language]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* 4. Epic Boon (Lv. 19+) */}
          {hasEpicBoon ? (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#fbbf24]">
                4. Dádiva Épica (Nível 19+ · +1 Atributo até {EPIC_BOON_ATTRIBUTE_CAP})
              </h3>
              <div className="space-y-1.5">
                {EPIC_BOONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setEpicBoonId(b.id)}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      epicBoonId === b.id
                        ? 'border-[#fbbf24] bg-[#fbbf24]/15'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#fef08a]">{b.label}</div>
                    <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{b.summary}</p>
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                <span>Atributo +1 (teto {EPIC_BOON_ATTRIBUTE_CAP}):</span>
                <div className="flex flex-wrap gap-1">
                  {ATTRIBUTE_KEYS.map((a) => (
                    <button
                      key={`boon_${a}`}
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

          {/* Class Skills */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {3 + (asiSlots.length > 0 ? 1 : 0) + (hasEpicBoon ? 1 : 0)}. Perícias de Classe ({chosenClassSkills.length}/{cls.skillChoicesCount})
              </h3>
              <span className="text-[10px] text-[var(--text-muted)]">
                Antecedente ({bg.skills.map((s) => DND_SKILLS[s].shortLabel).join(', ')}) incluso
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cls.allowedSkills.map((sk) => {
                const isBg = bg.skills.includes(sk);
                const selected = isBg || chosenClassSkills.includes(sk);
                return (
                  <button
                    key={sk}
                    type="button"
                    disabled={isBg}
                    onClick={() => toggleClassSkill(sk)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {getThemedSkillLabel(sk, theme)}
                    {isBg ? ' (Ant.)' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-black shadow transition hover:brightness-110 disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>Confirmar Respec</span>
          </button>
        </div>
      </div>
    </div>
  );
}
