import { Router } from "express";
import { connectDB } from "../db";
import { ArmyModel, sharedArmyView } from "../models/army";
import { UserModel } from "../models/user";
import { asyncHandler } from "../middleware/errors";

// Public, read-only view of armies whose owner turned on sharing.
// No login needed: the random share id in the link is the only key.
export const sharedRouter = Router();

const SHARE_ID = /^[A-Za-z0-9_-]{10,40}$/;

sharedRouter.get(
  "/:shareId",
  asyncHandler(async (req, res) => {
    const { shareId } = req.params;
    if (!SHARE_ID.test(shareId)) {
      res.status(404).json({ error: "This link doesn't lead to a shared army" });
      return;
    }

    await connectDB();
    const army = await ArmyModel.findOne({ shareId });
    if (!army) {
      res.status(404).json({ error: "This link doesn't lead to a shared army" });
      return;
    }

    const owner = await UserModel.findById(army.owner).select("displayName");
    res.json(sharedArmyView(army, owner?.displayName ?? "Unknown commander"));
  }),
);
