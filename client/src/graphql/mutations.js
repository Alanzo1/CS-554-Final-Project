import { gql } from '@apollo/client';

export const SUBMIT_SOLUTION = gql`
  mutation SubmitSolution($problemSlug: String!, $code: String!, $language: String!) {
    submitSolution(problemSlug: $problemSlug, code: $code, language: $language) {
      passed
      total
      runtimeMs
      error
      output
      results {
        hidden
        ran
        passed
        input
        expected
        actual
      }
    }
  }
`;
