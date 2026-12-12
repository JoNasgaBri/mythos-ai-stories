import { pickLang } from '../i18n/pure';
import type { LanguageId } from '../types/game';

export interface TourStep {
  id: string;
  title: string;
  description: string;
  tip: string;
  /** Preferred target selector on Desktop (>= 640px) */
  desktopSelector: string;
  /** Preferred target selector on Mobile (< 640px) */
  mobileSelector: string;
  /** Optional UI preparation callback hint */
  ensureMobileDrawer?: 'open_left' | 'close_all';
}

export function getInteractiveTourSteps(lang: LanguageId): TourStep[] {
  return [
    {
      id: 'stage-feed',
      title: pickLang(lang, 'O Palco Narrativo', 'The Narrative Stage', 'La Scène Narrative'),
      description: pickLang(
        lang,
        'Aqui é onde sua história ganha vida. Cada turno traz narração imersiva, falas de personagens em destaque, ilustrações sob demanda e badges com consequências reais.',
        'This is where your story comes alive. Each turn brings rich narration, character dialogue bubbles, on-demand illustrations, and badges with real consequences.',
        'C’est ici que votre histoire prend vie. Chaque tour propose narration immersive, dialogues mis en valeur, illustrations à la demande et conséquences réelles.',
      ),
      tip: pickLang(
        lang,
        'Dica: você pode clicar no ícone de áudio de qualquer cena para ouvir a narração ou ilustrar momentos marcantes.',
        'Tip: click the audio icon on any scene to hear the narration or illustrate key moments.',
        'Astuce : cliquez sur l’icône audio d’une scène pour écouter la narration ou illustrer les moments forts.',
      ),
      desktopSelector: '[data-tour="stage-feed"]',
      mobileSelector: '[data-tour="stage-feed"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'topbar-island',
      title: pickLang(
        lang,
        'Ilha Dinâmica: Tempo, Clima & Atlas',
        'Dynamic Island: Time, Weather & Atlas',
        'Îlot Dynamique : Temps, Météo & Atlas',
      ),
      description: pickLang(
        lang,
        'No topo da tela você acompanha o Dia, Horário, Clima atual e onde está no mundo. Clique no relógio para ajustar o ritmo do tempo ou no local para abrir o Atlas Híbrido.',
        'At the top, track the Day, Time, current Weather, and location. Click the clock to tune time pacing or the place pill to open the Hybrid Atlas.',
        'En haut, suivez le Jour, l’Heure, la Météo et votre position. Cliquez sur l’horloge pour régler le rythme ou sur le lieu pour ouvrir l’Atlas Hybride.',
      ),
      tip: pickLang(
        lang,
        'Dica: quando um Evento do Mundo disparar, ele aparece pulsando aqui em dourado!',
        'Tip: whenever a World Event fires, it pulses here in gold!',
        'Astuce : lorsqu’un Événement du Monde se déclenche, il pulse ici en doré !',
      ),
      desktopSelector: '[data-tour="topbar-island"]',
      mobileSelector: '[data-tour="topbar-island"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'choices-area',
      title: pickLang(
        lang,
        'Escolhas Táticas & Risco BG3',
        'Tactical Choices & BG3 Risk',
        'Choix Tactiques & Risque BG3',
      ),
      description: pickLang(
        lang,
        'A IA gera sugestões táticas com indicação de atributo (FOR, DES, CAR, SAB...) e nível de risco. Ações arriscadas rolam d20 real com bônus da sua ficha e dos companheiros na party.',
        'AI crafts tactical options showing ability tags (STR, DEX, CHA, WIS...) and risk level. Risky actions roll real d20 checks with your sheet and party bonuses.',
        'L’IA génère des options tactiques avec attribut (FOR, DEX, CHA, SAG...) et niveau de risque. Les actions risquées lancent un vrai d20 avec vos bonus et ceux du groupe.',
      ),
      tip: pickLang(
        lang,
        'No celular, toque no botão "Escolhas" para abrir a gaveta nativa de sugestões sem poluir a leitura.',
        'On mobile, tap "Choices" to open the bottom sheet without cluttering the story.',
        'Sur mobile, touchez « Choix » pour ouvrir le tiroir sans encombrer la lecture.',
      ),
      desktopSelector: '[data-tour="choices-area"]',
      mobileSelector: '[data-tour="mobile-choices-btn"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'command-bar',
      title: pickLang(
        lang,
        'Liberdade Total: Agir, Falar ou Direção',
        'Total Freedom: Act, Speak, or Direct',
        'Liberté Totale : Agir, Parler ou Diriger',
      ),
      description: pickLang(
        lang,
        'Você nunca fica preso às sugestões! Escreva qualquer ação livre, mude para "Falar" para dialogar diretamente com NPCs ou use "Direção" para guiar o rumo da história como coautor.',
        'You are never locked into suggestions! Type any free action, switch to "Speak" to talk directly to NPCs, or use "Direct" to steer the story as co-author.',
        'Vous n’êtes jamais limité aux suggestions ! Tapez toute action libre, passez en « Parler » pour dialoguer, ou « Direction » pour orienter le récit.',
      ),
      tip: pickLang(
        lang,
        'Dica: tente combinar itens do inventário ou chamar companheiros da party nas suas ações.',
        'Tip: try combining inventory items or calling on party companions in your actions.',
        'Astuce : combinez des objets de votre sac ou appelez vos compagnons dans vos actions.',
      ),
      desktopSelector: '[data-tour="command-bar"]',
      mobileSelector: '[data-tour="mobile-command-bar"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'left-rail',
      title: pickLang(
        lang,
        'Sistemas de RPG: Inventário, Vínculos, Guilda & Base',
        'RPG Systems: Inventory, Bonds, Guild & Base',
        'Systèmes JDR : Inventaire, Liens, Guilde & Base',
      ),
      description: pickLang(
        lang,
        'Na barra lateral esquerda ficam todos os módulos profundos: Inventário & Equipamentos, Vínculos & Party, Guilda/Facção com Esquadrões, Rádio/Rumores, Bancada de Crafting, Planta da Base e Descanso.',
        'The left rail houses all deep RPG systems: Gear & Inventory, Bonds & Party, Guild/Faction Squads, Radio/Rumors, Workbench Crafting, Base Blueprint, and Camp Rest.',
        'La barre gauche regroupe tous les modules : Inventaire & Équipement, Liens & Groupe, Guilde/Escouades, Rumeurs, Établi, Plan de Base et Repos.',
      ),
      tip: pickLang(
        lang,
        'No celular, toque no ícone de menu no canto superior esquerdo para abrir esta gaveta a qualquer momento.',
        'On mobile, tap the top-left menu icon to open this drawer anytime.',
        'Sur mobile, touchez l’icône en haut à gauche pour ouvrir ce volet à tout moment.',
      ),
      desktopSelector: '[data-tour="left-rail"]',
      mobileSelector: '[data-tour="left-rail-toggle"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'timeline-btn',
      title: pickLang(
        lang,
        'Árvore de Linhas Temporais ("E Se?")',
        'Timeline Tree ("What If?")',
        'Arbre Temporel (« Et Si ? »)',
      ),
      description: pickLang(
        lang,
        'Quer testar outro destino sem perder seu progresso? Abra a Árvore de Linhas Temporais para ver capítulos e viradas da saga e ramificar qualquer momento passado em uma nova realidade paralela!',
        'Want to test another fate without losing progress? Open the Timeline Tree to view chapters and branch any past turn into a parallel reality!',
        'Envie de tester un autre destin sans rien perdre ? Ouvrez l’Arbre Temporel pour créer une réalité parallèle depuis n’importe quel moment clé !',
      ),
      tip: pickLang(
        lang,
        'Dica: você pode marcar checkpoints manuais antes de decisões críticas e alternar entre linhas em 1 clique.',
        'Tip: mark manual checkpoints before critical decisions and switch timelines in 1 click.',
        'Astuce : créez des jalons manuels avant les décisions critiques et passez d’une ligne à l’autre en 1 clic.',
      ),
      desktopSelector: '[data-tour="timeline-btn"]',
      mobileSelector: '[data-tour="left-rail-toggle"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'right-hud',
      title: pickLang(
        lang,
        'Ficha, Vigor, Tensão & Memória Canônica',
        'Sheet, HP, Tension & Canon Memory',
        'Fiche, PV, Tension & Mémoire Canon',
      ),
      description: pickLang(
        lang,
        'Acompanhe Vigor, Tensão, Inspirações (para re-rolar dados ruins), Missões ativas e o Codex vivo de NPCs, locais, facções e Fatos Canônicos que a IA nunca esquece.',
        'Track HP/Vigor, Tension, Heroic Inspiration (for d20 rerolls), active Quests, and the living Codex of NPCs, places, factions, and Canon Facts remembered by AI.',
        'Suivez PV/Vigueur, Tension, Inspiration (pour relancer), Quêtes et Codex vivant des PNJ, lieux, factions et Faits Canon retenus par l’IA.',
      ),
      tip: pickLang(
        lang,
        'No desktop ou celular, o botão de painel no canto superior direito recolhe ou expande a ficha instantaneamente.',
        'On desktop or mobile, the top-right panel button collapses or expands the sheet right away.',
        'Sur ordinateur ou mobile, le bouton en haut à droite replie ou déploie la fiche instantanément.',
      ),
      desktopSelector: '[data-tour="right-hud"]',
      mobileSelector: '[data-tour="right-hud-toggle"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'saves-btn',
      title: pickLang(
        lang,
        'Saves & Sincronização por QR Code (PC ↔ Celular)',
        'Saves & QR Code Sync (PC ↔ Phone)',
        'Sauvegardes & Synchro QR Code (PC ↔ Mobile)',
      ),
      description: pickLang(
        lang,
        'Salve checkpoints manuais e use o botão de QR Code P2P para transferir sua campanha completa (com locais, NPCs e retratos) direto entre o PC e o celular sem precisar exportar JSON.',
        'Save manual checkpoints and use P2P QR Code sync to transfer your full campaign (locations, NPCs, portraits) straight between PC and phone without JSON files.',
        'Créez des points manuels et utilisez le QR Code P2P pour transférer toute votre campagne entre PC et mobile sans exporter de JSON.',
      ),
      tip: pickLang(
        lang,
        'O MYTHOS também funciona como App instalável (PWA) com modo leitura offline!',
        'MYTHOS also works as an installable PWA app with offline reader mode!',
        'MYTHOS fonctionne aussi en application installable (PWA) avec lecture hors-ligne !',
      ),
      desktopSelector: '[data-tour="saves-btn"]',
      mobileSelector: '[data-tour="left-rail-toggle"]',
      ensureMobileDrawer: 'close_all',
    },
    {
      id: 'topbar-docs',
      title: pickLang(
        lang,
        'Documentação Oficial & Configurações',
        'Official Docs & Settings',
        'Documentation & Réglages',
      ),
      description: pickLang(
        lang,
        'Sempre que quiser mergulhar em detalhes de uma mecânica (regras d20, Atlas, Guilda, Craft), abra o Portal de Docs aqui — ou ajuste fonte, estilo da IA e som nas Configurações.',
        'Whenever you want deep details on a mechanic (d20 rules, Atlas, Guild, Crafting), open Docs here — or tune fonts, AI style, and audio in Settings.',
        'Pour explorer chaque mécanique en détail (règles d20, Atlas, Guilde, Artisanat), ouvrez la Docs ici — ou ajustez polices, IA et son dans Réglages.',
      ),
      tip: pickLang(
        lang,
        'Pronto! Você já domina o essencial. Boa aventura no MYTHOS!',
        'Done! You’ve mastered the essentials. Enjoy your MYTHOS adventure!',
        'Parfait ! Vous maîtrisez l’essentiel. Bonne aventure sur MYTHOS !',
      ),
      desktopSelector: '[data-tour="topbar-docs"]',
      mobileSelector: '[data-tour="topbar-docs"]',
      ensureMobileDrawer: 'close_all',
    },
  ];
}

export const INTERACTIVE_TOUR_STEPS: TourStep[] = getInteractiveTourSteps('pt-BR');
