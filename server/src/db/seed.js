import {problems as problemCollection} from './mongoCollections.js';
import {closeConnection} from './mongoConnection.js';

const problemList = [
  {
    slug: 'two-sum',
    title: 'Two Sum',
    description:
    'You are given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.',
    functionName: 'twoSum',
    starterCode: 'function twoSum(nums, target) {\n  \n}\n',
    examples: [
      {input: 'nums = [2,7,11,15], target = 9', output: '[0,1]'},
      {input: 'nums = [3,2,4], target = 6', output: '[1,2]'}
    ],
    // hidden: false, user sees the details
    // hidden: true, user only sees how many passed
    testCases: [
      {args: [[2, 7, 11, 15], 9], expected: [0, 1], hidden: false},
      {args: [[3, 2, 4], 6], expected: [1, 2], hidden: false},
      {args: [[3, 3], 6], expected: [0, 1], hidden: true},
      {args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], hidden: true},
      {args: [[0, 4, 3, 0], 0], expected: [0, 3], hidden: true}
    ]
  }
];

try {
  const problems = await problemCollection();

  await problems.deleteMany({});
  await problems.insertMany(problemList);
  await problems.createIndex({slug: 1}, {unique: true});

  console.log(`Seeded problems: ${problemList.length}`);
} catch (e) {
  console.log('Seeding failed:', e);
}

await closeConnection();
