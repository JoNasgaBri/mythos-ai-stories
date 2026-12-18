import type { LocationRecord } from '../types/game.js';

export function normalizeAtlasName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SUB_LOCATION_KEYWORDS = new Set<string>([
  // PT-BR
  'quarto',
  'quartos',
  'sala',
  'cozinha',
  'banheiro',
  'lavabo',
  'corredor',
  'varanda',
  'sacada',
  'porao',
  'sotao',
  'quintal',
  'patio',
  'garagem',
  'escritorio',
  'recepcao',
  'enfermaria',
  'oficina',
  'cabine',
  'interior',
  'dentro',
  'cama',
  'beliche',
  'mesa',
  'sofa',
  'tenda',
  'barraca',
  'telhado',
  'escada',
  'escadaria',
  'portao',
  'despensa',
  'copa',
  'suite',
  'closet',
  'banheira',
  'chuveiro',
  'bancada',
  'carroceria',
  'caçamba',
  'cacamba',
  // EN
  'bedroom',
  'kitchen',
  'living room',
  'bathroom',
  'restroom',
  'hallway',
  'corridor',
  'porch',
  'balcony',
  'basement',
  'attic',
  'backyard',
  'courtyard',
  'garage',
  'office',
  'reception',
  'infirmary',
  'workshop',
  'cabin',
  'inside',
  'bed',
  'table',
  'couch',
  'tent',
  'roof',
  'rooftop',
  'stairs',
  'stairwell',
  'pantry',
  'closet',
  // FR
  'chambre',
  'cuisine',
  'salon',
  'couloir',
  'salle',
  'balcon',
  'grenier',
  'sous-sol',
  'jardin',
  'bureau',
  'atelier',
  'interieur',
  'tente',
  'toit',
  'escalier',
]);

const SUB_PREFIX_REGEX =
  /^(?:no |na |nos |nas |in |at |inside |dans |au |aux )?(quarto|sala|cozinha|banheiro|lavabo|corredor|varanda|sacada|porao|sotao|quintal|patio|garagem|escritorio|recepcao|enfermaria|oficina|cabine|interior|tenda|barraca|telhado|escada|despensa|suite|bedroom|kitchen|living room|bathroom|hallway|corridor|porch|balcony|basement|attic|garage|office|infirmary|workshop|cabin|inside|chambre|cuisine|salon|couloir|salle de|grenier|interieur)\b/i;

const MULTIWORD_SUB_PHRASES = [
  'sala de estar',
  'sala de jantar',
  'sala de controle',
  'sala de reuniões',
  'sala de reunioes',
  'sala de armas',
  'living room',
  'dining room',
  'control room',
  'storage room',
  'salle a manger',
  'salle de bain',
  'salle de controle',
  'dentro do',
  'dentro da',
  'interior do',
  'interior da',
  'inside the',
  'banco do',
  'banco da',
  'banheiro do',
  'banheiro da',
  'quarto do',
  'quarto da',
  'cozinha do',
  'cozinha da',
];

/**
 * Returns true when `name` refers to an interior room, sub-area, or vehicle interior
 * that belongs inside a parent macro-location rather than deserving its own world map pin.
 */
export function isSubLocationName(name: string): boolean {
  const norm = normalizeAtlasName(name);
  if (!norm) return false;

  if (SUB_PREFIX_REGEX.test(norm)) return true;

  for (const phrase of MULTIWORD_SUB_PHRASES) {
    if (norm.includes(phrase)) return true;
  }

  const tokens = norm.split(' ').filter(Boolean);
  if (tokens.length <= 4) {
    for (const token of tokens) {
      if (SUB_LOCATION_KEYWORDS.has(token)) {
        return true;
      }
    }
  }

  // Compound forms like "Refúgio - Quarto" or "Base (Cozinha)"
  const parts = name
    .split(/\s*(?:-|—|:|\/|\(|\)|,)\s*/)
    .map((p) => normalizeAtlasName(p))
    .filter(Boolean);
  if (parts.length >= 2) {
    for (let i = 1; i < parts.length; i++) {
      const subTokens = parts[i].split(' ').filter(Boolean);
      if (
        SUB_PREFIX_REGEX.test(parts[i]) ||
        subTokens.some((tok) => SUB_LOCATION_KEYWORDS.has(tok))
      ) {
        return true;
      }
    }
  }

  return false;
}

function splitNameParts(raw: string): string[] {
  return raw
    .split(/\s*(?:-|—|:|\/|\(|\)|,)\s*/)
    .map((p) => normalizeAtlasName(p))
    .filter((p) => p.length >= 3);
}

/**
 * Finds an existing non-archived macro-location that either equals `candidateName`
 * or acts as its parent macro-location (via prefix, substring containment, currentLocation, or strongholdName).
 */
export function findMatchingMacroLocation(
  locations: LocationRecord[],
  candidateName: string,
  currentLocation: string,
  strongholdName?: string,
): LocationRecord | null {
  const active = locations.filter((l) => !l.archived);
  if (active.length === 0) return null;

  const normCand = normalizeAtlasName(candidateName);
  if (!normCand) return null;

  // 1. Exact normalized match
  const exact = active.find((l) => normalizeAtlasName(l.name) === normCand);
  if (exact) return exact;

  // 2. Prefix / compound separator match (e.g. "Refúgio - Quarto" -> "Refúgio")
  const candParts = splitNameParts(candidateName);
  if (candParts.length >= 2) {
    for (const part of candParts) {
      const byPart = active.find((l) => normalizeAtlasName(l.name) === part);
      if (byPart) return byPart;
    }
  }

  // 3. Containment match (macro-location name >= 4 chars inside candidateName)
  const contained = active
    .filter((l) => {
      const nl = normalizeAtlasName(l.name);
      return nl.length >= 4 && normCand.includes(nl);
    })
    .sort(
      (a, b) =>
        normalizeAtlasName(b.name).length - normalizeAtlasName(a.name).length,
    )[0];
  if (contained) return contained;

  // 4. If candidateName is an interior sub-room, anchor it to currentLocation / stronghold / top active
  if (isSubLocationName(candidateName)) {
    const normCurrent = normalizeAtlasName(currentLocation);
    if (normCurrent && normCurrent !== normCand) {
      const byCurrent = active.find(
        (l) => normalizeAtlasName(l.name) === normCurrent,
      );
      if (byCurrent) return byCurrent;

      const byCurrentContained = active.find((l) => {
        const nl = normalizeAtlasName(l.name);
        return nl.length >= 4 && normCurrent.includes(nl);
      });
      if (byCurrentContained) return byCurrentContained;
    }

    if (strongholdName?.trim()) {
      const normBase = normalizeAtlasName(strongholdName);
      const byBase = active.find((l) => {
        const nl = normalizeAtlasName(l.name);
        return nl === normBase || nl.includes(normBase) || normBase.includes(nl);
      });
      if (byBase) return byBase;
    }

    return active[0] ?? null;
  }

  return null;
}

/**
 * Adds a sub-location label cleanly into a parent macro-location's `subLocations` list
 * (case/accent-insensitive deduplicated, capped at 20) and bumps `visitCount`.
 */
export function mergeSubLocationIntoParent(
  parent: LocationRecord,
  subName: string,
  extraVisits = 1,
): LocationRecord {
  const trimmed = subName.trim();
  const normParent = normalizeAtlasName(parent.name);
  const normSub = normalizeAtlasName(trimmed);
  const existingSubs = [...(parent.subLocations ?? [])];

  if (
    trimmed &&
    normSub &&
    normSub !== normParent &&
    !existingSubs.some((s) => normalizeAtlasName(s) === normSub)
  ) {
    existingSubs.push(trimmed);
  }

  return {
    ...parent,
    visitCount: Math.max(1, (parent.visitCount || 1) + Math.max(0, extraVisits)),
    subLocations:
      existingSubs.length > 0 ? existingSubs.slice(-20) : parent.subLocations,
  };
}

/**
 * Non-destructively organizes existing Atlas locations:
 * - Groups sub-room/interior pins under their matching parent macro-location's `subLocations`
 * - Deduplicates normalized name twins (merging visitCount & subLocations)
 * - Marks redundant child pins as `archived: true` (preserving history without deleting records)
 */
export function consolidateAtlasLocations(
  locations: LocationRecord[],
  strongholdName?: string,
): {
  nextLocations: LocationRecord[];
  mergedCount: number;
  archivedCount: number;
} {
  if (locations.length === 0) {
    return { nextLocations: locations, mergedCount: 0, archivedCount: 0 };
  }

  const working: LocationRecord[] = locations.map((l) => ({
    ...l,
    subLocations: l.subLocations ? [...l.subLocations] : undefined,
  }));

  // Macro candidates first (non-sub-locations, already non-archived)
  const macroCandidates = working.filter(
    (l) => !l.archived && !isSubLocationName(l.name),
  );
  // Ensure at least one anchor if everything happened to look like a sub-location
  if (macroCandidates.length === 0 && working.length > 0) {
    const fallback = working.find((l) => !l.archived) ?? working[0];
    fallback.archived = false;
    macroCandidates.push(fallback);
  }

  let mergedCount = 0;
  let archivedCount = 0;

  // Deduplicate exact normalized twins among active macro candidates
  const seenMacroNorms = new Map<string, LocationRecord>();
  for (const loc of macroCandidates) {
    const norm = normalizeAtlasName(loc.name);
    const primary = seenMacroNorms.get(norm);
    if (!primary) {
      seenMacroNorms.set(norm, loc);
      continue;
    }
    primary.visitCount = Math.max(
      1,
      (primary.visitCount || 1) + (loc.visitCount || 1),
    );
    for (const sub of loc.subLocations ?? []) {
      const updated = mergeSubLocationIntoParent(primary, sub, 0);
      primary.subLocations = updated.subLocations;
    }
    if (!primary.description && loc.description) primary.description = loc.description;
    if (!primary.region && loc.region) primary.region = loc.region;
    if (typeof primary.lat !== 'number' && typeof loc.lat === 'number') {
      primary.lat = loc.lat;
      primary.lng = loc.lng;
    }
    loc.archived = true;
    mergedCount += 1;
    archivedCount += 1;
  }

  const activeMacros = Array.from(seenMacroNorms.values());

  // Fold sub-location pins (and prefix children like "Refúgio - Quarto") into active macro parents
  for (const loc of working) {
    if (loc.archived) continue;
    if (activeMacros.some((m) => m.id === loc.id)) {
      // Check if this macro itself is a prefix child of a shorter macro (e.g. "Refúgio - Cozinha" -> "Refúgio")
      if (!isSubLocationName(loc.name)) continue;
    }

    const parent =
      findMatchingMacroLocation(
        activeMacros.filter((m) => m.id !== loc.id),
        loc.name,
        strongholdName || activeMacros[0]?.name || '',
        strongholdName,
      ) ?? activeMacros[0];

    if (parent && parent.id !== loc.id) {
      let updatedParent = mergeSubLocationIntoParent(
        parent,
        loc.name,
        loc.visitCount || 1,
      );
      for (const nested of loc.subLocations ?? []) {
        updatedParent = mergeSubLocationIntoParent(updatedParent, nested, 0);
      }
      parent.visitCount = updatedParent.visitCount;
      parent.subLocations = updatedParent.subLocations;
      loc.archived = true;
      mergedCount += 1;
      archivedCount += 1;
    } else if (isSubLocationName(loc.name) && activeMacros.length > 0) {
      loc.archived = true;
      archivedCount += 1;
    }
  }

  return {
    nextLocations: working,
    mergedCount,
    archivedCount,
  };
}
