/**
 * GraphQL queries for GitHub Projects V2 API
 */

const GET_ORG_PROJECT = `
  query($owner: String!, $number: Int!) {
    organization(login: $owner) {
      projectV2(number: $number) {
        id
        title
      }
    }
  }
`;

const GET_USER_PROJECT = `
  query($owner: String!, $number: Int!) {
    user(login: $owner) {
      projectV2(number: $number) {
        id
        title
      }
    }
  }
`;

const GET_PROJECT_ITEMS = `
  query($projectId: ID!, $cursor: String) {
    node(id: $projectId) {
      ... on ProjectV2 {
        items(first: 100, after: $cursor) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            id
            content {
              ... on Issue {
                id
              }
            }
          }
        }
      }
    }
  }
`;

const GET_PROJECT_FIELDS = `
  query($projectId: ID!) {
    node(id: $projectId) {
      ... on ProjectV2 {
        fields(first: 50) {
          nodes {
            ... on ProjectV2Field {
              id
              name
              dataType
            }
            ... on ProjectV2SingleSelectField {
              id
              name
              dataType
              options {
                id
                name
              }
            }
          }
        }
      }
    }
  }
`;

module.exports = {
  GET_ORG_PROJECT,
  GET_USER_PROJECT,
  GET_PROJECT_ITEMS,
  GET_PROJECT_FIELDS,
};
