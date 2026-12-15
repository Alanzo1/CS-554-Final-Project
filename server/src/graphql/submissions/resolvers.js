import {GraphQLError} from 'graphql';
import {
  problems as problemCollection,
  submissions as submissionCollection
} from '../../db/mongoCollections.js';
import {runSubmission} from '../../runner/runSubmission.js';

export const resolvers = {
  Mutation: {
    submitSolution: async (_, args) => {
      if (args.language !== 'javascript') {
        throw new GraphQLError(`Unsupported language: ${args.language}`, {
          extensions: {code: 'BAD_USER_INPUT'}
        });
      }
      if (args.code.trim().length === 0) {
        throw new GraphQLError(`Code cannot be empty`, {
          extensions: {code: 'BAD_USER_INPUT'}
        });
      }
      if (args.code.length > 500) {
        throw new GraphQLError(`Code is too long`, {
          extensions: {code: 'BAD_USER_INPUT'}
        });
      }

      const problems = await problemCollection();
      const problem = await problems.findOne({slug: args.problemSlug});
      if (!problem) {
        throw new GraphQLError(`Problem not found`, {
          extensions: {code: 'NOT_FOUND'}
        });
      }

      const result = await runSubmission({code: args.code, language: args.language, problem});

      const newSubmission = {
        problemSlug: args.problemSlug,
        language: args.language,
        code: args.code,
        passed: result.passed,
        total: result.total,
        runtimeMs: result.runtimeMs,
        error: result.error,
        output: result.output || '',
        results: result.results || [],
        createdAt: new Date().toISOString()
      };

      const submissions = await submissionCollection();
      const insertedSubmission = await submissions.insertOne(newSubmission);
      if (!insertedSubmission.acknowledged || !insertedSubmission.insertedId) {
        throw new GraphQLError(`Could not save submission`, {
          extensions: {code: 'INTERNAL_SERVER_ERROR'}
        });
      }
      return newSubmission;
    }
  }
};
