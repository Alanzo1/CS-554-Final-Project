import { gql } from "@apollo/client";

export const GET_PROBLEMS = gql`
  query GetProblems {
    problems {
      _id
      slug
      title
    }
  }
`;

export const GET_PROBLEM = gql`
  query GetProblem($slug: String!) {
    problem(slug: $slug) {
      slug
      title
      description
      examples {
        input
        output
      }
      starterCode
    }
  }
`;

export const GET_PROFILE = gql`
  query GetProfile {
    me {
      _id
      username
      email
      elo
      wins
      losses
    }
  }
`;

export const GET_LEADERBOARD = gql`
    query GetLeaderboard {
        leaderboard {
            _id
            username
            elo
            wins
            losses
        }
    }
`;