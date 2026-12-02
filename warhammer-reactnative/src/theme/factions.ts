import type { ComponentProps } from "react";
import type MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

export const GOLD = "#d4af37";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export type FactionInfo = {
  color: string;
  icon: IconName;
  tagline: string;
};

// How each faction looks in the app. The list of factions itself comes
// from the API, so a faction missing here still works with DEFAULT_INFO.
const FACTIONS: Record<string, FactionInfo> = {
  "Space Marines": {
    color: "#4da3ff",
    icon: "shield-sword",
    tagline: "Genetically enhanced warriors in power armour, the Emperor's finest.",
  },
  Necrons: {
    color: "#39ff88",
    icon: "robot",
    tagline: "Undying android legions waking from aeons of slumber.",
  },
  Orks: {
    color: "#2ecc71",
    icon: "axe",
    tagline: "A green tide that lives for war, loud guns and louder vehicles.",
  },
  "T'au Empire": {
    color: "#ff4d4d",
    icon: "crosshairs-gps",
    tagline: "Advanced battlesuits and pinpoint firepower for the Greater Good.",
  },
  Tyranids: {
    color: "#b56cff",
    icon: "bug",
    tagline: "An endless swarm of bio-engineered monsters that devours worlds.",
  },
  Aeldari: {
    color: "#22d3ee",
    icon: "star-four-points",
    tagline: "An ancient, graceful race of fast strikes and psychic power.",
  },
  "Chaos Space Marines": {
    color: "#f97316",
    icon: "skull",
    tagline: "Traitor legions sworn to the Dark Gods of Chaos.",
  },
  "Astra Militarum": {
    color: "#a3a86b",
    icon: "tank",
    tagline: "Countless soldiers and heavy armour holding the line for humanity.",
  },
  "Adeptus Custodes": {
    color: "#f5c542",
    icon: "crown",
    tagline: "The Emperor's golden guardians, few in number but unmatched in skill.",
  },
  "Death Guard": {
    color: "#c5d86d",
    icon: "biohazard",
    tagline: "Rot-ridden, relentless warriors who spread plague and decay.",
  },
  "Leagues of Votann": {
    color: "#f4a261",
    icon: "pickaxe",
    tagline: "Hardy, pragmatic prospectors armed with advanced tech.",
  },
  "Adepta Sororitas": {
    color: "#fda4af",
    icon: "fire",
    tagline: "Battle sisters whose faith burns as hot as their flamers.",
  },
  Drukhari: {
    color: "#e879f9",
    icon: "knife",
    tagline: "Cruel raiders who strike from the shadows on blade-fast skiffs.",
  },
  "Genestealer Cults": {
    color: "#fde047",
    icon: "eye",
    tagline: "Hidden hybrid uprisings that rise from within a world.",
  },
  "Grey Knights": {
    color: "#cbd5e1",
    icon: "sword",
    tagline: "Psychic daemon hunters in silver armour.",
  },
  "Adeptus Mechanicus": {
    color: "#c2410c",
    icon: "cog",
    tagline: "Tech-priests and cyborg soldiers who worship the machine.",
  },
  "Chaos Daemons": {
    color: "#be123c",
    icon: "emoticon-devil",
    tagline: "Creatures of the warp given form by the Dark Gods.",
  },
  "Thousand Sons": {
    color: "#6366f1",
    icon: "pyramid",
    tagline: "Sorcerer-led legion of dust-filled armour and arcane fire.",
  },
  "World Eaters": {
    color: "#b91c1c",
    icon: "axe-battle",
    tagline: "Frenzied berserkers who live only for the slaughter.",
  },
};

const DEFAULT_INFO: FactionInfo = {
  color: GOLD,
  icon: "sword-cross",
  tagline: "Warriors of the 41st millennium.",
};

// The three great powers of the setting, used to group the faction list
export type Allegiance = {
  name: string;
  description: string;
  icon: IconName;
  factions: string[];
};

export const ALLEGIANCES: Allegiance[] = [
  {
    name: "Imperium",
    description: "The armies of humanity, fighting to hold the Emperor's realm together.",
    icon: "shield-crown",
    factions: [
      "Space Marines",
      "Adeptus Custodes",
      "Grey Knights",
      "Astra Militarum",
      "Adepta Sororitas",
      "Adeptus Mechanicus",
    ],
  },
  {
    name: "Chaos",
    description: "Traitors and daemons in thrall to the Dark Gods.",
    icon: "fire-circle",
    factions: [
      "Chaos Space Marines",
      "Death Guard",
      "Thousand Sons",
      "World Eaters",
      "Chaos Daemons",
    ],
  },
  {
    name: "Xenos",
    description: "Alien empires, swarms and ancient races with their own claim to the galaxy.",
    icon: "alien",
    factions: [
      "Aeldari",
      "Drukhari",
      "Necrons",
      "Orks",
      "T'au Empire",
      "Tyranids",
      "Leagues of Votann",
      "Genestealer Cults",
    ],
  },
];

const OTHER: Allegiance = {
  name: "Other",
  description: "Factions that are not part of the main three.",
  icon: "help-circle-outline",
  factions: [],
};

// Splits a list of factions into allegiance sections, keeping each
// allegiance's own order and dropping empty sections.
export function groupByAllegiance<T extends { name: string }>(
  factions: T[],
): { allegiance: Allegiance; factions: T[] }[] {
  const byName = new Map(factions.map((faction) => [faction.name, faction]));
  const used = new Set<string>();

  const sections = ALLEGIANCES.map((allegiance) => {
    const members = allegiance.factions.flatMap((name) => {
      const faction = byName.get(name);
      if (!faction) return [];
      used.add(name);
      return [faction];
    });
    return { allegiance, factions: members };
  });

  const others = factions.filter((faction) => !used.has(faction.name));
  sections.push({ allegiance: OTHER, factions: others });

  return sections.filter((section) => section.factions.length > 0);
}

export function getFactionInfo(faction: string): FactionInfo {
  return FACTIONS[faction] ?? DEFAULT_INFO;
}

export function getFactionColor(faction: string): string {
  return getFactionInfo(faction).color;
}
