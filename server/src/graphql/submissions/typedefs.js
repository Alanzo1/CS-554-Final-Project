export const typeDefs = `#graphql
  type TestResult {
    hidden: Boolean!
    ran: Boolean!
    passed: Boolean!
    input: String
    expected: String
    actual: String
  }

  type Submission {
    _id: ID!
    userId: ID
    problemSlug: String!
    language: String!
    code: String!
    passed: Int!
    total: Int!
    runtimeMs: Int
    error: String
    output: String
    results: [TestResult!]!
    createdAt: String!
  }

  extend type Mutation {
    submitSolution(problemSlug: String!, code: String!, language: String!, matchId: ID): Submission!
  }

`;
