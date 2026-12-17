import {GraphQLError} from 'graphql';
import {
  problems as problemCollection,
  submissions as submissionCollection
} from '../../db/mongoCollections.js';
import {runSubmission} from '../../runner/runSubmission.js';
import {getMatch, finishMatch} from '../../sockets/matches.js';

// Spam safeguard
const MAX_RUNNING = 4; 
const COOLDOWN_MS = 2000; 
const running = new Set(); 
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

      // make sure match is real and active
      let match = null;
      if (args.matchId) {
        const userId = context.session?.userId;
        if (!userId) {
          throw new GraphQLError(`You must be logged in to submit in a match`, {extensions: {code: 'UNAUTHENTICTED'}});
        }

        match = await getMatch(args.matchId);
        if (!match || match.status !== 'active') {
          throw new GraphQLError(`This match is over`, {extensions: {code: 'BAD_USER_INPUT'}});
        }
        if (userId !== match.playerA && userId !== match.playerB) {
          throw new GraphQLError(`You are not in this match`, {extensions: {code: 'FORBIDDEN'}});
        }
        if (match.problemSlug !== args.problemSlug) {
            throw new GraphQLError(`Wrong problem for this match`, {extensions: {code: 'BAD_USER_INPUT'}});
        }
      }

      running.add(submitter);
      lastSubmit.set(submitter, Date.now());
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

      const accepted = !result.error && result.total > 0 && result.passed === result.total;
      if (match && accepted) {
        await finishMatch(context.io, args.matchId, context.session.userId);
      }

      return newSubmission;
    }
  }
};
