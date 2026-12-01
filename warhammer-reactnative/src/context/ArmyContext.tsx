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
import { loadArmy, saveArmy } from "../storage";

type ArmyContextValue = {
  armyUnits: ArmyUnit[];
  addUnit: (unit: ArmyUnit) => void;
  removeUnit: (id: string) => void;
  clearArmy: () => void;
  totalPoints: number;
  pointLimit: PointLimit;
  setPointLimit: (limit: PointLimit) => void;
  // False until the saved army has been read from storage
  loaded: boolean;
};

const ArmyContext = createContext<ArmyContextValue | null>(null);

export function ArmyProvider({ children }: { children: React.ReactNode }) {
  const [armyUnits, setArmyUnits] = useState<ArmyUnit[]>([]);
  const [pointLimit, setPointLimit] = useState<PointLimit>(null);
  const [loaded, setLoaded] = useState(false);

  // Restore the army saved from the last visit
  useEffect(() => {
    let cancelled = false;
    loadArmy().then((saved) => {
      if (cancelled) return;
      setArmyUnits(saved.units);
      setPointLimit(saved.pointLimit);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save every change, but not before the saved army has been restored,
  // or the empty starting state would overwrite it.
  useEffect(() => {
    if (loaded) saveArmy({ units: armyUnits, pointLimit });
  }, [armyUnits, pointLimit, loaded]);

  const addUnit = useCallback((unit: ArmyUnit) => {
    setArmyUnits((prev) => [...prev, unit]);
  }, []);

  const removeUnit = useCallback((id: string) => {
    setArmyUnits((prev) => removeOne(prev, id));
  }, []);

  const clearArmy = useCallback(() => setArmyUnits([]), []);

  const totalPoints = useMemo(() => getTotalPoints(armyUnits), [armyUnits]);

  const value = useMemo(
    () => ({
      armyUnits,
      addUnit,
      removeUnit,
      clearArmy,
      totalPoints,
      pointLimit,
      setPointLimit,
      loaded,
    }),
    [armyUnits, addUnit, removeUnit, clearArmy, totalPoints, pointLimit, loaded],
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
