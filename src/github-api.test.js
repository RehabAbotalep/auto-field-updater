const { describe, it, mock, beforeEach } = require('node:test');
const assert = require('node:assert');

const { getProjectData, getProjectItemForIssue, getProjectFields } = require('./github-api');

describe('github-api', () => {

  describe('getProjectData', () => {
    it('should fetch organization project data', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          organization: {
            projectV2: { id: 'proj123', title: 'My Project' }
          }
        }))
      };

      const result = await getProjectData(mockOctokit, 'my-org', 1, true);

      assert.deepStrictEqual(result, { id: 'proj123', title: 'My Project' });
      assert.strictEqual(mockOctokit.graphql.mock.callCount(), 1);
      
      const callArgs = mockOctokit.graphql.mock.calls[0].arguments;
      assert.strictEqual(callArgs[1].owner, 'my-org');
      assert.strictEqual(callArgs[1].number, 1);
    });

    it('should fetch user project data', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          user: {
            projectV2: { id: 'proj456', title: 'User Project' }
          }
        }))
      };

      const result = await getProjectData(mockOctokit, 'my-user', 2, false);

      assert.deepStrictEqual(result, { id: 'proj456', title: 'User Project' });
    });

    it('should return null when project not found', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          organization: { projectV2: null }
        }))
      };

      const result = await getProjectData(mockOctokit, 'my-org', 999, true);

      assert.strictEqual(result, null);
    });
  });

  describe('getProjectItemForIssue', () => {
    it('should find project item matching issue node ID', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          node: {
            items: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                { id: 'item1', content: { id: 'issue123' } },
                { id: 'item2', content: { id: 'issue456' } },
              ]
            }
          }
        }))
      };

      const result = await getProjectItemForIssue(mockOctokit, 'proj1', 'issue456');

      assert.deepStrictEqual(result, { id: 'item2', content: { id: 'issue456' } });
    });

    it('should return null when issue not in project', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          node: {
            items: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                { id: 'item1', content: { id: 'other-issue' } },
              ]
            }
          }
        }))
      };

      const result = await getProjectItemForIssue(mockOctokit, 'proj1', 'issue-not-found');

      assert.strictEqual(result, null);
    });

    it('should handle pagination to find issue', async () => {
      let callCount = 0;
      const mockOctokit = {
        graphql: mock.fn(() => {
          callCount++;
          if (callCount === 1) {
            // First page - issue not found
            return Promise.resolve({
              node: {
                items: {
                  pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
                  nodes: [{ id: 'item1', content: { id: 'other-issue' } }]
                }
              }
            });
          } else {
            // Second page - issue found
            return Promise.resolve({
              node: {
                items: {
                  pageInfo: { hasNextPage: false, endCursor: null },
                  nodes: [{ id: 'item2', content: { id: 'target-issue' } }]
                }
              }
            });
          }
        })
      };

      const result = await getProjectItemForIssue(mockOctokit, 'proj1', 'target-issue');

      assert.deepStrictEqual(result, { id: 'item2', content: { id: 'target-issue' } });
      assert.strictEqual(callCount, 2);
    });

    it('should handle items with null content', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          node: {
            items: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                { id: 'item1', content: null },
                { id: 'item2', content: { id: 'issue123' } },
              ]
            }
          }
        }))
      };

      const result = await getProjectItemForIssue(mockOctokit, 'proj1', 'issue123');

      assert.deepStrictEqual(result, { id: 'item2', content: { id: 'issue123' } });
    });
  });

  describe('getProjectFields', () => {
    it('should return all project fields', async () => {
      const mockFields = [
        { id: 'f1', name: 'Title', dataType: 'TITLE' },
        { id: 'f2', name: 'Status', dataType: 'SINGLE_SELECT', options: [] },
        { id: 'f3', name: 'Date', dataType: 'DATE' },
      ];

      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          node: {
            fields: { nodes: mockFields }
          }
        }))
      };

      const result = await getProjectFields(mockOctokit, 'proj1');

      assert.deepStrictEqual(result, mockFields);
      assert.strictEqual(mockOctokit.graphql.mock.callCount(), 1);
    });

    it('should pass project ID to query', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({
          node: { fields: { nodes: [] } }
        }))
      };

      await getProjectFields(mockOctokit, 'test-project-id');

      const callArgs = mockOctokit.graphql.mock.calls[0].arguments;
      assert.strictEqual(callArgs[1].projectId, 'test-project-id');
    });
  });
});
