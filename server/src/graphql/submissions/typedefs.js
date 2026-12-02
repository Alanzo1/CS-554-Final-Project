export const typeDefs = `#graphql
  type Submission {
    _id: ID!
    problemSlug: String!
    language: String!
    code: String!
    passed: Int!
    total: Int!
    runtimeMs: Int
    error: String
    createdAt: String!
  }

  extend type Mutation {
    submitSolution(problemSlug: String!, code: String!, language: String!): Submission!
  }
`;
