import { gql } from '@apollo/client';

export const SUBMIT_SOLUTION = gql`
  mutation SubmitSolution($problemSlug: String!, $code: String!, $language: String!, $matchId: ID) {
    submitSolution(problemSlug: $problemSlug, code: $code, language: $language, matchId: $matchId) {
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
export const SIGNUP_USER = gql`
    mutation SignupUser($username: String!, $email: String!, $password: String!) {
        signup(username: $username, email: $email, password: $password) {
            _id
            username
            email
        }
    }
`;

export const LOGIN_USER = gql`
    mutation LoginUser($username: String!, $password: String!) {
        login(username: $username, password: $password) {
            _id
            username
            email
        }
    }
`;

export const LOGOUT_USER = gql`
    mutation LogoutUser {
        logout 
    }
`;