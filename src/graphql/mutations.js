/**
 * GraphQL mutations for GitHub Projects V2 API
 */

const UPDATE_FIELD_VALUE = `
  mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $value: ProjectV2FieldValue!) {
    updateProjectV2ItemFieldValue(input: {
      projectId: $projectId
      itemId: $itemId
      fieldId: $fieldId
      value: $value
    }) {
      projectV2Item {
        id
      }
    }
  }
`;

// Individual mutations for type-safe operations
const UPDATE_DATE_FIELD = `
  mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $value: Date!) {
    updateProjectV2ItemFieldValue(input: {
      projectId: $projectId
      itemId: $itemId
      fieldId: $fieldId
      value: { date: $value }
    }) {
      projectV2Item {
        id
      }
    }
  }
`;

const UPDATE_TEXT_FIELD = `
  mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $value: String!) {
    updateProjectV2ItemFieldValue(input: {
      projectId: $projectId
      itemId: $itemId
      fieldId: $fieldId
      value: { text: $value }
    }) {
      projectV2Item {
        id
      }
    }
  }
`;

const UPDATE_NUMBER_FIELD = `
  mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $value: Float!) {
    updateProjectV2ItemFieldValue(input: {
      projectId: $projectId
      itemId: $itemId
      fieldId: $fieldId
      value: { number: $value }
    }) {
      projectV2Item {
        id
      }
    }
  }
`;

const UPDATE_SELECT_FIELD = `
  mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
    updateProjectV2ItemFieldValue(input: {
      projectId: $projectId
      itemId: $itemId
      fieldId: $fieldId
      value: { singleSelectOptionId: $optionId }
    }) {
      projectV2Item {
        id
      }
    }
  }
`;

module.exports = {
  UPDATE_FIELD_VALUE,
  UPDATE_DATE_FIELD,
  UPDATE_TEXT_FIELD,
  UPDATE_NUMBER_FIELD,
  UPDATE_SELECT_FIELD,
};
