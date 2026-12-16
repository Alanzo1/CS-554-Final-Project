import {
  problems as problemCollection,
  users as userCollection,
} from "./mongoCollections.js";
import { closeConnection } from "./mongoConnection.js";
import bcrypt from "bcrypt";

const problemList = [
  {
    slug: "two-sum",
    title: "Two Sum",
    description:
      "You are given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.",
    functionName: "twoSum",
    starterCode: "function twoSum(nums, target) {\n  \n}\n",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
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
  },
  {
    slug: 'add-digits',
    title: 'Add Digits',
    description:
    'You are given a non-negative integer num. Keep adding up all of its digits until the result is a single digit, then return that digit.',
    functionName: 'addDigits',
    starterCode: 'function addDigits(num) {\n  \n}\n',
    examples: [
      {input: 'num = 38', output: '2'},
      {input: 'num = 0', output: '0'}
    ],
    testCases: [
      {args: [38], expected: 2, hidden: false},
      {args: [0], expected: 0, hidden: false},
      {args: [9], expected: 9, hidden: true},
      {args: [10], expected: 1, hidden: true},
      {args: [99999], expected: 9, hidden: true},
      {args: [2147483647], expected: 1, hidden: true}
    ]
  },
  {
    slug: 'first-unique-character',
    title: 'First Unique Character in a String',
    description:
    'You are given a string s of lowercase English letters. Find the first character that appears only once in s and return its index. If every character repeats, return -1.',
    functionName: 'firstUniqChar',
    starterCode: 'function firstUniqChar(s) {\n  \n}\n',
    examples: [
      {input: 's = "leetcode"', output: '0'},
      {input: 's = "loveleetcode"', output: '2'},
      {input: 's = "aabb"', output: '-1'}
    ],
    testCases: [
      {args: ['leetcode'], expected: 0, hidden: false},
      {args: ['loveleetcode'], expected: 2, hidden: false},
      {args: ['aabb'], expected: -1, hidden: false},
      {args: ['z'], expected: 0, hidden: true},
      {args: ['aabbc'], expected: 4, hidden: true},
      {args: ['abcabcd'], expected: 6, hidden: true},
      {args: ['xxyyzz'], expected: -1, hidden: true}
    ]
  }
];

const userList = [
  {
    username: "demoPlayer1",
    email: "player1@example.com",
    elo: 100,
    wins: 5,
    losses: 1,
  },
  {
    username: "demoPlayer2",
    email: "player2@example.com",
    elo: 50,
    wins: 3,
    losses: 2,
  },
  {
    username: "demoPlayer3",
    email: "player3@example.com",
    elo: 0,
    wins: 0,
    losses: 0,
  },
];

try {
  //problems
  const problems = await problemCollection();

  await problems.deleteMany({});
  await problems.insertMany(problemList);
  await problems.createIndex({ slug: 1 }, { unique: true });

  console.log(`Seeded problems: ${problemList.length}`);

  //users
  const users = await userCollection();
  await users.createIndex({ username: 1 }, { unique: true });
  await users.createIndex({ email: 1 }, { unique: true });

  let seededUsers = 0;
  for (let user of userList) {
    const existingUser = await users.findOne({ username: user.username });

    if (existingUser) {
      continue;
    }

    const hashedPassword = await bcrypt.hash("DemoPassword123!", 12);

    const newUser = {
      username: user.username,
      email: user.email,
      hashedPassword: hashedPassword,
      elo: user.elo,
      wins: user.wins,
      losses: user.losses,
    };

    const insertUser = await users.insertOne(newUser);

    if (!insertUser.acknowledged || !insertUser.insertedId) {
      throw new Error("Could not seed user");
    }

    seededUsers++;
  }

  console.log(`Seeded users: ${seededUsers}`);
} catch (e) {
  console.log("Seeding failed:", e);
}

await closeConnection();
