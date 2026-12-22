// A unit as it comes from the API
export interface Unit {
  _id: string;
  name: string;
  faction: string;
  role: string;
  points: number;
  keywords: string[];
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
  // A named character, of which an army may have only one. Missing on units
  // added before this was saved.
  epicHero?: boolean;
}

// The screens in the app and the params each screen takes
export type RootStackParamList = {
  Factions: undefined;
  // Without a faction the screen lists every unit
  Units: { faction?: string; query?: string };
  UnitDetails: {
    id: string;
    name: string;
    faction: string;
    role: string;
    points: number;
    keywords: string[];
    storeUrl?: string;
  };
  Army: undefined;
  // Log in / register, or the list of saved armies when logged in
  Account: undefined;
  // Read-only view of an army someone shared, opened from a link
  SharedArmy: { shareId: string };
  // Add, edit and delete units (admins only)
  Admin: undefined;
};
