import { GraphQLError } from "graphql";
import { users as userCollection } from "../../db/mongoCollections.js";
import bcrypt from "bcrypt";

export const resolvers = {
  Mutation: {
    signup: async (_, args) => {
      const username = args.username.trim();
      const email = args.email.trim().toLowerCase();
      const password = args.password.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const MAX_BYTES = 72; //bcrypt limit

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

      if (password.length < 12) {
        throw new GraphQLError("Password must be at least 12 characters", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      if (Buffer.byteLength(password, "utf8") > MAX_BYTES) {
        throw new GraphQLError("Password must be less than 73 characters", {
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
      const email = args.email.trim().toLowerCase();
      const password = args.password;
      const users = await userCollection();
      const user = await users.findOne({ email: email });
      const valid = await bcrypt.compare(password, user.hashedPassword);

      if (!user || !valid) {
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
      const username = user.username;
      const user_email = user.email;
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
