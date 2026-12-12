import { SRD_52_ATTRIBUTION_NOTICE } from './dnd52Catalog';
import type { DocArticle, DocCategory } from './docsTypes';

export const DOC_CATEGORIES_EN: DocCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description: 'Game architecture, your first chronicle, and the 3 command modes.',
    icon: 'rocket',
  },
  {
    id: 'rpg-rules',
    title: 'Official D&D 5e (2024) Rules',
    description: 'SRD 5.2: Classes, Species, 18 Skills, AC, Spells, Masteries & Tactical Arena.',
    icon: 'dices',
  },
  {
    id: 'characters',
    title: 'Characters & Bonds',
    description: 'Protagonist, biometrics, active party companions, romance, and gifts.',
    icon: 'users',
  },
  {
    id: 'base-economy',
    title: 'Base, Resources & Crafting',
    description: '3-layer Inventory, Garage, Base Blueprint, and Workbench.',
    icon: 'shield',
  },
  {
    id: 'world-atlas',
    title: 'Living World & Cartography',
    description: 'Clock, Weather, Event Storyteller, and Hybrid Atlas.',
    icon: 'globe',
  },
  {
    id: 'organization-ai',
    title: 'Guild, AI & Mobile',
    description: 'Faction, Mercenaries, Squads, Co-authoring, Voice (TTS), and PWA.',
    icon: 'crown',
  },
];

export const DOC_CATEGORIES_FR: DocCategory[] = [
  {
    id: 'getting-started',
    title: 'Premiers Pas',
    description: 'Architecture du jeu, première chronique et les 3 modes de commande.',
    icon: 'rocket',
  },
  {
    id: 'rpg-rules',
    title: 'Règles Officielles D&D 5e (2024)',
    description: 'SRD 5.2 : Classes, Espèces, 18 Compétences, CA, Sorts, Maîtrises & Arène Tactique.',
    icon: 'dices',
  },
  {
    id: 'characters',
    title: 'Personnages & Liens',
    description: 'Protagoniste, biométrie, compagnons actifs, romance et cadeaux.',
    icon: 'users',
  },
  {
    id: 'base-economy',
    title: 'Base, Ressources & Artisanat',
    description: 'Inventaire à 3 couches, Garage, Plan de Base et Établi.',
    icon: 'shield',
  },
  {
    id: 'world-atlas',
    title: 'Monde Vivant & Cartographie',
    description: 'Horloge, Météo, Storyteller d’Événements et Atlas Hybride.',
    icon: 'globe',
  },
  {
    id: 'organization-ai',
    title: 'Guilde, IA & Mobile',
    description: 'Faction, Mercenaires, Escouades, Co-écriture, Voix (TTS) et PWA.',
    icon: 'crown',
  },
];

export const DOC_ARTICLES_EN: DocArticle[] = [
  {
    id: 'overview',
    categoryId: 'getting-started',
    title: 'MYTHOS Overview',
    shortTitle: 'Overview',
    summary:
      'Learn how the MYTHOS narrative engine blends AI literary storytelling with deterministic tabletop RPG mechanics.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['intro', 'overview', 'architecture', 'rpg', 'gemini', 'demo'],
    futureTourId: 'tour_overview',
    blocks: [
      {
        type: 'paragraph',
        text: 'MYTHOS is an AI-guided sandbox narrative RPG where every decision persistently alters your sheet, relationships, world clock, cartographic map, and even a guild or faction under your command.',
      },
      {
        type: 'heading',
        id: 'pilares-do-motor',
        level: 2,
        text: 'The 4 Pillars of the MYTHOS Engine',
      },
      {
        type: 'cardGrid',
        columns: 2,
        cards: [
          {
            title: 'Collaborative Co-Authoring',
            subtitle: 'Hierarchy of Truth',
            body: 'Your recent messages and pinned facts take absolute priority over the initial premise. Evolve the genre, tone, and timeline whenever you want.',
            accent: '#a3e635',
          },
          {
            title: 'Deterministic BG3 / D&D 5.2 Rules',
            subtitle: 'Dice & Level 1–20',
            body: 'd20 rolls, ability modifiers, opposed physical contests, and level progression are computed in code — the AI faithfully narrates the real outcome.',
            accent: '#fbbf24',
          },
          {
            title: 'Living World & Storyteller',
            subtitle: 'Clock, Weather & Events',
            body: 'The world advances in hours, days, and weather, firing radio bulletins and mandatory chat dilemmas that demand choices with real consequences.',
            accent: '#38bdf8',
          },
          {
            title: 'Hybrid Atlas & Faction',
            subtitle: 'Real GPS, Obsidian & Squads',
            body: 'Explore real locations on the GPS map (Leaflet) or procedural terrains / Obsidian Graph, claim outposts, and dispatch squads on parallel ops.',
            accent: '#c084fc',
          },
        ],
      },
      {
        type: 'heading',
        id: 'gemini-vs-demo',
        level: 2,
        text: 'Gemini AI Mode vs. Local Demo Mode',
      },
      {
        type: 'table',
        headers: ['Feature', 'Gemini AI Connected', 'Local Demo Mode'],
        rows: [
          ['Narration & Dialogue', 'Gemini 3.8 Flash / 4 Argon with dynamic scenes and character speech bubbles', 'Offline procedural demonstration engine'],
          ['Illustrations & AI Map', 'Nano Banana 2.1 (16:9 scenes) and Nano Banana Pro (1:1 portraits & maps)', 'Local procedural SVG artwork'],
          ['Voice Narration (TTS)', 'Gemini 3.8 Flash TTS alternating Narrator & Character voices', 'Native browser speech synthesis'],
          ['GPS Atlas & Guild', 'Batch AI geocoding, candidates, and narrated tactical reports', 'Local real-city presets and offline generators'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Where to configure your AI key',
        body: 'Click the gear icon (Settings) or the AI/Demo pill in the top-right TopBar to enter your Gemini API key or switch between Gemini 3.8 Flash (fast) and Gemini 4 Argon (literary).',
      },
    ],
  },
  {
    id: 'quickstart',
    categoryId: 'getting-started',
    title: 'Quickstart: Your First Chronicle',
    shortTitle: 'Quickstart',
    summary:
      'Compare the 3 ways to start a campaign and learn the essential turn loop in under 1 minute.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['start', 'freeform', 'world forge', 'session zero', 'tutorial'],
    futureTourId: 'tour_quickstart',
    blocks: [
      {
        type: 'heading',
        id: 'modos-de-inicio',
        level: 2,
        text: 'Choosing How to Begin on the Home Screen',
      },
      {
        type: 'cardGrid',
        columns: 3,
        cards: [
          {
            title: 'Freeform Story (Session Zero)',
            subtitle: 'Recommended · No limits',
            body: 'Starts on a clean open-chat canvas. You describe the universe, era, and character in your first message and the AI builds everything around your idea.',
            accent: '#a3e635',
          },
          {
            title: 'Forge New World',
            subtitle: 'Guided wizard',
            body: 'Configure genre, visual theme, world laws, factions, and detailed protagonist — or ask the AI Architect to generate a full universe from a single prompt.',
            accent: '#38bdf8',
          },
          {
            title: 'Instant Demo',
            subtitle: '1-click tryout',
            body: 'Immediately opens "The Ashes of Larion" with prologue, sheet, items, and ready choices to test gameplay and UI.',
            accent: '#fbbf24',
          },
        ],
      },
      {
        type: 'heading',
        id: 'anatomia-de-um-turno',
        level: 2,
        text: 'Anatomy of a Complete Turn',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Read the scene as dialogue or novel prose',
            detail: 'Scenes alternate atmospheric narration blocks, NPC speech bubbles with avatars/emotions, and message cards (WhatsApp, SMS, or Radio). Switch to classic prose anytime in Settings.',
          },
          {
            title: 'Pick a suggested action or write freely',
            detail: 'Each turn offers 4 tactical choices showing the ability check (e.g. CHA +1) and whether they roll a d20 or are Free. You can also click the pencil to edit a choice before sending or write your own.',
          },
          {
            title: 'Follow the d20 roll (when risk applies)',
            detail: 'Routine or casual dialogue resolves with no roll. Risky actions open the animated d20 — on a miss, spend 1 Heroic Inspiration to reroll immediately.',
          },
          {
            title: 'Evolve the world & use tactical drawers',
            detail: 'XP, items, new locations, affinity shifts, and the clock update automatically. Use the left rail to open Inventory, Bonds, Guild, Workbench, Radio, and Atlas.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Quick correction controls',
        body: 'Right below the latest AI turn you always find Rewind 1 Turn (cleanly undoes without losing earlier history) and Regenerate Scene (asks for an alternate creative take keeping the same state).',
      },
    ],
  },
  {
    id: 'command-modes',
    categoryId: 'getting-started',
    title: 'Command Modes: Act, Say & Direct',
    shortTitle: 'Act, Say & Direct',
    summary:
      'Master the 3 command bar modes and use copyable recipes to co-direct scenes, dialogue, and twists accurately.',
    readMinutes: 4,
    badge: 'pro-tip',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['act', 'say', 'direct', 'prompt', 'co-author', 'recipes', 'dialogue'],
    futureTourId: 'tour_command_modes',
    blocks: [
      {
        type: 'paragraph',
        text: 'The bottom bar lets you switch between 3 distinct modes. Picking the right mode tells the AI whether you are performing a physical action, speaking aloud in-character, or guiding narrative direction as co-author.',
      },
      {
        type: 'table',
        headers: ['Mode', 'When to use', 'Rolls d20?', 'How it renders in chat'],
        rows: [
          ['Act', 'Explore, investigate, fight, drive, craft, or use items', 'Automatic (only on real risk)', 'Protagonist action block'],
          ['Say', 'Speak aloud to characters present in the scene', 'Only on hard persuasion, bluff, or intimidation', 'Right-aligned speech bubble with your avatar'],
          ['Direct', 'Adjust timeline, introduce NPCs, set rules, or steer the scene', 'Never (100% obeyed)', 'Highlighted Author Direction banner'],
        ],
      },
      {
        type: 'heading',
        id: 'receitas-de-prompt',
        level: 2,
        text: 'Ready & Copyable Command Recipes',
      },
      {
        type: 'promptExample',
        mode: 'direct',
        label: 'Set timeline and introduce a companion with biometrics',
        prompt:
          'The story starts 7 days before the outbreak in Miami, with the city running normally. Introduce my neighbor Vivian (6\'3", athletic build, former grappling athlete, protective and competitive) knocking on my door with coffee.',
        explanation:
          'In Direct mode, the AI accepts every detail as immediate canon, builds Vivian’s sheet with height/physique, and prevents premature threats before the outbreak.',
      },
      {
        type: 'promptExample',
        mode: 'say',
        label: 'Dialogue directed at a specific NPC',
        prompt:
          'To Vivian: Before heading out to Krome Avenue, I want to review our supply plan and agree on an emergency radio signal.',
        explanation:
          'Prefixing with "To Name:" renders a targeted speech bubble and prompts a focused reply with approval reaction.',
      },
      {
        type: 'promptExample',
        mode: 'act',
        label: 'Tactical move combining wits and environment',
        prompt:
          'I use my opponent’s momentum against them, step back to break the grip, and try to pin them with technique rather than brute strength.',
        explanation:
          'Describing your tactical approach helps the engine infer the right attribute (DEX/INT/STR) and produces physics-aware narration.',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Manual dice policy toggle (d20)',
        body: 'Next to the mode selector sits the dice pill. Tap it to cycle between Auto d20 (smart default), Force Check (always rolls d20), and No Dice (Narrative) when you just want pure roleplay.',
      },
    ],
  },
  {
    id: 'bg3-attributes',
    categoryId: 'rpg-rules',
    title: 'D&D 5e (2024): Classes, Species, Abilities & Progression',
    shortTitle: 'D&D 5.2 Sheet (1–20)',
    summary:
      'Official D&D 5e Revised (2024 / SRD 5.2) reference: 12 Classes, 9 Species, 10 Backgrounds (+2/+1 + Origin Feat), 6 Abilities, 18 Skills, and XP up to Level 20.',
    readMinutes: 6,
    badge: 'reference',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['dnd', 'd&d', '5.2', '2024', 'srd', 'classes', 'species', 'backgrounds', 'strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma', 'level', 'asi', 'xp', 'skills'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Starting in MYTHOS 12.0, all new campaigns run on official Dungeons & Dragons 5th Edition Revised (2024 · SRD 5.2 CC-BY-4.0) rules with automatic thematic vocabulary for Fantasy, Cyberpunk, Noir Mystery, Zombies, and Post-Apocalyptic — plus an option in Settings to show classic D&D names.',
      },
      {
        type: 'heading',
        id: 'criacao-2-camadas',
        level: 2,
        text: '2024 Character Creation (12 Classes · 9 Species · 10 Backgrounds)',
      },
      {
        type: 'bulletList',
        items: [
          { lead: '12 Official Classes:', text: 'Barbarian (d12), Bard (d8), Cleric (d8), Druid (d8), Fighter (d10), Monk (d8), Paladin (d10), Ranger (d10), Rogue (d8), Sorcerer (d6), Warlock (d8), and Wizard (d6). Each adapts its title to your chosen world theme.' },
          { lead: '9 D&D 5.2 Species:', text: 'Human, Elf, Dwarf, Halfling, Orc, Dragonborn, Gnome, Goliath, and Tiefling — each with Speed, Darkvision, and active traits (e.g. Orc Relentless Endurance).' },
          { lead: '2024 Backgrounds:', text: 'In D&D 2024, starting ability bonuses (+2 and +1) and your Origin Feat come from your Background (4 SRD + 6 MYTHOS originals), never locking your Species.' },
          { lead: '3 Ability Generation Methods:', text: 'Point Buy (27 pts), Standard Array (15/14/13/12/10/8), or Classic 4d6 drop lowest.' },
        ],
      },
      {
        type: 'heading',
        id: 'tabela-escala-atributos',
        level: 2,
        text: 'Ability Score Scale (1–20, Cap 30 with Epic Boon)',
      },
      {
        type: 'table',
        caption: 'Official modifier formula: floor((Score - 10) / 2)',
        headers: ['Score', 'Modifier', 'Narrative & Mechanical Meaning'],
        rows: [
          ['8 – 9', '-1', 'Below average; noticeable vulnerability'],
          ['10 – 11', '+0', 'Average citizen with no specialized training'],
          ['12 – 13', '+1', 'Trained practitioner or solid conditioning'],
          ['14 – 15', '+2', 'Experienced professional (strong starting baseline)'],
          ['16 – 17', '+3', 'Elite specialist or veteran (typical at Lv.1 after +2/+1)'],
          ['18 – 19', '+4', 'Extraordinary human pinnacle'],
          ['20', '+5', 'Natural ability cap (ASI / General Feats)'],
          ['21 – 30', '+5 to +10', 'Reachable at Lv.19 via Epic Boon or mythic relics'],
        ],
      },
      {
        type: 'heading',
        id: 'progressao-nivel-20',
        level: 2,
        text: 'Official D&D 5.2 Progression (XP, Proficiency, Subclass, ASI & Epic Boon)',
      },
      {
        type: 'table',
        headers: ['Level Milestone', 'Prof. Bonus (PB)', 'Total XP', 'Official 2024 Unlock'],
        rows: [
          ['Level 1 – 2', '+2', '0 → 300 XP', 'Starting gear, Weapon Masteries, Spell Slots (Paladin/Ranger cast at Lv.1!)'],
          ['Level 3', '+2', '900 XP', 'Official Subclass choice (e.g. Champion, Evoker, Life Domain, Thief)'],
          ['Level 4 / 8 / 12 / 16', '+2 → +5', '2,700 → 195,000 XP', 'ASI (+2 ability points) OR General Feat (+1 ability + passive)'],
          ['Level 5', '+3', '6,500 XP', 'Extra Attack (martials), Cantrips scale to 2 dice, 3rd-level Spells (Fireball)'],
          ['Level 19 – 20', '+6', '305,000 → 355,000 XP', 'Epic Boon (cap 30) and legendary campaign pinnacle'],
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Legacy Campaigns (+ 1-Click Migration)',
        body: 'Saves created before MYTHOS 12.0 keep running cleanly in Legacy mode with zero data loss. Whenever you want, click "Migrate to D&D 5.2" on the Sheet: the system auto-saves a backup slot and converts your hero and NPCs proportionally.',
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'SRD 5.2 Open License (Creative Commons CC-BY-4.0)',
        body: SRD_52_ATTRIBUTION_NOTICE,
      },
    ],
  },
  {
    id: 'dice-contests',
    categoryId: 'rpg-rules',
    title: 'd20 Checks, 18 Skills, Saving Throws & Heroic Inspiration',
    shortTitle: 'd20, Skills & Saves',
    summary:
      'How the 3 official d20 checks work (Ability/Skill, Saving Throw, Attack vs AC), DC 5–30 ladder, Passive Perception, and binary Heroic Inspiration.',
    readMinutes: 5,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['d20', 'skills', 'saving throw', 'advantage', 'disadvantage', 'heroic inspiration', 'dc', 'critical', 'passive perception'],
    blocks: [
      {
        type: 'heading',
        id: 'tres-testes-d20',
        level: 2,
        text: 'The 3 Official D&D 5.2 d20 Tests',
      },
      {
        type: 'bulletList',
        items: [
          { lead: '1. Ability / Skill Check:', text: '1d20 + Ability Modifier + Proficiency Bonus (if proficient, or 2×PB with Expertise) − (2 × Exhaustion) vs Difficulty Class (DC).' },
          { lead: '2. Saving Throw:', text: 'Rolled reactively against traps, poisons, blasts, or area spells (STR, DEX, CON, INT, WIS, or CHA). Success usually halves damage or avoids a condition!' },
          { lead: '3. Attack Roll (vs AC):', text: '1d20 + Attack Modifier + PB (if proficient) vs target Armor Class (AC). Natural 20 is a Critical Hit (doubles ALL damage dice!); Natural 1 always misses.' },
        ],
      },
      {
        type: 'heading',
        id: 'escada-cd-oficial',
        level: 2,
        text: 'Official Difficulty Class Ladder (DC 5–30)',
      },
      {
        type: 'table',
        headers: ['DC', 'Difficulty', 'Practical Example'],
        rows: [
          ['5', 'Very Easy', 'Climb a knotted rope, overhear a nearby shout'],
          ['10', 'Easy', 'Track fresh footprints in mud, persuade a friendly guard'],
          ['15', 'Medium', 'Pick a reinforced lock, spot a well-concealed ambush'],
          ['20', 'Hard', 'Crack a military cipher under fire, leap a wide chasm'],
          ['25', 'Very Hard', 'Bluff a seasoned inquisitor, disarm an arcane trap'],
          ['30', 'Nearly Impossible', 'Legendary feat reserved for masters with Expertise'],
        ],
      },
      {
        type: 'heading',
        id: 'vantagem-e-inspiracao',
        level: 2,
        text: 'Advantage, Passive Perception & Heroic Inspiration (2024)',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Advantage / Disadvantage (2×d20):', text: 'Roll two d20s and take the higher (Advantage) or lower (Disadvantage). If both apply to the same roll, they cancel out to a single d20 — they never stack.' },
          { lead: 'Passive Perception (10 + Perception):', text: 'Shown directly on your Sheet combat strip. The AI checks your Passive Perception to reveal hidden clues and ambushes automatically.' },
          { lead: 'Heroic Inspiration (★ Binary 0/1):', text: 'In D&D 2024 you hold up to 1 Heroic Inspiration at a time (Humans automatically gain 1 after every Long Rest!). Spend it after any bad d20 roll — in story or in the Battle Arena — to reroll.' },
        ],
      },
    ],
  },
  {
    id: 'vigor-tension-rest',
    categoryId: 'rpg-rules',
    title: 'Hit Points (HP), Conditions, Death Saves & 2024 Rests',
    shortTitle: 'HP, Conditions & Rests',
    summary:
      'True Hit Points by Hit Die, Temp HP, 14 official Conditions, 2024 Exhaustion (−2/level), Death Saving Throws, and Short/Long Rests.',
    readMinutes: 5,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['hp', 'vigor', 'temp hp', 'conditions', 'exhaustion', 'death save', 'short rest', 'long rest', 'hit dice'],
    blocks: [
      {
        type: 'cardGrid',
        columns: 2,
        cards: [
          {
            title: 'Hit Points (HP) & Temp HP',
            subtitle: 'Class Hit Die + CON mod',
            body: 'At Level 1 you start with maximum Hit Die + CON (e.g. Fighter d10 +2 CON = 12 HP). Temporary HP absorbs damage first and does not stack — only the highest source applies.',
            accent: '#4ade80',
          },
          {
            title: 'Death Saving Throws (0 HP)',
            subtitle: '3 Successes stabilize · 3 Failures fall',
            body: 'At 0 HP, roll 1d20 flat (DC 10): Natural 20 wakes you with 1 HP immediately; Natural 1 counts as 2 failures. Standing allies in the Arena can stabilize and heal you!',
            accent: '#f87171',
          },
        ],
      },
      {
        type: 'heading',
        id: 'condicoes-e-exaustao',
        level: 2,
        text: '14 Official Conditions & 2024 Exhaustion',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Conditions Applied in Combat & Story:', text: 'Blinded, Charmed, Deafened, Frightened, Grappled, Incapacitated, Invisible, Paralyzed, Petrified, Poisoned, Prone, Restrained, Stunned, and Unconscious — each applies real mechanical effects.' },
          { lead: 'D&D 2024 Exhaustion (Levels 0–6):', text: 'Each level imposes a cumulative −2 to ALL d20 tests and −5 ft speed. Reaching Exhaustion 6 is fatal. Every Long Rest removes 1 level.' },
        ],
      },
      {
        type: 'heading',
        id: 'descanso-curto-longo',
        level: 2,
        text: 'Short Rest (1h) vs. Long Rest (8h) — 2024 Rules',
      },
      {
        type: 'table',
        headers: ['Type', 'Duration', 'What Recovers (D&D 2024)', 'Special Resources'],
        rows: [
          ['Short Rest', '1 hour (no daily limit; gated by Hit Dice)', 'Spend 0 to N Hit Dice (rolls dX + CON each) to heal HP', 'Recovers Second Wind, Action Surge, Monk Focus, and Warlock Pact Slots'],
          ['Long Rest', '8 hours (until dawn)', 'Restores 100% HP, 100% Hit Dice (2024 rule!), all Spell Slots, and −1 Exhaustion', 'Human gains Heroic Inspiration; party allies heal 100%; runs daily Guild upkeep'],
        ],
      },
    ],
  },
  {
    id: 'arena-dnd52',
    categoryId: 'rpg-rules',
    title: 'Symphony of War Tactical Arena (D&D 5.2 Combat)',
    shortTitle: 'Tactical Arena D&D 5.2',
    summary:
      'Complete guide to turn-based D&D 5.2 combat: Initiative, Action Economy (Action / Bonus / Reaction / Free Move), 8 Weapon Masteries, Spells, Concentration & Bonus Potions.',
    readMinutes: 5,
    badge: 'essential',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['arena', 'combat', 'symphony of war', 'initiative', 'mastery', 'bonus action', 'reaction', 'shield', 'concentration', 'spells', 'potion', 'ac'],
    blocks: [
      {
        type: 'paragraph',
        text: 'The Battle Arena pairs tactical 3-column pixel art formations (Rear · Mid · Front) inspired by Symphony of War with a sub-2ms deterministic D&D 5e Revised (2024) combat engine. When victory or escape arrives, the AI narrates the full climax in one epic story beat.',
      },
      {
        type: 'heading',
        id: 'economia-acoes-2024',
        level: 2,
        text: 'Turn Economy at a Glance (4 Pips)',
      },
      {
        type: 'cardGrid',
        columns: 2,
        cards: [
          {
            title: 'Free Movement (Columns)',
            subtitle: '1×/turn — does NOT end your turn',
            body: 'Click directly on an open grid column (REAR / MID / FRT) before acting to reposition for free. Careful: retreating from Vanguard while engaged in melee triggers an Opportunity Attack!',
            accent: '#38bdf8',
          },
          {
            title: 'Bonus Action (2024)',
            subtitle: 'Potions, Rage, Second Wind, Healing Word',
            body: 'In D&D 2024, drinking a Healing Potion (2d4+2 HP) takes only a Bonus Action! Heal or trigger Second Wind/Rage and still unleash your Main Action on the same turn.',
            accent: '#4ade80',
          },
          {
            title: 'Main Action (Ends Turn)',
            subtitle: 'Attack, Cast, Dodge or Maneuver',
            body: 'Resolves weapon strikes vs enemy AC (including Extra Attack at Lv.5+ and Weapon Mastery), casts Action spells, or takes Dodge (Disadvantage on incoming attacks + DEX Save Advantage).',
            accent: '#fbbf24',
          },
          {
            title: 'Pre-Armed Reaction (Zero Pop-up)',
            subtitle: 'Shield (+5 AC) / Uncanny Dodge',
            body: 'Keep the Reaction toggle ON in the footer: if an enemy hit beats your AC by 5 or less, Shield triggers automatically to turn the hit into a miss without slowing combat!',
            accent: '#c084fc',
          },
        ],
      },
      {
        type: 'heading',
        id: 'oito-maestrias-arma',
        level: 2,
        text: 'The 8 Official Weapon Masteries (D&D 2024)',
      },
      {
        type: 'table',
        headers: ['Mastery', 'Tactical Arena Effect'],
        rows: [
          ['Sap', 'On hit, imposes Disadvantage on the enemy’s next attack'],
          ['Vex', 'On dealing damage, grants Advantage on your next strike against the same target'],
          ['Push', 'Pushes target back 1 column (interrupts boss channeling!)'],
          ['Topple', 'Target makes CON Save or falls Prone (grants melee Advantage!)'],
          ['Cleave', '1×/turn on hit, strikes a 2nd enemy in the same column'],
          ['Graze', 'Even on a miss, deals damage equal to your ability modifier'],
          ['Slow', 'Slows the enemy and reduces their pressure next turn'],
          ['Nick', 'With light weapons, executes the extra strike without spending Bonus Action'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Spells, Concentration & 1 Slot Per Turn Rule',
        body: 'Cantrips are unlimited and scale at levels 5, 11, and 17. Concentration spells (e.g. Bless, Hunter’s Mark, Hex) remain active until you cast another concentration spell or fail a CON Save (DC = max(10, damage/2)) upon taking damage.',
      },
    ],
  },
  {
    id: 'protagonist-biometrics',
    categoryId: 'characters',
    title: 'Protagonist Sheet & Biometrics',
    shortTitle: 'Protagonist & Biometrics',
    summary:
      'How to edit name, age, height, physique, appearance, and abilities directly on your protagonist profile so the AI respects your identity.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['edit protagonist', 'name', 'height', 'biometrics', 'physique', 'portrait', 'sheet'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Every detail on your sheet — including biometrics like height and physique — is sent directly to the AI narrator and to the physical contest engine.',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open quick Protagonist edit',
            detail: 'In the right panel (Sheet & World), click Edit Profile beside your protagonist’s name or open the Sheet tab inside the Inventory modal.',
          },
          {
            title: 'Adjust name, occupation & biometrics',
            detail: 'Set real name, age, height, build, and visual description. Upon saving, AI memory syncs immediately for all upcoming scenes.',
          },
          {
            title: 'Assign ability points & generate portrait',
            detail: 'At ASI milestones (4, 8, 12, 16, 20), spend your points across the 6 abilities and click New Portrait to render updated artwork with your equipped gear.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Why do height and build matter?',
        body: 'The engine reads both the protagonist’s and NPCs’ height and build to calculate physical leverage modifiers in unarmed contests and guide realistic reach and posture descriptions.',
      },
    ],
  },
  {
    id: 'companions-bonds',
    categoryId: 'characters',
    title: 'Companions, Active Party & Romance',
    shortTitle: 'Companions & Bonds',
    summary:
      'Build friendships, rivalries, and BG3-style romances, add allies to your Active Party for roll Advantage, and give gifts.',
    readMinutes: 4,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['npc', 'companions', 'active party', 'affinity', 'romance', 'gift', 'approval'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Every notable character you meet gets a complete sheet inside Bonds (heart icon on the left rail), with biometrics, 6 D&D abilities, skills, likes, dislikes, mood, and a Bond Journal.',
      },
      {
        type: 'heading',
        id: 'niveis-de-vinculo',
        level: 2,
        text: 'Affinity Scale (-100 to +100)',
      },
      {
        type: 'table',
        headers: ['Affinity Range', 'Bond Tier', 'Narrative Effect'],
        rows: [
          ['-100 to -45', 'Enemy / Rival', 'Active hostility, sabotage, and confrontations'],
          ['-44 to +14', 'Stranger / Acquaintance', 'Formal, cautious, or purely professional relationship'],
          ['+15 to +54', 'Friend / Ally', 'Established trust; can join the Active Party or Guild'],
          ['+55 to +100', 'Close / Romance / Partner', 'Deep loyalty, intimate scenes, and Guild Morale bonus'],
        ],
      },
      {
        type: 'heading',
        id: 'acoes-com-companheiros',
        level: 2,
        text: 'Direct Actions in the Bonds Panel',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Active Party (up to 3 companions):', text: 'Party allies travel with you, react to choices with approval/disapproval, and grant Advantage (2×d20) in their specialty.' },
          { lead: 'Gift Items:', text: 'Send an item from your bag to an NPC; gifts matching their personal Likes yield bonus affinity.' },
          { lead: 'Edit Sheet & AI Portrait:', text: 'Customize any NPC’s build, stats, gear, or personality and generate unique portraits with Nano Banana Pro.' },
        ],
      },
    ],
  },
  {
    id: 'inventory-garage',
    categoryId: 'base-economy',
    title: '3-Layer Inventory & Garage',
    shortTitle: 'Inventory & Garage',
    summary:
      'Organize what you carry on person (Carry Bag), store at your Refuge (Base Stash), and keep in vehicle trunks (Garage).',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['inventory', 'bag', 'base', 'vehicle', 'garage', 'equip', 'rarity'],
    blocks: [
      {
        type: 'paragraph',
        text: 'To preserve realism without stuffing heavy generators into your backpack, MYTHOS separates items into 3 storage layers — and lets you move items between them in one click.',
      },
      {
        type: 'cardGrid',
        columns: 3,
        cards: [
          {
            title: 'Carry Bag (On Person)',
            subtitle: 'Immediate scene use',
            body: 'Weapons, portable tools, keys, consumables, and gear worn across the 6 equipment slots (Weapon, Offhand, Head, Armor, Accessory, Utility).',
            accent: '#a3e635',
          },
          {
            title: 'Base Storage',
            subtitle: 'Heavy cargo & reserves',
            body: 'Generators, spare crates, stockpiles, and heavy parts safely stored inside your Refuge.',
            accent: '#c084fc',
          },
          {
            title: 'Garage & Vehicle Fleet',
            subtitle: 'Vehicles & trunks',
            body: 'Cars, trucks, boats, or mounts with Fuel (%) and Condition (%) gauges. Vehicles also speed up Squad operations!',
            accent: '#fb923c',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Auto-Organize Button',
        body: 'Inside Inventory, clicking Auto-Organize automatically detects heavy gear or vehicles left in your Carry Bag and moves them to Base Storage or the Garage.',
      },
    ],
  },
  {
    id: 'base-workbench',
    categoryId: 'base-economy',
    title: 'Base Blueprint, Supplies & Workbench',
    shortTitle: 'Base & Workbench',
    summary:
      'Fortify your Refuge, manage the 5 strategic supplies, and use the AI Workbench to upgrade weapons, tools, and vehicles.',
    readMinutes: 3,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['base', 'refuge', 'blueprint', 'supplies', 'workbench', 'crafting', 'workshop'],
    blocks: [
      {
        type: 'heading',
        id: 'suprimentos-estrategicos',
        level: 2,
        text: 'The 5 Strategic Base Supplies',
      },
      {
        type: 'table',
        headers: ['Supply', 'Primary Gameplay Role'],
        rows: [
          ['Food / Rations', 'Daily upkeep during Long Rest and Guild/Community morale'],
          ['Fuel', 'Refueling Garage vehicles and dispatching motorized squads'],
          ['Materials / Parts', 'Workbench crafting, Base upgrades, and claiming Outposts'],
          ['Medicine', 'Treating injuries, medical events, and Infirmary support'],
          ['Ammo', 'Armed operations, convoys, and perimeter defense'],
        ],
      },
      {
        type: 'heading',
        id: 'planta-e-bancada',
        level: 2,
        text: 'Base Facilities & Custom Crafting',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Base Blueprint:', text: 'Build facilities such as Barricades (+Defense), Infirmary, Training Rig (+25% skill progression), and Workshop.' },
          { lead: 'AI Crafting Workbench:', text: 'Pick any item or vehicle, spend Materials, and describe your custom mod (e.g. "weld reinforced ram bumper and encrypted radio onto the truck"). The AI crafts the upgrade, raises rarity, and saves it to memory.' },
        ],
      },
    ],
  },
  {
    id: 'living-world-events',
    categoryId: 'world-atlas',
    title: 'Clock, Weather, Radio & Event Storyteller',
    shortTitle: 'Living World & Events',
    summary:
      'Understand the HH:MM Clock, weather modifiers on checks, Rumor Radio, and mandatory RimWorld-style Dynamic Events.',
    readMinutes: 4,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['clock', 'weather', 'rain', 'radio', 'rumors', 'storyteller', 'events', 'dilemma'],
    blocks: [
      {
        type: 'heading',
        id: 'relogio-e-clima',
        level: 2,
        text: 'Dynamic Clock & Weather Modifiers',
      },
      {
        type: 'paragraph',
        text: 'Click the center TopBar island (Day · Time · Weather) to choose whether the clock advances automatically via AI, in fixed steps, or manually. Weather affects visuals and rolls:',
      },
      {
        type: 'table',
        headers: ['Weather', 'Tactical Effect'],
        rows: [
          ['Clear Skies', '+1 Perception / WIS outdoors'],
          ['Rain / Storm', 'Sound masking (+1 Stealth), reduced visibility'],
          ['Fog', 'Great for infiltration, higher ambush risk'],
          ['Heatwave / Snow / Ash', 'Higher stamina drain on long marches'],
        ],
      },
      {
        type: 'heading',
        id: 'storyteller-eventos',
        level: 2,
        text: 'AI Storyteller — Mandatory Chat Dilemmas',
      },
      {
        type: 'paragraph',
        text: 'Inspired by RimWorld and Frostpunk, the Event Director reads pacing, tension, day transitions, and recent decisions to trigger live dilemmas directly in chat (crises, encounters, rare windfalls, or base incidents).',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Mandatory Choice',
        body: 'When a World Event hits the chat, the input bar locks until you resolve one of its 3 choices — ensuring real world reactivity. Adjust Storyteller frequency (Calm, Balanced, Chaotic) in Settings or trigger one manually from the left rail.',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Radio & Rumors',
        body: 'Open the Radio icon on the left rail to catch broadcasts, tavern rumors, or city feeds. Any rumor can be converted into an active quest lead in 1 click.',
      },
    ],
  },
  {
    id: 'hybrid-atlas',
    categoryId: 'world-atlas',
    title: 'Hybrid Cartographic Atlas (Real GPS, Procedural & Obsidian)',
    shortTitle: 'Atlas & Maps',
    summary:
      'Use real satellite GPS maps for Earth stories, procedural terrain with AI cartography for fictional worlds, and the Obsidian Graph for huge campaigns.',
    readMinutes: 4,
    badge: 'reference',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['map', 'atlas', 'gps', 'leaflet', 'satellite', 'miami', 'obsidian', 'graph', 'procedural'],
    blocks: [
      {
        type: 'paragraph',
        text: 'MYTHOS’s Atlas scales smoothly from tiny villages to 100+ discovered locations, switching between 3 built-in visual engines:',
      },
      {
        type: 'cardGrid',
        columns: 3,
        cards: [
          {
            title: 'Real GPS Map (Leaflet)',
            subtitle: 'Real-Earth campaigns',
            body: 'Renders free interactive street, dark tactical, and satellite layers with real GPS pins and spiral anti-overlap clustering.',
            accent: '#4ade80',
          },
          {
            title: 'Procedural Terrain + AI Art',
            subtitle: 'Fictional realms',
            body: 'Generates seeded continents and contour lines plus an optional top-down cartographic painting via Nano Banana Pro.',
            accent: '#fbbf24',
          },
          {
            title: 'Obsidian Force Graph',
            subtitle: 'Infinite scale',
            body: 'Physics-based graph grouping locations into regional hubs. Supports cursor zoom, node dragging, and neighbor highlighting.',
            accent: '#38bdf8',
          },
        ],
      },
      {
        type: 'heading',
        id: 'sincronizar-e-limpar-atlas',
        level: 2,
        text: 'GPS Sync (AI), Search & Pin Cleanup',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'GPS Sync (AI):', text: 'Click Sync GPS in the Atlas header to let the AI cluster discovered places by district and assign accurate GPS coordinates in batch.' },
          { lead: 'Search & Filters:', text: 'Filter immediately by name, region, or category (City, Safe House, Trade, Dungeon, Secret, Wilds).' },
          { lead: 'Remove duplicates:', text: 'Select any non-current pin and click Remove in the footer to prune redundant sub-rooms or duplicate markers.' },
          { lead: 'Outposts:', text: 'Locations claimed by your Organization display a golden ⚑ Outpost badge directly in the Atlas inspector.' },
        ],
      },
    ],
  },
  {
    id: 'guild-faction-ops',
    categoryId: 'organization-ai',
    title: 'Guild, Mercenaries, Divisions & Squads',
    shortTitle: 'Guild & Squads',
    summary:
      'Found your organization, assign base divisions, hire mercenaries, dispatch squads at the War Table, and hold outposts.',
    readMinutes: 5,
    badge: 'reference',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['guild', 'faction', 'mercenaries', 'squads', 'divisions', 'war table', 'outposts', 'diplomacy', 'heat', 'morale'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Open the crown icon on the left sidebar to found your Organization (automatically themed to your world: Guild, Settlement, Syndicate, Mercenary Company, Militia, or Convoy).',
      },
      {
        type: 'heading',
        id: 'arquetipos-organizacao',
        level: 2,
        text: 'The 6 Archetypes & Passive Bonuses',
      },
      {
        type: 'table',
        headers: ['Archetype', 'Core Bonus'],
        rows: [
          ['Mercenary Company', '+25% contract payout · +2 on Raids & Escorts'],
          ['Survivor Community', '-25% food consumption · +10 starting Morale · faster healing'],
          ['Adventurers Guild', '+30% Renown from ops · +2 on Scavenging & Exploration'],
          ['Underground Syndicate', '-35% Heat gain · +2 on Espionage'],
          ['Tactical Militia Force', '+12 Base Defense · outpost garrisons count double'],
          ['Merchant Convoy', 'Vehicles speed ops by 45% · +20% trade income'],
        ],
      },
      {
        type: 'heading',
        id: 'divisoes-e-manutencao',
        level: 2,
        text: 'Base Divisions & Daily Upkeep',
      },
      {
        type: 'table',
        headers: ['Division', 'D&D Stats', 'Yield / Effect'],
        rows: [
          ['Vanguard & Security', 'STR / CON', 'Boosts Base Defense and produces Ammo at high tiers'],
          ['Intel & Recon', 'WIS / INT', 'Lowers Heat daily and boosts Espionage ops'],
          ['Logistics & Workshop', 'INT / DEX', 'Produces Materials and Fuel every day'],
          ['Infirmary & Support', 'WIS / INT', 'Speeds injury recovery and crafts Medicine'],
          ['Diplomacy & Trade', 'CHA / WIS', 'Generates daily income and strengthens faction accords'],
        ],
      },
      {
        type: 'heading',
        id: 'war-table-operacoes',
        level: 2,
        text: 'War Table: Delegate vs. Play in Chat',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Dispatch Squad (1–3 members + Vehicle):', text: 'Preview exact success odds (%) before sending. Turns pass while you play your own scene; when ready, click Open Report to roll the d20 and read the narrated debrief.' },
          { lead: 'Take Personal Command:', text: 'Any contract or rescue mission can be claimed in 1 click to play out personally in the main narrative.' },
          { lead: 'Injuries & Rescues:', text: 'Critical failures on dangerous ops may injure members or get them captured — generating a Rescue mission instead of unfair off-screen permadeath.' },
          { lead: 'Outposts & Diplomacy:', text: 'Claim Atlas locations for passive daily yields and sign treaties (Non-Aggression, Trade Pact, Alliance, or War) with rival factions.' },
        ],
      },
    ],
  },
  {
    id: 'ai-memory-mobile-pwa',
    categoryId: 'organization-ai',
    title: 'AI Memory, Voice Narration (TTS), Mobile PWA & Saves',
    shortTitle: 'AI Memory, Voice & Mobile',
    summary:
      'Pin canonical facts in AI memory, listen to multi-voice narration, install on Android/iOS as a PWA, and back up your saves.',
    readMinutes: 4,
    badge: 'pro-tip',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['memory', 'pinned facts', 'tts', 'voice', 'audio', 'android', 'ios', 'mobile', 'pwa', 'save', 'json', 'backup'],
    blocks: [
      {
        type: 'heading',
        id: 'memoria-da-ia',
        level: 2,
        text: 'Managing Permanent AI Memory',
      },
      {
        type: 'paragraph',
        text: 'MYTHOS uses a 3-tier memory stack: automatic chapter summaries every 5 turns, arc compression every 10 chapters, and Pinned Canon Facts (managed manually inside the Memory tab on the right panel).',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Golden rule for long campaigns',
        body: 'Whenever you establish a key world rule, promise, or character trait the AI must never forget, pin a concise line in Canon Facts. Pinned facts override older turn context.',
      },
      {
        type: 'heading',
        id: 'mobile-android-ios',
        level: 2,
        text: 'Mobile Experience (Android & iOS) & PWA Install',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Fullscreen Reading (~82% viewport):', text: 'On phones, the 4 choices tuck into a native Bottom Sheet — tap the Choices (4) pill at the bottom bar whenever you are ready to pick.' },
          { lead: 'Install on Android (Chrome):', text: 'Open the browser ⋮ menu and tap "Install app" or "Add to Home screen".' },
          { lead: 'Install on iPhone (Safari):', text: 'Tap Share and select "Add to Home Screen" — MYTHOS launches fullscreen respecting the Dynamic Island and Home bar.' },
        ],
      },
      {
        type: 'heading',
        id: 'voz-e-saves',
        level: 2,
        text: 'Voice Narration (TTS) & Campaign Backups',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Listen to Scene:', text: 'Click Listen on any scene card to hear narration powered by Gemini 3.8 Flash TTS (with separate narrator and character voices).' },
          { lead: 'Save Slots & JSON Export:', text: 'All campaigns auto-save locally in IndexedDB. Open Save Slots to create named checkpoints or export a .json archive to transfer campaigns between desktop and phone.' },
        ],
      },
    ],
  },
];

export const DOC_ARTICLES_FR: DocArticle[] = [
  {
    id: 'overview',
    categoryId: 'getting-started',
    title: 'Aperçu de MYTHOS',
    shortTitle: 'Aperçu',
    summary:
      'Découvrez comment le moteur narratif de MYTHOS allie écriture littéraire par IA et mécaniques déterministes de jeu de rôle sur table.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['intro', 'aperçu', 'architecture', 'jdr', 'gemini', 'démo'],
    futureTourId: 'tour_overview',
    blocks: [
      {
        type: 'paragraph',
        text: 'MYTHOS est un JDR narratif sandbox guidé par intelligence artificielle où chaque choix modifie durablement votre fiche, vos liens, l’horloge du monde, la carte et même une guilde ou faction sous vos ordres.',
      },
      {
        type: 'heading',
        id: 'pilares-do-motor',
        level: 2,
        text: 'Les 4 Piliers du Moteur MYTHOS',
      },
      {
        type: 'cardGrid',
        columns: 2,
        cards: [
          {
            title: 'Co-écriture Collaborative',
            subtitle: 'Hiérarchie de Vérité',
            body: 'Vos messages récents et faits épinglés priment sur la prémisse initiale. Faites évoluer le genre, le ton et la chronologie à tout moment.',
            accent: '#a3e635',
          },
          {
            title: 'Règles Déterministes BG3 / D&D 5.2',
            subtitle: 'Dés & Niveau 1–20',
            body: 'Jets d20, modificateurs de caractéristiques, duels physiques opposés et progression de niveau sont calculés par le code — l’IA narre fidèlement le résultat réel.',
            accent: '#fbbf24',
          },
          {
            title: 'Monde Vivant & Storyteller',
            subtitle: 'Horloge, Météo & Événements',
            body: 'Le monde progresse en heures, jours et météo, déclenchant bulletins radio et dilemmes obligatoires aux conséquences tangibles.',
            accent: '#38bdf8',
          },
          {
            title: 'Atlas Hybride & Faction',
            subtitle: 'GPS Réel, Obsidian & Escouades',
            body: 'Explorez des lieux réels sur carte GPS (Leaflet), des terrains procéduraux ou un graphe Obsidian, revendiquez des avant-postes et envoyez des escouades.',
            accent: '#c084fc',
          },
        ],
      },
      {
        type: 'heading',
        id: 'gemini-vs-demo',
        level: 2,
        text: 'Mode Gemini IA vs Mode Démo Local',
      },
      {
        type: 'table',
        headers: ['Fonctionnalité', 'Gemini IA Connecté', 'Mode Démo Local'],
        rows: [
          ['Narration & Dialogues', 'Gemini 3.8 Flash / 4 Argon avec scènes dynamiques et bulles par personnage', 'Moteur procédural hors ligne de démonstration'],
          ['Illustrations & Carte IA', 'Nano Banana 2.1 (scènes 16:9) et Nano Banana Pro (portraits 1:1 et cartes)', 'Illustrations SVG procédurales locales'],
          ['Voix Narrative (TTS)', 'Gemini 3.8 Flash TTS alternant Narrateur et Personnages', 'Synthèse vocale native du navigateur'],
          ['Atlas GPS & Guilde', 'Géocodage IA en lot, candidats et rapports tactiques narrés', 'Préréglages locaux et générateurs hors ligne'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Où configurer votre clé IA',
        body: 'Cliquez sur l’icône d’engrenage (Paramètres) ou sur le badge IA/Démo en haut à droite pour saisir votre clé API Gemini ou basculer entre Gemini 3.8 Flash et Gemini 4 Argon.',
      },
    ],
  },
  {
    id: 'quickstart',
    categoryId: 'getting-started',
    title: 'Démarrage Rapide : Votre Première Chronique',
    shortTitle: 'Démarrage Rapide',
    summary:
      'Comparez les 3 façons de lancer une campagne et maîtrisez le déroulement d’un tour en moins d’une minute.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['commencer', 'histoire libre', 'forge', 'session zéro', 'tutoriel'],
    futureTourId: 'tour_quickstart',
    blocks: [
      {
        type: 'heading',
        id: 'modos-de-inicio',
        level: 2,
        text: 'Choisir comment débuter depuis l’Accueil',
      },
      {
        type: 'cardGrid',
        columns: 3,
        cards: [
          {
            title: 'Histoire Libre (Session Zéro)',
            subtitle: 'Recommandé · Sans limites',
            body: 'Démarre sur une toile vierge façon conversation ouverte. Décrivez l’univers, l’époque et votre héros dès le premier message.',
            accent: '#a3e635',
          },
          {
            title: 'Forger un Nouveau Monde',
            subtitle: 'Assistant guidé',
            body: 'Configurez genre, thème visuel, lois du monde, factions et protagoniste détaillé — ou laissez l’Architecte IA tout créer depuis une phrase.',
            accent: '#38bdf8',
          },
          {
            title: 'Démo Instantanée',
            subtitle: 'Essai en 1 clic',
            body: 'Ouvre immédiatement « Les Cendres de Larion » avec prologue, fiche, objets et choix prêts à tester.',
            accent: '#fbbf24',
          },
        ],
      },
      {
        type: 'heading',
        id: 'anatomia-de-um-turno',
        level: 2,
        text: 'Anatomie d’un Tour Complet',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Lisez la scène en dialogue ou en roman',
            detail: 'Les scènes alternent blocs atmosphériques, bulles de PNJ avec portrait/émotion et cartes de messages. Passez en prose classique dans les Paramètres.',
          },
          {
            title: 'Choisissez une action ou écrivez librement',
            detail: 'Chaque tour propose 4 choix tactiques indiquant la caractéristique (ex. CHA +1) et si un d20 est requis. Modifiez tout choix au crayon ou rédigez le vôtre.',
          },
          {
            title: 'Suivez le jet d20 (en cas de risque)',
            detail: 'Les dialogues courants passent sans jet. Les actions risquées ouvrent le d20 animé — en cas d’échec, dépensez 1 Inspiration Héroïque pour relancer.',
          },
          {
            title: 'Faites évoluer le monde via les tiroirs',
            detail: 'XP, objets, nouveaux lieux, affinités et horloge se mettent à jour automatiquement. La barre gauche donne accès à l’Inventaire, Liens, Guilde, Établi, Radio et Atlas.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Contrôles de correction rapide',
        body: 'Sous la dernière réponse de l’IA figurent toujours Annuler 1 Tour et Régénérer la Scène pour explorer une alternative sans rien perdre.',
      },
    ],
  },
  {
    id: 'command-modes',
    categoryId: 'getting-started',
    title: 'Modes de Commande : Agir, Parler & Diriger',
    shortTitle: 'Agir, Parler & Diriger',
    summary:
      'Maîtrisez les 3 modes de la barre d’action et utilisez nos modèles prêts à copier pour co-diriger vos scènes.',
    readMinutes: 4,
    badge: 'pro-tip',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['agir', 'parler', 'diriger', 'prompt', 'co-auteur', 'modèles', 'dialogue'],
    futureTourId: 'tour_command_modes',
    blocks: [
      {
        type: 'paragraph',
        text: 'La barre inférieure offre 3 modes distincts pour indiquer à l’IA si vous agissez physiquement, parlez à voix haute ou orientez l’intrigue en tant que co-auteur.',
      },
      {
        type: 'table',
        headers: ['Mode', 'Quand l’utiliser', 'Jet d20 ?', 'Rendu dans le chat'],
        rows: [
          ['Agir', 'Explorer, enquêter, combattre, conduire, fabriquer ou utiliser un objet', 'Automatique (si risque réel)', 'Bloc d’action du protagoniste'],
          ['Parler', 'Discuter à voix haute avec les personnages présents', 'Seulement en persuasion, bluff ou intimidation ardue', 'Bulle de dialogue à droite avec avatar'],
          ['Diriger', 'Ajuster la chronologie, introduire un PNJ ou poser une règle de scène', 'Jamais (obéi à 100 %)', 'Bandeau mis en avant Direction d’Auteur'],
        ],
      },
      {
        type: 'heading',
        id: 'receitas-de-prompt',
        level: 2,
        text: 'Modèles de Commandes Prêts à Copier',
      },
      {
        type: 'promptExample',
        mode: 'direct',
        label: 'Fixer la chronologie et présenter une alliée avec biométrie',
        prompt:
          'L’histoire débute 7 jours avant l’épidémie à Miami, alors que la ville fonctionne encore normalement. Fais entrer ma voisine Vivian (1m90, carrure athlétique, ancienne lutteuse, protectrice et compétitive) frappant à ma porte avec du café.',
        explanation:
          'En mode Diriger, l’IA intègre chaque détail comme canon immédiat et crée la fiche de Vivian sans précipiter les menaces.',
      },
      {
        type: 'promptExample',
        mode: 'say',
        label: 'Dialogue ciblé envers un PNJ précis',
        prompt:
          'À Vivian : Avant de partir vers Krome Avenue, révisons notre plan de ravitaillement et convenons d’un signal radio d’urgence.',
        explanation:
          'Préfixer par « À Nom : » affiche une bulle ciblée et favorise une réponse directe avec réaction d’approbation.',
      },
      {
        type: 'promptExample',
        mode: 'act',
        label: 'Action tactique mêlant intelligence et décor',
        prompt:
          'J’utilise l’élan de mon adversaire contre lui, recule d’un pas pour briser sa prise et tente de l’immobiliser par technique plutôt que par force brute.',
        explanation:
          'Décrire votre approche aide le moteur à déduire la bonne caractéristique (DEX/INT/FOR) et produit une narration cohérente.',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Politique manuelle des dés (d20)',
        body: 'À côté du sélecteur de mode, touchez le badge de dé pour alterner entre d20 Automatique, Forcer le Jet et Sans Dés (Narratif).',
      },
    ],
  },
  {
    id: 'bg3-attributes',
    categoryId: 'rpg-rules',
    title: 'D&D 5e (2024) : Classes, Espèces, Attributs & Progression',
    shortTitle: 'Fiche D&D 5.2 (1–20)',
    summary:
      'Référence officielle D&D 5e Révisée (2024 / SRD 5.2) : 12 Classes, 9 Espèces, 10 Historiques (+2/+1 + Don d’Origine), 6 Attributs, 18 Compétences et XP jusqu’au Niveau 20.',
    readMinutes: 6,
    badge: 'reference',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['dnd', 'd&d', '5.2', '2024', 'srd', 'classes', 'espèces', 'historiques', 'force', 'dextérité', 'constitution', 'intelligence', 'sagesse', 'charisme', 'niveau', 'xp'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Depuis MYTHOS 12.0, chaque nouvelle campagne utilise les règles officielles Dungeons & Dragons 5e Révisée (2024 · SRD 5.2 CC-BY-4.0) avec vocabulaire thématique automatique (Fantaisie, Cyberpunk, Mystère Noir, Zombies, Post-Apocalyptique).',
      },
      {
        type: 'heading',
        id: 'criacao-2-camadas',
        level: 2,
        text: 'Création de Personnage 2024 (12 Classes · 9 Espèces · 10 Historiques)',
      },
      {
        type: 'bulletList',
        items: [
          { lead: '12 Classes Officielles :', text: 'Barbare (d12), Barde (d8), Clerc (d8), Druide (d8), Guerrier (d10), Moine (d8), Paladin (d10), Rôdeur (d10), Roublard (d8), Ensorceleur (d6), Occultiste (d8) et Magicien (d6).' },
          { lead: '9 Espèces D&D 5.2 :', text: 'Humain, Elfe, Nain, Halfelin, Orc, Drakéide, Gnome, Goliath et Tieffelin — chacune avec Vitesse, Vision dans le noir et traits actifs.' },
          { lead: 'Historiques 2024 :', text: 'En D&D 2024, les bonus initiaux (+2 et +1) et le Don d’Origine viennent de l’Historique, sans contraindre votre Espèce.' },
          { lead: '3 Méthodes d’Attributs :', text: 'Achat de Points (27 pts), Répartition Standard (15/14/13/12/10/8) ou Jets 4d6.' },
        ],
      },
      {
        type: 'heading',
        id: 'tabela-escala-atributos',
        level: 2,
        text: 'Échelle des Attributs (1–20, Plafond 30 avec Don Épique)',
      },
      {
        type: 'table',
        caption: 'Formule officielle du modificateur : floor((Valeur - 10) / 2)',
        headers: ['Score', 'Mod.', 'Signification Narrative & Mécanique'],
        rows: [
          ['8 – 9', '-1', 'Sous la moyenne ; vulnérabilité notable'],
          ['10 – 11', '+0', 'Citoyen ordinaire sans entraînement spécialisé'],
          ['12 – 13', '+1', 'Praticien entraîné ou solide condition physique'],
          ['14 – 15', '+2', 'Professionnel aguerri'],
          ['16 – 17', '+3', 'Spécialiste d’élite ou vétéran'],
          ['18 – 19', '+4', 'Sommet humain extraordinaire'],
          ['20', '+5', 'Plafond naturel des attributs (ASI / Dons Généraux)'],
          ['21 – 30', '+5 à +10', 'Atteignable au Niv. 19 via Don Épique (Epic Boon) ou reliques'],
        ],
      },
      {
        type: 'heading',
        id: 'progressao-nivel-20',
        level: 2,
        text: 'Progression Officielle D&D 5.2 (XP, Maîtrise, Sous-classe, ASI & Don Épique)',
      },
      {
        type: 'table',
        headers: ['Palier de Niveau', 'Bonus Maîtrise', 'XP Cumulé', 'Déblocage Officiel 2024'],
        rows: [
          ['Niveau 1 – 2', '+2', '0 → 300 XP', 'Équipement, Maîtrises d’Arme, Sorts (Paladin/Rôdeur incantent dès le Niv.1 !)'],
          ['Niveau 3', '+2', '900 XP', 'Choix de Sous-classe officielle (Champion, Évocateur, Domaine de la Vie, Voleur)'],
          ['Niveau 4 / 8 / 12 / 16', '+2 → +5', '2 700 → 195 000 XP', 'ASI (+2 pts d’attribut) OU Don Général (+1 attribut + passif)'],
          ['Niveau 5', '+3', '6 500 XP', 'Attaque Supplémentaire, Sorts mineurs à 2 dés et Sorts de 3e niveau'],
          ['Niveau 19 – 20', '+6', '305 000 → 355 000 XP', 'Don Épique (plafond 30) et apogée légendaire'],
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Anciennes Campagnes (Mode Hérité + Migration en 1 Clic)',
        body: 'Les sauvegardes d’avant MYTHOS 12.0 fonctionnent sans perte en mode Hérité. Vous pouvez à tout moment cliquer sur « Migrer vers D&D 5.2 » dans la Fiche avec sauvegarde automatique.',
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Licence Ouverte SRD 5.2 (Creative Commons CC-BY-4.0)',
        body: SRD_52_ATTRIBUTION_NOTICE,
      },
    ],
  },
  {
    id: 'dice-contests',
    categoryId: 'rpg-rules',
    title: 'Tests d20, 18 Compétences, Sauvegardes & Inspiration Héroïque',
    shortTitle: 'd20, Compétences & Sauv.',
    summary:
      'Fonctionnement des 3 jets d20 officiels (Compétence, Sauvegarde, Attaque vs CA), échelle DD 5–30, Perception Passive et Inspiration binaire.',
    readMinutes: 5,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['d20', 'compétences', 'sauvegarde', 'avantage', 'désavantage', 'inspiration', 'dd', 'critique', 'perception passive'],
    blocks: [
      {
        type: 'heading',
        id: 'tres-testes-d20',
        level: 2,
        text: 'Les 3 Tests d20 Officiels de D&D 5.2',
      },
      {
        type: 'bulletList',
        items: [
          { lead: '1. Test de Caractéristique / Compétence :', text: '1d20 + Modificateur + Bonus de Maîtrise (ou 2×BM avec Expertise) − (2 × Épuisement) vs Degré de Difficulté (DD).' },
          { lead: '2. Jet de Sauvegarde :', text: 'Lancé en réaction aux pièges, poisons, explosions ou sorts de zone (FOR, DEX, CON, INT, SAG, CHA).' },
          { lead: '3. Jet d’Attaque (vs CA) :', text: '1d20 + Mod. d’Attaque + BM vs Classe d’Armure (CA). Un 20 naturel inflige un Coup Critique (double TOUS les dés de dégâts !) ; un 1 rate toujours.' },
        ],
      },
      {
        type: 'heading',
        id: 'escada-cd-oficial',
        level: 2,
        text: 'Échelle Officielle de Degré de Difficulté (DD 5–30)',
      },
      {
        type: 'table',
        headers: ['DD', 'Difficulté', 'Exemple Pratique'],
        rows: [
          ['5', 'Très Facile', 'Grimper à une corde à nœuds, entendre un cri proche'],
          ['10', 'Facile', 'Suivre des traces dans la boue, convaincre un garde amical'],
          ['15', 'Moyen', 'Crocheter une serrure renforcée, repérer une embuscade'],
          ['20', 'Difficile', 'Déchiffrer un code sous le feu, franchir un gouffre'],
          ['25', 'Très Difficile', 'Tromper un inquisiteur chevronné, désamorcer un piège arcanique'],
          ['30', 'Quasi Impossible', 'Exploit légendaire réservé aux maîtres avec Expertise'],
        ],
      },
      {
        type: 'heading',
        id: 'vantagem-e-inspiracao',
        level: 2,
        text: 'Avantage, Perception Passive & Inspiration Héroïque (2024)',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Avantage / Désavantage (2×d20) :', text: 'Lance deux d20 et conserve le plus haut (Avantage) ou le plus bas (Désavantage). Si les deux s’appliquent, ils s’annulent en 1×d20 normal.' },
          { lead: 'Perception Passive (10 + Perception) :', text: 'Affichée sur votre Fiche. L’IA la consulte pour révéler indices et embuscades sans jet demandé.' },
          { lead: 'Inspiration Héroïque (★ Binaire 0/1) :', text: 'En D&D 2024, vous conservez au plus 1 Inspiration Héroïque (les Humains en gagnent 1 après chaque Repos Long !). Dépensez-la pour relancer un mauvais d20.' },
        ],
      },
    ],
  },
  {
    id: 'vigor-tension-rest',
    categoryId: 'rpg-rules',
    title: 'Points de Vie (PV), États, Mort & Repos 2024',
    shortTitle: 'PV, États & Repos',
    summary:
      'PV réels par Dé de Vie, PV Temporaires, 14 États officiels, Épuisement 2024 (−2/niveau), Jets contre la Mort et Repos Court/Long.',
    readMinutes: 5,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['pv', 'vigueur', 'pv temporaires', 'états', 'épuisement', 'mort', 'repos court', 'repos long', 'dés de vie'],
    blocks: [
      {
        type: 'cardGrid',
        columns: 2,
        cards: [
          {
            title: 'Points de Vie (PV) & PV Temp.',
            subtitle: 'Dé de Vie de Classe + mod. CON',
            body: 'Au Niv. 1 vous commencez avec le maximum de votre Dé de Vie + CON. Les PV Temporaires absorbent les dégâts en premier sans se cumuler.',
            accent: '#4ade80',
          },
          {
            title: 'Jets contre la Mort (0 PV)',
            subtitle: '3 Succès stabilisent · 3 Échecs fatal',
            body: 'À 0 PV, lancez 1d20 pur (DD 10) : 20 naturel vous relève avec 1 PV ; 1 naturel compte pour 2 échecs. Vos alliés debout dans l’Arène peuvent vous secourir !',
            accent: '#f87171',
          },
        ],
      },
      {
        type: 'heading',
        id: 'condicoes-e-exaustao',
        level: 2,
        text: '14 États Officiels & Épuisement 2024',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'États appliqués en Combat et Récit :', text: 'Aveuglé, Charmé, Assourdi, Effrayé, Agrippé, Neutralisé, Invisible, Paralysé, Pétrifié, Empoisonné, À terre, Entravé, Étourdi et Inconscient.' },
          { lead: 'Épuisement D&D 2024 (Niveaux 0 à 6) :', text: 'Chaque niveau inflige −2 cumulatif à TOUS les jets d20 et −1,5 m de vitesse. Chaque Repos Long retire 1 niveau.' },
        ],
      },
      {
        type: 'heading',
        id: 'descanso-curto-longo',
        level: 2,
        text: 'Repos Court (1h) vs Repos Long (8h) — Règles 2024',
      },
      {
        type: 'table',
        headers: ['Type', 'Durée', 'Ce qui récupère (D&D 2024)', 'Ressources spéciales'],
        rows: [
          ['Repos Court', '1 heure (limité par Dés de Vie)', 'Dépensez 0 à N Dés de Vie (dX + CON) pour soigner les PV', 'Restaure Second Souffle, Sursaut d’Activité, Concentration (Ki) et Sorts de Pacte'],
          ['Repos Long', '8 heures (jusqu’à l’aube)', 'Restaure 100 % des PV, 100 % des Dés de Vie (règle 2024 !), Emplacements et −1 Épuisement', 'Humain gagne Inspiration Héroïque ; alliés soignés à 100 % ; bilan quotidien de Guilde'],
        ],
      },
    ],
  },
  {
    id: 'arena-dnd52',
    categoryId: 'rpg-rules',
    title: 'Arène Tactique Symphony of War (Combat D&D 5.2)',
    shortTitle: 'Arène Tactique D&D 5.2',
    summary:
      'Guide complet du combat tactique : Initiative, Économie d’Actions (Action / Bonus / Réaction / Mouvement Libre), 8 Maîtrises d’Arme, Sorts et Potions Bonus.',
    readMinutes: 5,
    badge: 'essential',
    updatedVersion: 'MYTHOS 12.0',
    keywords: ['arène', 'combat', 'symphony of war', 'initiative', 'maîtrise', 'action bonus', 'réaction', 'bouclier', 'concentration', 'sorts', 'ca'],
    blocks: [
      {
        type: 'paragraph',
        text: 'L’Arène de Combat associe des formations pixel art en 3 colonnes (Arrière · Centre · Avant) inspirées de Symphony of War à un moteur D&D 5e Révisée instantané. À l’issue du duel, l’IA narre tout le climax en un tour épique.',
      },
      {
        type: 'heading',
        id: 'economia-acoes-2024',
        level: 2,
        text: 'Économie de Tour en 1 Coup d’Œil (4 Indicateurs)',
      },
      {
        type: 'cardGrid',
        columns: 2,
        cards: [
          {
            title: 'Mouvement Libre (Colonnes)',
            subtitle: '1×/tour — ne termine PAS le tour',
            body: 'Cliquez directement sur une colonne vide (ARR / CEN / AVA) avant d’agir. Attention : quitter l’Avant-garde au corps à corps déclenche une Attaque d’Opportunité !',
            accent: '#38bdf8',
          },
          {
            title: 'Action Bonus (2024)',
            subtitle: 'Potions, Rage, Second Souffle, Mot de Guérison',
            body: 'En D&D 2024, boire une Potion de Soin (2d4+2 PV) ne coûte qu’une Action Bonus ! Soignez-vous et attaquez durant le même tour.',
            accent: '#4ade80',
          },
          {
            title: 'Action Principale (Termine le tour)',
            subtitle: 'Attaquer, Lancer un sort, Esquiver ou Manœuvre',
            body: 'Résout vos frappes contre la CA ennemie (avec Attaque Supplémentaire dès le Niv.5 et Maîtrise d’arme) ou active Esquiver.',
            accent: '#fbbf24',
          },
          {
            title: 'Réaction Pré-Armée (Sans pop-up)',
            subtitle: 'Bouclier (+5 CA) / Esquive Instinctive',
            body: 'Gardez la Réaction activée : si un coup ennemi passe votre CA de 5 points ou moins, Bouclier se déclenche automatiquement !',
            accent: '#c084fc',
          },
        ],
      },
      {
        type: 'heading',
        id: 'oito-maestrias-arma',
        level: 2,
        text: 'Les 8 Maîtrises d’Arme Officielles (D&D 2024)',
      },
      {
        type: 'table',
        headers: ['Maîtrise', 'Effet Tactique dans l’Arène'],
        rows: [
          ['Sape (Sap)', 'Au toucher, inflige Désavantage à la prochaine attaque ennemie'],
          ['Ouverture (Vex)', 'En blessant, confère Avantage à votre prochaine frappe sur cette cible'],
          ['Poussée (Push)', 'Repousse la cible d’1 colonne (interrompt les boss !)'],
          ['Renversement (Topple)', 'Sauvegarde CON ou tombe À terre (Avantage au corps à corps !)'],
          ['Fente (Cleave)', '1×/tour au toucher, frappe un 2e ennemi dans la même colonne'],
          ['Éraflure (Graze)', 'Même en ratant la CA, inflige des dégâts égaux au modificateur'],
          ['Ralentissement (Slow)', 'Ralentit l’ennemi et réduit sa pression au tour suivant'],
          ['Vif (Nick)', 'Avec armes légères, effectue l’attaque bonus sans consommer l’Action Bonus'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Sorts, Concentration & Règle d’1 Emplacement par Tour',
        body: 'Les Sorts Mineurs sont illimités et progressent aux niveaux 5, 11 et 17. Les sorts à Concentration restent actifs jusqu’à un nouveau sort à concentration ou un échec au jet de CON en subissant des dégâts.',
      },
    ],
  },
  {
    id: 'protagonist-biometrics',
    categoryId: 'characters',
    title: 'Fiche du Protagoniste & Biométrie',
    shortTitle: 'Protagoniste & Biométrie',
    summary:
      'Modifiez nom, âge, taille, carrure, apparence et attributs directement sur votre profil afin que l’IA respecte votre identité.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['éditer protagoniste', 'nom', 'taille', 'biométrie', 'physique', 'portrait', 'fiche'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Toutes vos données — y compris la biométrie comme la taille et la carrure — sont transmises directement au narrateur IA et au moteur physique.',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Ouvrez l’édition rapide du Protagoniste',
            detail: 'Dans le panneau droit (Fiche & Monde), cliquez sur Éditer le Profil à côté de votre nom ou ouvrez l’onglet Fiche dans l’Inventaire.',
          },
          {
            title: 'Ajustez nom, métier et biométrie',
            detail: 'Définissez nom, âge, taille, carrure et apparence. La mémoire de l’IA est synchronisée instantanément.',
          },
          {
            title: 'Répartissez les attributs et générez un portrait',
            detail: 'Aux paliers ASI (4, 8, 12, 16, 20), distribuez vos points et générez un nouveau portrait reflétant votre équipement.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Pourquoi la taille et le physique comptent ?',
        body: 'Le système lit la taille et la carrure du héros comme des PNJ pour calculer l’avantage physique au corps à corps et guider des descriptions cohérentes.',
      },
    ],
  },
  {
    id: 'companions-bonds',
    categoryId: 'characters',
    title: 'Compagnons, Groupe Actif & Romance',
    shortTitle: 'Compagnons & Liens',
    summary:
      'Tissez amitiés, rivalités et romances façon BG3, ajoutez des alliés au Groupe Actif pour obtenir l’Avantage aux dés et offrez des cadeaux.',
    readMinutes: 4,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['pnj', 'compagnons', 'groupe actif', 'affinité', 'romance', 'cadeau', 'approbation'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Chaque personnage marquant possède une fiche complète dans Liens (icône cœur à gauche) avec biométrie, 6 attributs, goûts, aversions, humeur et Journal de Liens.',
      },
      {
        type: 'heading',
        id: 'niveis-de-vinculo',
        level: 2,
        text: 'Échelle d’Affinité (-100 à +100)',
      },
      {
        type: 'table',
        headers: ['Plage d’Affinité', 'Niveau de Lien', 'Effet Narratif'],
        rows: [
          ['-100 à -45', 'Ennemi / Rival', 'Hostilité active, sabotages et affrontements'],
          ['-44 à +14', 'Inconnu / Connaissance', 'Relation formelle, prudente ou professionnelle'],
          ['+15 à +54', 'Ami / Allié', 'Confiance établie ; peut rejoindre le Groupe Actif ou la Guilde'],
          ['+55 à +100', 'Intime / Romance / Partenaire', 'Loyauté profonde, scènes intimes et bonus de Moral'],
        ],
      },
      {
        type: 'heading',
        id: 'acoes-com-companheiros',
        level: 2,
        text: 'Interactions Directes dans le Panneau Liens',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Groupe Actif (jusqu’à 3 compagnons) :', text: 'Vos alliés commentent vos décisions et confèrent l’Avantage (2×d20) dans leur spécialité.' },
          { lead: 'Offrir des Objets :', text: 'Offrez un objet du sac à un PNJ ; s’il correspond à ses Goûts, le gain d’affinité est décuplé.' },
          { lead: 'Éditer Fiche & Portrait IA :', text: 'Modifiez morphologie, équipement ou personnalité de tout PNJ et générez des portraits uniques.' },
        ],
      },
    ],
  },
  {
    id: 'inventory-garage',
    categoryId: 'base-economy',
    title: 'Inventaire à 3 Couches & Garage',
    shortTitle: 'Inventaire & Garage',
    summary:
      'Séparez ce que vous portez sur vous (Sac), ce que vous entreposez au Refuge (Dépôt) et votre flotte au Garage.',
    readMinutes: 3,
    badge: 'essential',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['inventaire', 'sac', 'base', 'véhicule', 'garage', 'équiper', 'rareté'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Pour garder du réalisme sans encombrer votre sac à dos, MYTHOS répartit automatiquement vos biens sur 3 emplacements — déplaçables en 1 clic.',
      },
      {
        type: 'cardGrid',
        columns: 3,
        cards: [
          {
            title: 'Sac (Sur Soi)',
            subtitle: 'Usage immédiat en scène',
            body: 'Armes, outils portatifs, clés, consommables et objets équipés sur les 6 emplacements.',
            accent: '#a3e635',
          },
          {
            title: 'Dépôt de Base',
            subtitle: 'Charges lourdes & réserves',
            body: 'Générateurs, caisses et pièces stockés en sécurité dans votre Refuge.',
            accent: '#c084fc',
          },
          {
            title: 'Garage & Coffres',
            subtitle: 'Flotte de véhicules',
            body: 'Voitures, camions, bateaux ou montures avec jauges Carburant (%) et État (%). Accélèrent les escouades !',
            accent: '#fb923c',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Bouton Auto-Organiser',
        body: 'Dans l’Inventaire, Auto-Organiser détecte automatiquement les charges lourdes ou véhicules restés dans votre Sac et les range au Dépôt ou Garage.',
      },
    ],
  },
  {
    id: 'base-workbench',
    categoryId: 'base-economy',
    title: 'Plan de Base, Vivres & Établi',
    shortTitle: 'Base & Établi',
    summary:
      'Fortifiez votre Refuge, gérez les 5 vivres stratégiques et utilisez l’Établi IA pour améliorer armes, outils et véhicules.',
    readMinutes: 3,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['base', 'refuge', 'plan', 'vivres', 'établi', 'artisanat', 'atelier'],
    blocks: [
      {
        type: 'heading',
        id: 'suprimentos-estrategicos',
        level: 2,
        text: 'Les 5 Ressources Stratégiques de la Base',
      },
      {
        type: 'table',
        headers: ['Ressource', 'Usage Principal'],
        rows: [
          ['Vivres / Rations', 'Entretien quotidien au Repos Long et Moral de la Guilde'],
          ['Carburant', 'Ravitailler les véhicules du Garage et lancer des convois'],
          ['Matériaux / Pièces', 'Artisanat à l’Établi, améliorations de Base et Avant-postes'],
          ['Médicaments', 'Soins des blessures, crises médicales et Infirmerie'],
          ['Munitions', 'Opérations armées, escortes et défense du périmètre'],
        ],
      },
      {
        type: 'heading',
        id: 'planta-e-bancada',
        level: 2,
        text: 'Installations de Base & Artisanat Sur Mesure',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Plan de Base :', text: 'Construisez Barricades (+Défense), Infirmerie, Zone d’Entraînement et Atelier.' },
          { lead: 'Établi d’Artisanat (IA) :', text: 'Sélectionnez tout objet ou véhicule, dépensez des Matériaux et décrivez la modification souhaitée pour obtenir une pièce améliorée.' },
        ],
      },
    ],
  },
  {
    id: 'living-world-events',
    categoryId: 'world-atlas',
    title: 'Horloge, Météo, Radio & Storyteller',
    shortTitle: 'Monde Vivant & Événements',
    summary:
      'Maîtrisez l’Horloge HH:MM, les modificateurs météo, la Radio des Rumeurs et les Événements Dynamiques obligatoires façon RimWorld.',
    readMinutes: 4,
    badge: 'mechanics',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['horloge', 'météo', 'pluie', 'radio', 'rumeurs', 'storyteller', 'événements', 'dilemme'],
    blocks: [
      {
        type: 'heading',
        id: 'relogio-e-clima',
        level: 2,
        text: 'Horloge Dynamique & Effets Météo',
      },
      {
        type: 'paragraph',
        text: 'Cliquez sur la pilule centrale en haut (Jour · Heure · Météo) pour régler l’avancée du temps (IA automatique, pas fixes ou manuel). La météo influence les jets :',
      },
      {
        type: 'table',
        headers: ['Météo', 'Effet Tactique'],
        rows: [
          ['Ciel Dégagé', '+1 Perception / SAG en extérieur'],
          ['Pluie / Orage', 'Masque les sons (+1 Discrétion), réduit la visibilité'],
          ['Brouillard', 'Idéal pour l’infiltration, risque d’embuscade accru'],
          ['Canicule / Neige / Cendres', 'Fatigue accrue lors des longs trajets'],
        ],
      },
      {
        type: 'heading',
        id: 'storyteller-eventos',
        level: 2,
        text: 'AI Storyteller — Dilemmes Obligatoires en Chat',
      },
      {
        type: 'paragraph',
        text: 'Inspiré de RimWorld et Frostpunk, le Directeur d’Événements analyse tension, rythme et décisions récentes pour déclencher des crises ou rencontres imprévues.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Décision Obligatoire',
        body: 'Lorsqu’un Événement Mondial apparaît, la saisie se verrouille jusqu’à ce que vous choisissiez l’une des 3 réponses proposées. Réglez la fréquence dans Paramètres.',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Radio & Rumeurs',
        body: 'Ouvrez l’icône Radio à gauche pour capter bulletins ou rumeurs locales et les transformer en piste d’aventure en 1 clic.',
      },
    ],
  },
  {
    id: 'hybrid-atlas',
    categoryId: 'world-atlas',
    title: 'Atlas Cartographique Hybride (GPS Réel, Procédural & Obsidian)',
    shortTitle: 'Atlas & Cartes',
    summary:
      'Utilisez de vraies cartes satellites GPS sur Terre, des terrains procéduraux illustrés par IA pour la fiction et le Graphe Obsidian pour 100+ lieux.',
    readMinutes: 4,
    badge: 'reference',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['carte', 'atlas', 'gps', 'leaflet', 'satellite', 'miami', 'obsidian', 'graphe', 'procédural'],
    blocks: [
      {
        type: 'paragraph',
        text: 'L’Atlas MYTHOS bascule aisément entre 3 moteurs visuels adaptés à votre campagne :',
      },
      {
        type: 'cardGrid',
        columns: 3,
        cards: [
          {
            title: 'Carte Réelle (GPS · Leaflet)',
            subtitle: 'Campagnes sur Terre',
            body: 'Couches Tactique Sombre, Satellite et Urbaine avec vraies coordonnées GPS et spirale anti-superposition.',
            accent: '#4ade80',
          },
          {
            title: 'Terrain Procédural + Art IA',
            subtitle: 'Mondes fictifs',
            body: 'Génère continents et courbes topographiques à partir d’une graine unique, avec illustration cartographique IA optionnelle.',
            accent: '#fbbf24',
          },
          {
            title: 'Graphe façon Obsidian',
            subtitle: 'Échelle infinie',
            body: 'Graphe physique regroupant les lieux par quartiers/régions, avec zoom curseur et mise en valeur des connexions.',
            accent: '#38bdf8',
          },
        ],
      },
      {
        type: 'heading',
        id: 'sincronizar-e-limpar-atlas',
        level: 2,
        text: 'Synchro GPS (IA), Recherche & Nettoyage',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Synchro GPS (IA) :', text: 'Regroupe les lieux découverts par quartier et attribue leurs coordonnées GPS en lot.' },
          { lead: 'Recherche & Filtres :', text: 'Filtrez instantanément par nom, région ou catégorie (Ville, Refuge, Commerce, Donjon, Secret, Terres).' },
          { lead: 'Supprimer les doublons :', text: 'Sélectionnez tout marqueur non actif et cliquez sur Supprimer dans l’inspecteur.' },
          { lead: 'Avant-postes :', text: 'Les secteurs revendiqués par votre Organisation affichent l’insigne doré ⚑ Avant-poste.' },
        ],
      },
    ],
  },
  {
    id: 'guild-faction-ops',
    categoryId: 'organization-ai',
    title: 'Guilde, Mercenaires, Divisions & Escouades',
    shortTitle: 'Guilde & Escouades',
    summary:
      'Fondez votre organisation, affectez vos divisions, recrutez des mercenaires, lancez des opérations à la War Table et tenez des avant-postes.',
    readMinutes: 5,
    badge: 'reference',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['guilde', 'faction', 'mercenaires', 'escouades', 'divisions', 'war table', 'avant-postes', 'diplomatie', 'moral'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Ouvrez l’icône couronne à gauche pour fonder votre Organisation (adaptée à votre univers : Guilde, Communauté, Syndicat, Compagnie, Milice ou Convoi).',
      },
      {
        type: 'heading',
        id: 'arquetipos-organizacao',
        level: 2,
        text: 'Les 6 Archétypes & Bonus Passifs',
      },
      {
        type: 'table',
        headers: ['Archétype', 'Bonus Principal'],
        rows: [
          ['Compagnie Mercenaire', '+25 % prime sur contrats · +2 Raids & Escortes'],
          ['Communauté de Survivants', '-25 % conso vivres · +10 Moral initial · soins accélérés'],
          ['Guilde d’Aventuriers', '+30 % Renommée · +2 Collecte & Exploration'],
          ['Syndicat Clandestin', '-35 % gain de Notoriété · +2 Espionnage'],
          ['Force Tactique / Milice', '+12 Défense Base · garnisons comptent double'],
          ['Convoi Marchand', 'Véhicules accélèrent de 45 % · +20 % revenus commerciaux'],
        ],
      },
      {
        type: 'heading',
        id: 'divisoes-e-manutencao',
        level: 2,
        text: 'Divisions de Base & Entretien Quotidien',
      },
      {
        type: 'table',
        headers: ['Division', 'Attributs', 'Production / Effet'],
        rows: [
          ['Avant-garde & Sécurité', 'FOR / CON', 'Renforce la Défense et produit des Munitions'],
          ['Renseignement & Recon', 'SAG / INT', 'Réduit la Notoriété chaque jour et aide l’espionnage'],
          ['Logistique & Atelier', 'INT / DEX', 'Produit Matériaux et Carburant'],
          ['Infirmerie & Soutien', 'SAG / INT', 'Soigne les blessés et produit des Médicaments'],
          ['Diplomatie & Marché', 'CHA / SAG', 'Génère des revenus et consolide les traités'],
        ],
      },
      {
        type: 'heading',
        id: 'war-table-operacoes',
        level: 2,
        text: 'War Table : Déléguer vs Jouer en Chat',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Envoyer une Escouade (1–3 membres + Véhicule) :', text: 'Visualisez les chances (%) réelles avant départ, puis ouvrez le rapport narré au retour.' },
          { lead: 'Prendre le Commandement :', text: 'Jouez personnellement tout contrat ou sauvetage dans le récit principal en 1 clic.' },
          { lead: 'Blessures & Sauvetages :', text: 'Un échec critique peut blesser ou capturer un agent, ouvrant une mission de Sauvetage dédiée.' },
          { lead: 'Avant-postes & Diplomatie :', text: 'Revendiquez des secteurs de l’Atlas et négociez des traités avec les factions rivales.' },
        ],
      },
    ],
  },
  {
    id: 'ai-memory-mobile-pwa',
    categoryId: 'organization-ai',
    title: 'Mémoire IA, Voix (TTS), Mobile PWA & Sauvegardes',
    shortTitle: 'Mémoire IA, Voix & Mobile',
    summary:
      'Épinglez des faits canoniques, écoutez vos scènes en multi-voix, installez l’app sur Android/iOS et sauvegardez en JSON.',
    readMinutes: 4,
    badge: 'pro-tip',
    updatedVersion: 'MYTHOS 9.0',
    keywords: ['mémoire', 'faits', 'tts', 'voix', 'audio', 'android', 'ios', 'mobile', 'pwa', 'sauvegarde', 'json'],
    blocks: [
      {
        type: 'heading',
        id: 'memoria-da-ia',
        level: 2,
        text: 'Gérer la Mémoire Permanente de l’IA',
      },
      {
        type: 'paragraph',
        text: 'MYTHOS utilise une mémoire à 3 niveaux : résumés de chapitres tous les 5 tours, compression d’arcs tous les 10 chapitres et Faits Canoniques Épinglés (onglet Mémoire à droite).',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Règle d’or pour les longues campagnes',
        body: 'Épinglez une phrase courte dans les Faits Canoniques pour toute promesse ou règle critique : ils priment sur tout l’historique ancien.',
      },
      {
        type: 'heading',
        id: 'mobile-android-ios',
        level: 2,
        text: 'Expérience Mobile (Android & iOS) & PWA',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Lecture Plein Écran (~82 %) :', text: 'Sur mobile, les 4 choix se replient dans un tiroir discret — touchez Choix (4) en bas pour ouvrir.' },
          { lead: 'Installer sur Android (Chrome) :', text: 'Ouvrez le menu ⋮ et choisissez « Installer l’application ».' },
          { lead: 'Installer sur iPhone (Safari) :', text: 'Touchez Partager puis « Sur l’écran d’accueil » — plein écran respectant la Dynamic Island.' },
        ],
      },
      {
        type: 'heading',
        id: 'voz-e-saves',
        level: 2,
        text: 'Narration Vocale (TTS) & Sauvegardes',
      },
      {
        type: 'bulletList',
        items: [
          { lead: 'Écouter la Scène :', text: 'Cliquez sur Écouter sur toute scène pour lancer la voix Gemini 3.8 Flash TTS (narrateur et personnages distincts).' },
          { lead: 'Emplacements & Export JSON :', text: 'Sauvegarde auto locale dans IndexedDB. Créez des points de restauration ou exportez un .json pour transférer votre partie.' },
        ],
      },
    ],
  },
];
