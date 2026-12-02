import {typeDefs as problemTypeDefs} from './problems/typedefs.js';
import {resolvers as problemResolvers} from './problems/resolvers.js';
import {typeDefs as submissionTypeDefs} from './submissions/typedefs.js';
import {resolvers as submissionResolvers} from './submissions/resolvers.js';

// Base Query and Mutation so each folder can extend them
const baseTypeDefs = `#graphql
  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }
`;

export const typeDefs = [baseTypeDefs, problemTypeDefs, submissionTypeDefs];
export const resolvers = [problemResolvers, submissionResolvers];
