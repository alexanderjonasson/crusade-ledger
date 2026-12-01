// A unit as it comes from the API
export interface Unit {
  _id: string;
  name: string;
  faction: string;
  role: string;
  points: number;
  keywords: string[];
  // Key of a bundled image (see src/images.ts), if the unit has one
  image?: string;
  // Direct link to the unit in the Warhammer store, if the data has one
  storeUrl?: string;
}

// A faction as it comes from GET /api/factions
export interface Faction {
  name: string;
  unitCount: number;
}

// A unit that has been added to the army
export interface ArmyUnit {
  id: string;
  name: string;
  faction: string;
  role: string;
  points: number;
}

// The screens in the app and the params each screen takes
export type RootStackParamList = {
  Factions: undefined;
  // Without a faction the screen lists every unit
  Units: { faction?: string };
  UnitDetails: {
    id: string;
    name: string;
    faction: string;
    role: string;
    points: number;
    keywords: string[];
    image?: string;
    storeUrl?: string;
  };
  Army: undefined;
};
