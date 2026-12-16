import { ObjectId } from "mongodb";
import { users as userCollection } from './mongoCollections.js';

export const getUsernames = async (userIds) => {
    const objectIds = userIds
        .filter((id) => /^[0-9a-f]{24}$/i)
        .map((id) => new ObjectId(id));

    const users = await userCollection();
    const found = await users
        .find({ _id: { $in: objectIds } }, { projection: { username: 1 } })
        .toArray();

    const names = Object.fromEntries(found.map((u) => [u._id.toString(), u.username]));
    return Object.fromEntries(userIds.map((id) => [id, names[id] ?? id ]));
}