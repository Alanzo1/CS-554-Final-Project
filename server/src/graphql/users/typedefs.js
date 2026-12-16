export const typeDefs = `#graphql
  type User {
    _id: ID!
    username: String!
    email: String!
    elo: Int!
    wins: Int!
    losses: Int!
  }
    
  type PublicUser {
    _id: ID!
    username: String!
    elo: Int!
    wins: Int!
    losses: Int!
  }

  extend type Query {
    me: User
    profile(username: String!): PublicUser
    leaderboard: [PublicUser!]
  }

  extend type Mutation {
    signup(username: String!, email: String!, password: String!): User!
    login(username: String!, password: String!): User!
    logout: Boolean!
  }
`;
