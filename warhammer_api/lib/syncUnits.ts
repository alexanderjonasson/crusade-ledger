import { UnitModel, type Unit } from "../models/warhammer";

export type SyncResult = { added: number; updated: number; unchanged: number; removed: number };

// Makes the units collection match the given list. Units are matched on
// faction + name and replaced with exactly what the list says. With prune,
// units that are not in the list are removed as well.
export async function syncUnits(units: Unit[], { prune = false } = {}): Promise<SyncResult> {
  await UnitModel.syncIndexes();

  const result = await UnitModel.bulkWrite(
    units.map((unit) => ({
      replaceOne: {
        filter: { faction: unit.faction, name: unit.name },
        replacement: unit,
        upsert: true,
      },
    })),
  );

  let removed = 0;
  if (prune) {
    const keep = units.map((unit) => ({ faction: unit.faction, name: unit.name }));
    removed = (await UnitModel.deleteMany({ $nor: keep })).deletedCount;
  }

  return {
    added: result.upsertedCount,
    updated: result.modifiedCount,
    unchanged: units.length - result.upsertedCount - result.modifiedCount,
    removed,
  };
}
