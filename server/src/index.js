import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import {Server} from 'socket.io';
import {ApolloServer} from '@apollo/server';
import {expressMiddleware} from '@as-integrations/express5';
import {ApolloServerPluginDrainHttpServer} from '@apollo/server/plugin/drainHttpServer';

import {typeDefs, resolvers} from './graphql/index.js';
import {dbConnection} from './db/mongoConnection.js';
import {redisConnection} from './cache/redisConnection.js';
import { sessionMiddleware } from './cache/session.js';

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Databases
await dbConnection();
console.log('Connected to MongoDB');
await redisConnection();
console.log('Connected to Redis');

const app = express();
const httpServer = http.createServer(app);

// Apollo
const apollo = new ApolloServer({
  typeDefs,
  resolvers,
  plugins: [ApolloServerPluginDrainHttpServer({httpServer})]
});
await apollo.start();

app.use(
  '/graphql',
  express.json(),
  expressMiddleware(apollo, {
    context: async ({req}) => ({session: req.session})
  })
);

// Socket.io (same port as Apollo)
const io = new Server(httpServer, {
  cors: {origin: CLIENT_ORIGIN, credentials: true}
});

io.on('connection', (socket) => {
  console.log('socket connected:', socket.id);
  socket.on('disconnect', () => console.log('socket disconnected:', socket.id));
});

httpServer.listen(PORT, () => {
  console.log(`Server ready at http://localhost:${PORT}/graphql`);
});
