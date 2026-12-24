import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ArmyUnit } from "../types";
import { getTotalPoints, removeOne, type PointLimit } from "../logic/army";
import { loadArmy, saveArmy, type LinkedArmy } from "../storage";

type ArmyContextValue = {
  armyUnits: ArmyUnit[];
  addUnit: (unit: ArmyUnit) => void;
  removeUnit: (id: string) => void;
  clearArmy: () => void;
  totalPoints: number;
  pointLimit: PointLimit;
  setPointLimit: (limit: PointLimit) => void;
  // The account army this army is linked to, if any
  linkedArmy: LinkedArmy | null;
  setLinkedArmy: (linked: LinkedArmy | null) => void;
  // True when opening another army would lose units that are not in the account
  hasUnsavedArmy: boolean;
  // Replaces the current army with one opened from the account
  openArmy: (army: { id: string; name: string; units: ArmyUnit[]; pointLimit: PointLimit }) => void;
  // Replaces the current army with a copy that is not linked to any saved army
  replaceArmy: (units: ArmyUnit[], pointLimit: PointLimit) => void;
  // False until the saved army has been read from storage
  loaded: boolean;
};

const ArmyContext = createContext<ArmyContextValue | null>(null);

export function ArmyProvider({ children }: { children: React.ReactNode }) {
  const [armyUnits, setArmyUnits] = useState<ArmyUnit[]>([]);
  const [pointLimit, setPointLimitState] = useState<PointLimit>(null);
  const [linkedArmy, setLinkedArmyState] = useState<LinkedArmy | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Restore the army saved from the last visit
  useEffect(() => {
    let cancelled = false;
    loadArmy().then((saved) => {
      if (cancelled) return;
      setArmyUnits(saved.units);
      setPointLimitState(saved.pointLimit);
      setLinkedArmyState(saved.linked ?? null);
      // Unknown for an army stored by an older version, so better ask once too often
      setUnsaved(saved.unsaved !== false);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save every change, but not before the saved army has been restored,
  // or the empty starting state would overwrite it.
  useEffect(() => {
    if (loaded) saveArmy({ units: armyUnits, pointLimit, linked: linkedArmy, unsaved });
  }, [armyUnits, pointLimit, linkedArmy, unsaved, loaded]);

  const addUnit = useCallback((unit: ArmyUnit) => {
    setArmyUnits((prev) => [...prev, unit]);
    setUnsaved(true);
  }, []);

  const removeUnit = useCallback((id: string) => {
    setArmyUnits((prev) => removeOne(prev, id));
    setUnsaved(true);
  }, []);

  const setPointLimit = useCallback((limit: PointLimit) => {
    setPointLimitState(limit);
    setUnsaved(true);
  }, []);

  // Linked means just saved. Unlinked means the saved copy is gone.
  const setLinkedArmy = useCallback((linked: LinkedArmy | null) => {
    setLinkedArmyState(linked);
    setUnsaved(linked === null);
  }, []);

  // Clearing starts a new army, so it is no longer linked to a saved one
  const clearArmy = useCallback(() => {
    setArmyUnits([]);
    setLinkedArmyState(null);
  }, []);

  const openArmy = useCallback(
    (army: { id: string; name: string; units: ArmyUnit[]; pointLimit: PointLimit }) => {
      setArmyUnits(army.units);
      setPointLimitState(army.pointLimit);
      setLinkedArmyState({ id: army.id, name: army.name });
      setUnsaved(false);
    },
    [],
  );

  const replaceArmy = useCallback((units: ArmyUnit[], limit: PointLimit) => {
    setArmyUnits(units);
    setPointLimitState(limit);
    setLinkedArmyState(null);
    // Nothing to lose until it is changed: the link still has it
    setUnsaved(false);
  }, []);

  const totalPoints = useMemo(() => getTotalPoints(armyUnits), [armyUnits]);

  const hasUnsavedArmy = unsaved && armyUnits.length > 0;

  const value = useMemo(
    () => ({
      armyUnits,
      addUnit,
      removeUnit,
      clearArmy,
      totalPoints,
      pointLimit,
      setPointLimit,
      linkedArmy,
      setLinkedArmy,
      hasUnsavedArmy,
      openArmy,
      replaceArmy,
      loaded,
    }),
    [
      armyUnits,
      addUnit,
      removeUnit,
      clearArmy,
      totalPoints,
      pointLimit,
      setPointLimit,
      linkedArmy,
      setLinkedArmy,
      hasUnsavedArmy,
      openArmy,
      replaceArmy,
      loaded,
    ],
  );

  return <ArmyContext.Provider value={value}>{children}</ArmyContext.Provider>;
}

export function useArmy() {
  const context = useContext(ArmyContext);
  if (!context) {
    throw new Error("useArmy must be used inside ArmyProvider");
  }
  return context;
}
