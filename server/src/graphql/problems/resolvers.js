import {GraphQLError} from 'graphql';
import {problems as problemCollection} from '../../db/mongoCollections.js';

export const resolvers = {
  Query: {
    problems: async () => {
      const problems = await problemCollection();
      // Hidden test cases, don't send to client
      const allProblems = await problems.find({}, {projection: {testCases: 0}}).toArray();
      return allProblems;
    },

    problem: async (_, args) => {
      if (typeof args.slug !== 'string' || args.slug.trim().length === 0) {
        throw new GraphQLError(`Slug must be a non-empty string`, {
          extensions: {code: 'BAD_USER_INPUT'}
        });
      }

      const problems = await problemCollection();
      // Hiddent test cases, don't send to client
      const problem = await problems.findOne({slug: args.slug.trim()}, {projection: {testCases: 0}});
      if (!problem) {
        return null;
      }
      return problem;
    }
  }
};
