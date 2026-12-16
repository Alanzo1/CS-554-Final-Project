import { ObjectId } from "mongodb";
import { users as userCollection } from "./mongoCollections.js";

const K_FACTOR = 32;

export const getUsernames = async (userIds) => {
  const objectIds = userIds
    .filter((id) => /^[0-9a-f]{24}$/i.test(id));
    .map((id) => new ObjectId(id));

  const users = await userCollection();
  const found = await users
    .find({ _id: { $in: objectIds } }, { projection: { username: 1 } })
    .toArray();

  const names = Object.fromEntries(
    found.map((u) => [u._id.toString(), u.username])
  );
  return Object.fromEntries(userIds.map((id) => [id, names[id] ?? id]));
};

export const updateElo = async (winnerId, loserId) => {
  if (!ObjectId.isValid(winnerId) || !ObjectId.isValid(loserId)) {
    throw new Error("Invalid user ID");
  }

  const users = await userCollection();

  const winner = await users.findOne({ _id: new ObjectId(winnerId) });
  const loser = await users.findOne({ _id: new ObjectId(loserId) });

  if (!winner || !loser) {
    throw new Error("User not found");
  }

  if (winner._id.equals(loser._id)) {
    throw new Error("Invalid match result");
  }

  //Elo calculation
  const expectedWinner = 1 / (1 + Math.pow(10, (loser.elo - winner.elo) / 400));
  const eloChange = Math.round(K_FACTOR * (1 - expectedWinner));

  //prevent elo from dropping below zero
  const eloLoss = Math.min(eloChange, loser.elo);

  //update winner
  const winnerUpdate = await users.updateOne(
    { _id: winner._id },
    { $inc: { elo: eloChange, wins: 1 } }
  );

  if (winnerUpdate.matchedCount !== 1) {
    throw new Error("Could not update winner");
  }

  //update loser
  const loserUpdate = await users.updateOne(
    { _id: loser._id },
    { $inc: { elo: -eloLoss, losses: 1 } }
  );

  if (loserUpdate.matchedCount !== 1) {
    throw new Error("Could not update loser");
  }

  return eloChange;
};
