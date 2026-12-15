export const typeDefs = `#graphql
  type Example {
    input: String!
    output: String!
  }

  type Problem {
    _id: ID!
    slug: String!
    title: String!
    description: String!
    examples: [Example!]!
    starterCode: String!
  }

  extend type Query {
    problems: [Problem!]!
    problem(slug: String!): Problem
  }
`;
