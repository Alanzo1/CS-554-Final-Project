import { problems as problemCollecion } from './mongoCollections.js';

// pick on random problem
export const getRandomProblem = async () => {
    const problems = await problemCollecion();
    const [problem] = await problems
        .aggregate([{$sample: {size: 1}}, {$project: {slug: 1, title:1}}])
        .toArray();
    
    if (!problem) throw new Error('No problems in database (run npm run seed)');
    return problem;
};