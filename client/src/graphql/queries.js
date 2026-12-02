import { gql } from '@apollo/client';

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
