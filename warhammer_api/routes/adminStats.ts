import { Router } from "express";
import { connectDB } from "../db";
import { UserModel } from "../models/user";
import { ArmyModel } from "../models/army";
import { UnitModel } from "../models/warhammer";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const TOP = 5;

export const adminStatsRouter = Router();

// Totals and favourites across every saved army. Only counts and names of
// units, never anything about who the users are.
adminStatsRouter.get(
  "/stats",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    await connectDB();

    const [users, newUsers, armies, sharedArmies, units, factions, topUnits, topFactions, sizes] =
      await Promise.all([
        UserModel.countDocuments(),
        UserModel.countDocuments({ createdAt: { $gte: new Date(Date.now() - WEEK_MS) } }),
        ArmyModel.countDocuments(),
        ArmyModel.countDocuments({ shareId: { $type: "string" } }),
        UnitModel.countDocuments(),
        UnitModel.distinct("faction"),
        ArmyModel.aggregate<{ name: string; faction: string; count: number }>([
          { $unwind: "$units" },
          { $group: { _id: { name: "$units.name", faction: "$units.faction" }, count: { $sum: 1 } } },
          { $sort: { count: -1, "_id.name": 1 } },
          { $limit: TOP },
          { $project: { _id: 0, name: "$_id.name", faction: "$_id.faction", count: 1 } },
        ]),
        ArmyModel.aggregate<{ name: string; count: number }>([
          { $unwind: "$units" },
          { $group: { _id: "$units.faction", count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: TOP },
          { $project: { _id: 0, name: "$_id", count: 1 } },
        ]),
        ArmyModel.aggregate<{ average: number; largest: number }>([
          { $project: { total: { $sum: "$units.points" } } },
          { $group: { _id: null, average: { $avg: "$total" }, largest: { $max: "$total" } } },
        ]),
      ]);

    res.json({
      users,
      newUsersThisWeek: newUsers,
      armies,
      sharedArmies,
      units,
      factions: factions.length,
      averageArmyPoints: Math.round(sizes[0]?.average ?? 0),
      largestArmyPoints: sizes[0]?.largest ?? 0,
      topUnits,
      topFactions,
    });
  }),
);
