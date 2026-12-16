import { GraphQLError } from "graphql";
import { users as userCollection } from "../../db/mongoCollections.js";
import bcrypt from "bcrypt";
import { ObjectId } from "mongodb";
import { redisConnection } from "../../cache/redisConnection.js";

const MAX_BYTES = 72; //bcrypt limit
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 30;
const LOGIN_WINDOW = 60; //seconds

//Redis rate limiter, https://redis.io/docs/latest/commands/incr/#pattern-rate-limiter
const limitLogin = async (key, maxAttempts) => {
  const redis = await redisConnection();
  const timestamp = Math.floor(Date.now() / (LOGIN_WINDOW * 1000));
  const redisKey = `login:${key}:${timestamp}`;

  const transaction = redis.multi();
  transaction.incr(redisKey);
  transaction.expire(redisKey, LOGIN_WINDOW);
  const result = await transaction.exec();

  const current = result[0];
  if (current > maxAttempts) {
    throw new GraphQLError("Too many login attempts. Try again later.", {
      extensions: { code: "TOO_MANY_REQUESTS" },
    });
  }
};

export const resolvers = {
  Query: {
    me: async (_, args, context) => {
      const userId = context.req.session?.userId;

      if (!userId) {
        return null;
      }

      if (!ObjectId.isValid(userId)) {
        return null;
      }

      const users = await userCollection();
      const user = await users.findOne({ _id: new ObjectId(userId) });

      if (!user) {
        return null;
      }

      const _id = user._id.toString();
      const username = user.username;
      const email = user.email;
      const elo = user.elo;
      const wins = user.wins;
      const losses = user.losses;

      return {
        _id: _id,
        username: username,
        email: email,
        elo: elo,
        wins: wins,
        losses: losses,
      };
    },

    profile: async (_, args) => {
      const username = args.username.trim();

      if (username.length < 3 || username.length > 30) {
        throw new GraphQLError("Invalid username", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        throw new GraphQLError("Invalid username", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      const users = await userCollection();
      const user = await users.findOne({ username: username });

      if (!user) {
        return null;
      }

      const _id = user._id.toString();
      const user_username = user.username;
      const elo = user.elo;
      const wins = user.wins;
      const losses = user.losses;

      return {
        _id: _id,
        username: user_username,
        elo: elo,
        wins: wins,
        losses: losses,
      };
    },

    leaderboard: async () => {
      const users = await userCollection();
      const userList = await users.find({}).sort({ elo: -1 }).toArray();
      const leaderboard = [];

      for (let user of userList) {
        let _id = user._id.toString();
        let username = user.username;
        let elo = user.elo;
        let wins = user.wins;
        let losses = user.losses;

        const publicUser = {
          _id: _id,
          username: username,
          elo: elo,
          wins: wins,
          losses: losses,
        };

        leaderboard.push(publicUser);
      }

      return leaderboard;
    },
  },

  Mutation: {
    signup: async (_, args) => {
      const username = args.username.trim();
      const email = args.email.trim().toLowerCase();
      const password = args.password;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (username.length < 3 || username.length > 30) {
        throw new GraphQLError("Username must be between 3 and 30 characters", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        throw new GraphQLError("Invalid username", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      if (!emailRegex.test(email)) {
        throw new GraphQLError("Invalid email", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      if (password.trim().length < 12) {
        throw new GraphQLError("Password must be at least 12 characters", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      if (Buffer.byteLength(password, "utf8") > MAX_BYTES) {
        throw new GraphQLError("Password must be less than 73 bytes", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      const users = await userCollection();
      const user = await users.findOne({ username: username });
      const user_email = await users.findOne({ email: email });

      if (user || user_email) {
        throw new GraphQLError("User already exists", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      //bcrypt hash
      const hashedPassword = await bcrypt.hash(password, 12);

      const newUser = {
        username: username,
        email: email,
        hashedPassword: hashedPassword,
        elo: 0,
        wins: 0,
        losses: 0,
      };

      let insertUser;
      try {
        insertUser = await users.insertOne(newUser);
      } catch (e) {
        throw new GraphQLError("Could not create user", {
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        });
      }

      if (!insertUser.acknowledged || !insertUser.insertedId) {
        throw new GraphQLError("Could not create user", {
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        });
      }

      let _id = insertUser.insertedId.toString();
      const elo = newUser.elo;
      const wins = newUser.wins;
      const losses = newUser.losses;

      return {
        _id: _id,
        username: username,
        email: email,
        elo: elo,
        wins: wins,
        losses: losses,
      };
    },

    login: async (_, args, context) => {
      const username = args.username.trim();
      const password = args.password;

      //limit login attempts by IP address
      await limitLogin(`ip:${context.req.ip}`, MAX_IP_ATTEMPTS);

      //validate username
      if (username.length < 3 || username.length > 30) {
        throw new GraphQLError("Invalid credentials", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }

      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        throw new GraphQLError("Invalid credentials", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }

      if (Buffer.byteLength(password, "utf8") > MAX_BYTES) {
        throw new GraphQLError("Password must be less than 73 bytes", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      //limit login attempts by username
      await limitLogin(`user:${username}`, MAX_LOGIN_ATTEMPTS);

      const users = await userCollection();
      const user = await users.findOne({ username: username });

      if (!user) {
        throw new GraphQLError("Invalid credentials", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }

      const valid = await bcrypt.compare(password, user.hashedPassword);
      if (!valid) {
        throw new GraphQLError("Invalid credentials", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }

      //express session middleware: https://expressjs.com/en/resources/middleware/session/
      //regenerate session to prevent fixation
      await new Promise((resolve, reject) => {
        context.req.session.regenerate((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      //store id of authenticated user
      context.req.session.userId = user._id.toString();
      context.session = context.req.session;

      //Redis session storage
      await new Promise((resolve, reject) => {
        context.req.session.save((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      let _id = user._id.toString();
      const user_username = user.username;
      const email = user.email;
      const elo = user.elo;
      const wins = user.wins;
      const losses = user.losses;

      return {
        _id: _id,
        username: user_username,
        email: email,
        elo: elo,
        wins: wins,
        losses: losses,
      };
    },

    logout: async (_, args, context) => {
      //destroy session
      await new Promise((resolve, reject) => {
        context.req.session.destroy((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      //clear session context and cookie
      context.session = null;
      context.res.clearCookie("sid");
      return true;
    },
  },
};
