import { Check, RotateCcw, Shield, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DND_BACKGROUNDS,
  DND_CLASSES,
  DND_FEATS,
} from '../data/dnd52Catalog';
import {
  computeArmorClass,
  computeMaxHpForRuleset,
  computeNpcCombatProfile,
  ensureCompanionDndSheet,
  getThemedClassLabel,
  getThemedSkillLabel,
} from '../engine/dnd52Rules';
import {
  getBackgroundText,
  getFeatText,
  getSkillText,
  getSubclassText,
} from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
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
  Dnd5ePlayerSheet,
  DndBackgroundId,
  DndClassId,
  DndSkillId,
  LanguageId,
  NpcRecord,
  PlayerState,
} from '../types/game';

export interface RespecPayload {
  attributes: CharacterAttributes;
  classId?: DndClassId;
  backgroundId?: DndBackgroundId;
  subclassId?: string;
  featIds: string[];
  skillProficiencies: DndSkillId[];
  savingThrowProficiencies: AttributeId[];
  assistAttribute?: AttributeId;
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
  targetNpc?: NpcRecord | null;
  onClose: () => void;
  onConfirm: (payload: RespecPayload) => void;
  onConfirmNpc?: (npcId: string, payload: RespecPayload) => void;
}

const GENERAL_FEATS = Object.values(DND_FEATS).filter((f) => f.category === 'general');
const EPIC_BOONS = Object.values(DND_FEATS).filter((f) => f.category === 'epic_boon');
const ALL_CLASS_LIST = Object.values(DND_CLASSES);
const ALL_BG_LIST = Object.values(DND_BACKGROUNDS);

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
  targetNpc,
  onClose,
  onConfirm,
  onConfirmNpc,
}: RespecModalProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const isNpc = Boolean(targetNpc);
  const sourceDnd: Dnd5ePlayerSheet | undefined = targetNpc
    ? ensureCompanionDndSheet(targetNpc)
    : campaign.player.dnd;
  const targetName = targetNpc ? targetNpc.name : campaign.player.name;
  const targetLevel = Math.max(
    1,
    Math.min(20, Math.round(targetNpc ? (targetNpc.level ?? 1) : campaign.player.level)),
  );
  const theme = campaign.world.primaryTheme;

  const [classId, setClassId] = useState<DndClassId>(
    sourceDnd?.classId ?? 'fighter',
  );
  const [backgroundId, setBackgroundId] = useState<DndBackgroundId>(
    sourceDnd?.backgroundId ?? 'soldier',
  );
  const cls = DND_CLASSES[classId] ?? DND_CLASSES.fighter;
  const bg = DND_BACKGROUNDS[backgroundId] ?? DND_BACKGROUNDS.soldier;

  const [baseAttrs, setBaseAttrs] = useState<CharacterAttributes>(() =>
    buildClassAlignedBaseScores(sourceDnd?.classId ?? 'fighter'),
  );
  const [bgPlusTwo, setBgPlusTwo] = useState<AttributeId>(
    bg.abilityOptions[0] ?? 'str',
  );
  const [bgPlusOne, setBgPlusOne] = useState<AttributeId>(
    bg.abilityOptions[1] ?? 'con',
  );
  const [subclassId, setSubclassId] = useState<string>(
    sourceDnd?.subclassId ?? cls.subclasses[0]?.id ?? '',
  );
  const [asiSlots, setAsiSlots] = useState<AsiSlotChoice[]>([]);
  const [epicBoonId, setEpicBoonId] = useState<string>(
    EPIC_BOONS[0]?.id ?? 'boon_combat_prowess',
  );
  const [epicBoonAbility, setEpicBoonAbility] = useState<AttributeId>('str');
  const [chosenClassSkills, setChosenClassSkills] = useState<DndSkillId[]>([]);

  useEffect(() => {
    if (!open || !sourceDnd) return;

    const initCls = DND_CLASSES[sourceDnd.classId] ?? DND_CLASSES.fighter;
    const initBg = DND_BACKGROUNDS[sourceDnd.backgroundId] ?? DND_BACKGROUNDS.soldier;
    setClassId(initCls.id);
    setBackgroundId(initBg.id);

    const initPlusTwo = initCls.primaryAbilities[0] ?? initBg.abilityOptions[0] ?? 'str';
    const initPlusOne =
      initCls.primaryAbilities[1] ??
      initBg.abilityOptions.find((a) => a !== initPlusTwo) ??
      ATTRIBUTE_KEYS.find((a) => a !== initPlusTwo) ??
      'con';
    setBaseAttrs(buildClassAlignedBaseScores(initCls.id));
    setBgPlusTwo(initPlusTwo);
    setBgPlusOne(initPlusOne === initPlusTwo ? 'con' : initPlusOne);
    setSubclassId(sourceDnd.subclassId ?? initCls.subclasses[0]?.id ?? '');

    const unlockedMilestones = initCls.asiLevels.filter(
      (lv) => lv <= targetLevel && lv < 19,
    );
    const pendingCount = isNpc ? 0 : sourceDnd.pendingAsiOrFeat ?? 0;
    const earnedMilestones = unlockedMilestones.slice(
      0,
      Math.max(0, unlockedMilestones.length - pendingCount),
    );
    const existingGeneral = sourceDnd.featIds.filter(
      (id) => DND_FEATS[id]?.category === 'general',
    );
    setAsiSlots(
      earnedMilestones.map((lv, idx) => {
        const preFeat = existingGeneral[idx];
        return {
          level: lv,
          mode: preFeat ? 'feat' : 'asi',
          asiPoints: preFeat ? {} : { [initCls.primaryAbilities[0] ?? 'str']: 2 },
          featId: preFeat ?? GENERAL_FEATS[idx % GENERAL_FEATS.length].id,
          featAbility: initCls.primaryAbilities[0] ?? 'str',
        };
      }),
    );

    const curBoon = sourceDnd.featIds.find(
      (id) => DND_FEATS[id]?.category === 'epic_boon',
    );
    setEpicBoonId(curBoon ?? EPIC_BOONS[0]?.id ?? 'boon_combat_prowess');
    setEpicBoonAbility(initCls.primaryAbilities[0] ?? 'str');

    const initSkills = initCls.allowedSkills
      .filter((s) => sourceDnd.skillProficiencies.includes(s) && !initBg.skills.includes(s))
      .slice(0, initCls.skillChoicesCount);
    setChosenClassSkills(
      initSkills.length === initCls.skillChoicesCount
        ? initSkills
        : [...initCls.defaultSkills].slice(0, initCls.skillChoicesCount),
    );
  }, [open, targetNpc?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !sourceDnd) return null;

  const dnd = sourceDnd;
  const pointsSpent = computePointBuySpent(baseAttrs);
  const pointsRemaining = POINT_BUY_BUDGET - pointsSpent;
  const storyBoons = dnd.storyAttributeBoons ?? {};
  const needsSubclass = targetLevel >= 3;
  const hasEpicBoon = targetLevel >= 19 && (isNpc || !dnd.pendingEpicBoon);

  const handleSelectNpcClass = (nextClassId: DndClassId) => {
    const nextCls = DND_CLASSES[nextClassId] ?? DND_CLASSES.fighter;
    setClassId(nextCls.id);
    setSubclassId(nextCls.subclasses[0]?.id ?? '');
    const unlocked = nextCls.asiLevels.filter((lv) => lv <= targetLevel && lv < 19);
    const primary = nextCls.primaryAbilities[0] ?? 'str';
    setAsiSlots((prev) =>
      unlocked.map((lv, idx) => {
        const prevSlot = prev[idx];
        return {
          level: lv,
          mode: prevSlot?.mode ?? 'asi',
          asiPoints: prevSlot?.mode === 'feat' ? {} : { [primary]: 2 },
          featId: prevSlot?.featId ?? GENERAL_FEATS[idx % GENERAL_FEATS.length].id,
          featAbility: primary,
        };
      }),
    );
    const filtered = nextCls.defaultSkills.filter((s) => !bg.skills.includes(s));
    const fallback = nextCls.allowedSkills.filter(
      (s) => !bg.skills.includes(s) && !filtered.includes(s),
    );
    setChosenClassSkills([...filtered, ...fallback].slice(0, nextCls.skillChoicesCount));
  };

  const handleSelectNpcBackground = (nextBgId: DndBackgroundId) => {
    const nextBg = DND_BACKGROUNDS[nextBgId] ?? DND_BACKGROUNDS.soldier;
    setBackgroundId(nextBg.id);
    const filtered = chosenClassSkills.filter((s) => !nextBg.skills.includes(s));
    const fallback = cls.allowedSkills.filter(
      (s) => !nextBg.skills.includes(s) && !filtered.includes(s),
    );
    setChosenClassSkills([...filtered, ...fallback].slice(0, cls.skillChoicesCount));
  };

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
  const preservedOriginAndStyleFeats = isNpc
    ? Array.from(
        new Set([
          bg.originFeatId,
          ...(classId === 'fighter'
            ? ['style_dueling']
            : classId === 'paladin' && targetLevel >= 2
              ? ['style_defense']
              : classId === 'ranger' && targetLevel >= 2
                ? ['style_archery']
                : []),
        ]),
      )
    : dnd.featIds.filter((id) => {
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

  const nextDndPreview: Dnd5ePlayerSheet = {
    ...dnd,
    classId,
    backgroundId,
    hitDie: cls.hitDie,
    subclassId: needsSubclass ? subclassId : dnd.subclassId,
    featIds: nextFeatIds,
    skillProficiencies: nextSkills,
    savingThrowProficiencies: nextSavingThrows,
  };

  const previewNpcProf = targetNpc
    ? computeNpcCombatProfile(
        {
          ...targetNpc,
          level: targetLevel,
          attributes: computedAttrs,
          assistAttribute: cls.primaryAbilities[0],
          dnd: nextDndPreview,
        },
        campaign.ruleset,
        campaign.difficulty,
      )
    : null;

  const previewStub = {
    ...campaign.player,
    attributes: computedAttrs,
    dnd: nextDndPreview,
  } as PlayerState;

  const previewHp = previewNpcProf
    ? previewNpcProf.maxHp
    : computeMaxHpForRuleset(campaign.ruleset, previewStub, campaign.difficulty);
  const previewAc = previewNpcProf
    ? previewNpcProf.ac
    : computeArmorClass(previewStub).ac;

  const asiValid = asiSlots.every((slot) => {
    if (slot.mode === 'feat') return Boolean(slot.featId);
    const total = Object.values(slot.asiPoints).reduce((s, n) => s + (n ?? 0), 0);
    return total === 2;
  });

  const bgLabel = getBackgroundText(bg.id, language).label;
  const pendingReasons: string[] = [];
  if (pointsRemaining > 0) {
    pendingReasons.push(
      t(
        `Restam ${pointsRemaining} pt(s) no Point Buy (distribua todos os ${POINT_BUY_BUDGET})`,
        `${pointsRemaining} pt(s) remaining in Point Buy (spend all ${POINT_BUY_BUDGET})`,
        `${pointsRemaining} pt(s) restant(s) en Point Buy (répartissez les ${POINT_BUY_BUDGET})`,
      ),
    );
  }
  if (bgPlusTwo === bgPlusOne) {
    pendingReasons.push(
      t(
        'Escolha atributos diferentes para +2 e +1 do Antecedente',
        'Choose different attributes for +2 and +1 from Background',
        'Choisissez des attributs différents pour +2 et +1 d’Historique',
      ),
    );
  }
  for (const slot of asiSlots) {
    if (slot.mode === 'asi') {
      const total = Object.values(slot.asiPoints).reduce((s, n) => s + (n ?? 0), 0);
      if (total < 2) {
        pendingReasons.push(
          t(
            `Faltam ${2 - total} pt(s) no Marco Nível ${slot.level}`,
            `${2 - total} pt(s) missing in Level ${slot.level} Milestone`,
            `${2 - total} pt(s) manquant(s) au Palier Niveau ${slot.level}`,
          ),
        );
      }
    }
  }
  if (hasDuplicateFeats) {
    pendingReasons.push(
      t(
        'Escolha talentos diferentes em cada marco',
        'Choose different feats for each milestone',
        'Choisissez des dons différents à chaque palier',
      ),
    );
  }
  if (chosenClassSkills.length !== cls.skillChoicesCount) {
    pendingReasons.push(
      t(
        `Escolha mais ${cls.skillChoicesCount - chosenClassSkills.length} perícia(s) de classe`,
        `Choose ${cls.skillChoicesCount - chosenClassSkills.length} more class skill(s)`,
        `Choisissez encore ${cls.skillChoicesCount - chosenClassSkills.length} compétence(s) de classe`,
      ),
    );
  }

  const canConfirm =
    pointsRemaining === 0 &&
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
    const payload: RespecPayload = {
      attributes: computedAttrs,
      classId,
      backgroundId,
      subclassId: needsSubclass ? subclassId : dnd.subclassId,
      featIds: nextFeatIds,
      skillProficiencies: nextSkills,
      savingThrowProficiencies: nextSavingThrows,
      assistAttribute: cls.primaryAbilities[0],
    };
    if (targetNpc && onConfirmNpc) {
      onConfirmNpc(targetNpc.id, payload);
    } else {
      onConfirm(payload);
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t(
        'Respec de Personagem (BG3)',
        'Character Respec (BG3)',
        'Respec du personnage (BG3)',
      )}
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
                {t(
                  `Respec · Redistribuir Build (${targetName})`,
                  `Respec · Rebuild Character (${targetName})`,
                  `Respec · Réattribuer le build (${targetName})`,
                )}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {getThemedClassLabel(cls.id, theme, false, false, language)}{' '}
                {t(`Nv.${targetLevel}`, `Lv.${targetLevel}`, `Nv.${targetLevel}`)} · {bgLabel} ·{' '}
                {t(
                  '27 pts Point Buy + Marcos',
                  '27 pts Point Buy + Milestones',
                  '27 pts Point Buy + Paliers',
                )}
              </p>
              <p className="mt-0.5 text-[10px] text-amber-200/80">
                {t(
                  `Redistribui a build completa do Nv.1 ao Nv.${targetLevel} com paridade total (Classe, Subclasse, Marcos ASI/Talentos e Perícias).`,
                  `Rebuilds the complete Lv.1 to Lv.${targetLevel} progression with full parity (Class, Subclass, ASI/Feat Milestones, and Skills).`,
                  `Réattribue le build complet du Nv.1 au Nv.${targetLevel} avec parité totale (Classe, Sous-classe, Paliers ASI/Dons et Compétences).`,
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
              ❤ {previewHp} {t('PV', 'HP', 'PV')}
            </span>
            <span className="rounded-lg bg-sky-500/15 px-2 py-0.5 font-bold text-sky-300">
              <Shield className="mr-1 inline h-3 w-3" />
              {t('CA', 'AC', 'CA')} {previewAc}
            </span>
            {previewNpcProf ? (
              <span className="rounded-lg bg-amber-500/15 px-2 py-0.5 font-bold text-amber-300">
                ⚔ +{previewNpcProf.attackBonus} ({previewNpcProf.damageDice})
              </span>
            ) : null}
          </div>
        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5">
          {/* 0. Classe & Antecedente (Companheiros) */}
          {isNpc ? (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {t(
                  `0. Classe & Antecedente (${targetName})`,
                  `0. Class & Background (${targetName})`,
                  `0. Classe & Historique (${targetName})`,
                )}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block text-[11px]">
                  <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                    {t('Classe', 'Class', 'Classe')}
                  </span>
                  <select
                    value={classId}
                    onChange={(e) => handleSelectNpcClass(e.target.value as DndClassId)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  >
                    {ALL_CLASS_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        {getThemedClassLabel(c.id, theme, false, false, language)} (d{c.hitDie})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11px]">
                  <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                    {t(
                      'Antecedente (Talento de Origem + Perícias)',
                      'Background (Origin Feat + Skills)',
                      'Historique (Don d’origine + Compétences)',
                    )}
                  </span>
                  <select
                    value={backgroundId}
                    onChange={(e) =>
                      handleSelectNpcBackground(e.target.value as DndBackgroundId)
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  >
                    {ALL_BG_LIST.map((b) => (
                      <option key={b.id} value={b.id}>
                        {getBackgroundText(b.id, language).label} ({getFeatText(b.originFeatId, language).label})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {/* 1. Point Buy + Background */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {t(
                  '1. Atributos Base (Point Buy) & Antecedente (+2/+1)',
                  '1. Base Attributes (Point Buy) & Background (+2/+1)',
                  '1. Attributs de base (Point Buy) & Historique (+2/+1)',
                )}
              </h3>
              <span
                className={`font-mono-tech rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                  pointsRemaining === 0
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                }`}
              >
                {t(
                  `Restam ${pointsRemaining}/${POINT_BUY_BUDGET} pts`,
                  `${pointsRemaining}/${POINT_BUY_BUDGET} pts left`,
                  `${pointsRemaining}/${POINT_BUY_BUDGET} pts restants`,
                )}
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
                        <span
                          className="text-[10px] text-fuchsia-300"
                          title={t(
                            'Bônus Permanente de História preservado',
                            'Preserved Permanent Story Bonus',
                            'Bonus permanent d’histoire conservé',
                          )}
                        >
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

            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                <span>
                  {t(
                    `Bônus livre estilo BG3 (+2 / +1 em atributos distintos · ★ = tradicional de ${bgLabel})`,
                    `BG3-style flexible bonus (+2 / +1 on distinct attributes · ★ = traditional for ${bgLabel})`,
                    `Bonus libre façon BG3 (+2 / +1 sur attributs distincts · ★ = traditionnel pour ${bgLabel})`,
                  )}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="min-w-[82px] text-[var(--text-secondary)]">
                  {t('Antecedente +2:', 'Background +2:', 'Historique +2 :')}
                </span>
                {ATTRIBUTE_KEYS.map((a) => {
                  const isOrig = bg.abilityOptions.includes(a);
                  return (
                    <button
                      key={`p2_${a}`}
                      type="button"
                      title={
                        isOrig
                          ? t(
                              `Recomendado pelo antecedente ${bgLabel}`,
                              `Recommended by background ${bgLabel}`,
                              `Recommandé par l’historique ${bgLabel}`,
                            )
                          : undefined
                      }
                      onClick={() => {
                        if (bgPlusOne === a) setBgPlusOne(bgPlusTwo);
                        setBgPlusTwo(a);
                      }}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                        bgPlusTwo === a
                          ? 'bg-[var(--accent)] text-black'
                          : isOrig
                            ? 'border border-amber-400/35 bg-[var(--bg-canvas)] text-amber-200'
                            : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {ATTRIBUTE_META[a].short[language]}
                      {isOrig ? ' ★' : ''}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="min-w-[82px] text-[var(--text-secondary)]">
                  {t('Antecedente +1:', 'Background +1:', 'Historique +1 :')}
                </span>
                {ATTRIBUTE_KEYS.map((a) => {
                  const isOrig = bg.abilityOptions.includes(a);
                  return (
                    <button
                      key={`p1_${a}`}
                      type="button"
                      disabled={bgPlusTwo === a}
                      title={
                        isOrig
                          ? t(
                              `Recomendado pelo antecedente ${bgLabel}`,
                              `Recommended by background ${bgLabel}`,
                              `Recommandé par l’historique ${bgLabel}`,
                            )
                          : undefined
                      }
                      onClick={() => setBgPlusOne(a)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition disabled:opacity-30 ${
                        bgPlusOne === a
                          ? 'bg-sky-400 text-black'
                          : isOrig
                            ? 'border border-amber-400/35 bg-[var(--bg-canvas)] text-amber-200'
                            : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {ATTRIBUTE_META[a].short[language]}
                      {isOrig ? ' ★' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Subclass (Nv. 3+) */}
          {needsSubclass ? (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {t('2. Subclasse', '2. Subclass', '2. Sous-classe')}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {cls.subclasses.map((sc) => {
                  const scText = getSubclassText(cls.id, sc.id, language);
                  return (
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
                      <div className="text-xs font-bold text-[var(--text-primary)]">{scText?.label ?? sc.label}</div>
                      <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{scText?.summary ?? sc.summary}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 3. Unlocked ASI / General Feats */}
          {asiSlots.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  {t(
                    `3. Marcos de ASI / Talentos Gerais (${asiSlots.length})`,
                    `3. ASI / General Feat Milestones (${asiSlots.length})`,
                    `3. Paliers ASI / Dons généraux (${asiSlots.length})`,
                  )}
                </h3>
                {hasDuplicateFeats ? (
                  <span className="text-[11px] font-semibold text-rose-400">
                    {t(
                      'Escolha talentos diferentes em cada marco!',
                      'Choose different feats for each milestone!',
                      'Choisissez des dons différents à chaque palier !',
                    )}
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
                        {t(
                          `Marco Nível ${slot.level}`,
                          `Level ${slot.level} Milestone`,
                          `Palier Niveau ${slot.level}`,
                        )}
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
                          {t('+2 Atributos', '+2 Attributes', '+2 Attributs')}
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
                          {t('Talento (+1)', 'Feat (+1)', 'Don (+1)')}
                        </button>
                      </div>
                    </div>

                    {slot.mode === 'asi' ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {t(`Restam ${2 - slotSum}:`, `${2 - slotSum} left:`, `${2 - slotSum} restant(s) :`)}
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
                          {GENERAL_FEATS.map((f) => {
                            const fText = getFeatText(f.id, language);
                            return (
                              <option key={f.id} value={f.id}>
                                {fText.label} — {fText.summary}
                              </option>
                            );
                          })}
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
                {t(
                  `4. Dádiva Épica (Nível 19+ · +1 Atributo até ${EPIC_BOON_ATTRIBUTE_CAP})`,
                  `4. Epic Boon (Level 19+ · +1 Attribute up to ${EPIC_BOON_ATTRIBUTE_CAP})`,
                  `4. Don épique (Niveau 19+ · +1 Attribut jusqu'à ${EPIC_BOON_ATTRIBUTE_CAP})`,
                )}
              </h3>
              <div className="space-y-1.5">
                {EPIC_BOONS.map((b) => {
                  const bText = getFeatText(b.id, language);
                  return (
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
                      <div className="text-xs font-bold text-[#fef08a]">{bText.label}</div>
                      <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{bText.summary}</p>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                <span>
                  {t(
                    `Atributo +1 (teto ${EPIC_BOON_ATTRIBUTE_CAP}):`,
                    `Attribute +1 (cap ${EPIC_BOON_ATTRIBUTE_CAP}):`,
                    `Attribut +1 (plafond ${EPIC_BOON_ATTRIBUTE_CAP}) :`,
                  )}
                </span>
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
                {3 + (asiSlots.length > 0 ? 1 : 0) + (hasEpicBoon ? 1 : 0)}.{' '}
                {t(
                  `Perícias de Classe (${chosenClassSkills.length}/${cls.skillChoicesCount})`,
                  `Class Skills (${chosenClassSkills.length}/${cls.skillChoicesCount})`,
                  `Compétences de classe (${chosenClassSkills.length}/${cls.skillChoicesCount})`,
                )}
              </h3>
              <span className="text-[10px] text-[var(--text-muted)]">
                {t(
                  `Antecedente (${bg.skills.map((s) => getSkillText(s, theme, false, true, language)).join(', ')}) incluso`,
                  `Background (${bg.skills.map((s) => getSkillText(s, theme, false, true, language)).join(', ')}) included`,
                  `Historique (${bg.skills.map((s) => getSkillText(s, theme, false, true, language)).join(', ')}) inclus`,
                )}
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
                    {getThemedSkillLabel(sk, theme, false, false, language)}
                    {isBg ? t(' (Ant.)', ' (Bg.)', ' (Hist.)') : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer with Explicit Pending Points Checklist */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            {pendingReasons.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                ⚠ {pendingReasons.join(' · ')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                {t(
                  '✓ Todos os pontos distribuídos — pronto para confirmar',
                  '✓ All points assigned — ready to confirm',
                  '✓ Tous les points attribués — prêt à confirmer',
                )}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              {t('Cancelar', 'Cancel', 'Annuler')}
            </button>
            <button
              type="button"
              disabled={!canConfirm}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-black shadow transition hover:brightness-110 disabled:opacity-40"
            >
              <Check className="h-4 w-4" />
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t('Confirmar Respec', 'Confirm Respec', 'Confirmer le Respec')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
