import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";

import { typeDefs, resolvers } from "./graphql/index.js";
import { dbConnection } from "./db/mongoConnection.js";
import { users as userCollection } from "./db/mongoCollections.js";
import { redisConnection } from "./cache/redisConnection.js";
import { sessionMiddleware } from "./cache/session.js";
import { socketAuth } from "./sockets/auth.js";
import devAuthRoutes from "./routes/devAuth.js";

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

// Databases
await dbConnection();
console.log("Connected to MongoDB");
const users = await userCollection();
await users.createIndex({ username: 1 }, { unique: true });
await users.createIndex({ email: 1 }, { unique: true });
await redisConnection();
console.log("Connected to Redis");

const app = express();
const httpServer = http.createServer(app);

const sessions = await sessionMiddleware();
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(sessions);

// TEMP
if (process.env.DEV_AUTH === "true" && process.env.NODE_ENV !== "production") {
  app.use("/dev", devAuthRoutes);
  console.log("DEV_AUTH enabled: /dev/login is available");
}

// Apollo
const apollo = new ApolloServer({
  typeDefs,
  resolvers,
  plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
});
await apollo.start();

app.use(
  "/graphql",
  express.json(),
  expressMiddleware(apollo, {
    context: async ({ req, res }) => ({
      req: req, //access session
      res: res, //clear cookies for logout
      session: req.session,
    }),
  })
);

// Socket.io (same port as Apollo)
const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN, credentials: true },
});

io.engine.use(sessions);
io.use(socketAuth);

io.on("connection", (socket) => {
  const { userId } = socket.data;
  console.log(`socket connected: ${socket.id} (user ${userId})`);

  socket.join(`user:${userId}`);

  socket.on("disconnect", () => {
    console.log(`socket disconnected: ${socket.id} (user ${userId})`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server ready at http://localhost:${PORT}/graphql`);
});
