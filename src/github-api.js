const { GET_ORG_PROJECT, GET_USER_PROJECT, GET_PROJECT_ITEMS, GET_PROJECT_FIELDS } = require('./graphql/queries');

/**
 * Get project data from GitHub
 * @param {Object} octokit - GitHub Octokit instance
 * @param {string} owner - Owner (org or user)
 * @param {number} projectNumber - Project number
 * @param {boolean} isOrg - Whether this is an organization project
 * @returns {Object|null} - Project data or null
 */
async function getProjectData(octokit, owner, projectNumber, isOrg) {
  const query = isOrg ? GET_ORG_PROJECT : GET_USER_PROJECT;
  const result = await octokit.graphql(query, { owner, number: projectNumber });
  return isOrg ? result.organization?.projectV2 : result.user?.projectV2;
}

/**
 * Find the project item associated with a specific issue
 * @param {Object} octokit - GitHub Octokit instance
 * @param {string} projectId - Project ID
 * @param {string} issueNodeId - Issue node ID
 * @returns {Object|null} - Project item or null
 */
async function getProjectItemForIssue(octokit, projectId, issueNodeId) {
  let cursor = null;
  
  do {
    const result = await octokit.graphql(GET_PROJECT_ITEMS, { projectId, cursor });
    const items = result.node.items;
    
    const item = items.nodes.find(node => node.content?.id === issueNodeId);
    if (item) {
      return item;
    }

    cursor = items.pageInfo.hasNextPage ? items.pageInfo.endCursor : null;
  } while (cursor);

  return null;
}

/**
 * Get all fields for a project
 * @param {Object} octokit - GitHub Octokit instance
 * @param {string} projectId - Project ID
 * @returns {Array} - Array of project fields
 */
async function getProjectFields(octokit, projectId) {
  const result = await octokit.graphql(GET_PROJECT_FIELDS, { projectId });
  return result.node.fields.nodes;
}

module.exports = {
  getProjectData,
  getProjectItemForIssue,
  getProjectFields,
};
