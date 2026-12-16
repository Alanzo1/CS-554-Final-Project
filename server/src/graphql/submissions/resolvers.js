import {GraphQLError} from 'graphql';
import {
  problems as problemCollection,
  submissions as submissionCollection
} from '../../db/mongoCollections.js';
import {runSubmission} from '../../runner/runSubmission.js';

// Limits so spamming submit can't start endless containers
const MAX_RUNNING = 4; 
const COOLDOWN_MS = 2000; // wait between submissions per user
const running = new Set(); // users with a submission running right now
const lastSubmit = new Map(); 

const tooMany = (message) =>
  new GraphQLError(message, {extensions: {code: 'TOO_MANY_REQUESTS'}});

export const resolvers = {
  Mutation: {
    submitSolution: async (_, args, context) => {
      // Logged in users go by their id, everyone else by IP
      const submitter = context.session?.userId || context.req?.ip || 'unknown';

      if (running.has(submitter)) {
        throw tooMany('Your last submission is still running');
      }
      if (Date.now() - (lastSubmit.get(submitter) || 0) < COOLDOWN_MS) {
        throw tooMany('Slow down, wait a moment before submitting again');
      }
      if (running.size >= MAX_RUNNING) {
        throw tooMany('Server is busy, try again in a few seconds');
      }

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

      running.add(submitter);
      lastSubmit.set(submitter, Date.now());
      // Forget old entries so the map doesn't grow forever
      if (lastSubmit.size > 1000) {
        for (const [user, time] of lastSubmit) {
          if (Date.now() - time > COOLDOWN_MS) lastSubmit.delete(user);
        }
      }
      let result;
      try {
        result = await runSubmission({code: args.code, language: args.language, problem});
      } catch (e) {
        console.error('runSubmission failed:', e.message);
        throw new GraphQLError(`Could not run your code, is Docker running?`, {
          extensions: {code: 'INTERNAL_SERVER_ERROR'}
        });
      } finally {
        running.delete(submitter);
      }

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
