export const typeDefs = `#graphql
    type User {
        _id: ID!
        username: String!
    }

    extend type Mutation {
        signup(username: String!, password: String!): User
        login(username: String!, password: String!): User
    }
`;
