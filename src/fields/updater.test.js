const { describe, it, mock, beforeEach } = require('node:test');
const assert = require('node:assert');

const { fieldHandlers, findSelectOption, processField, processFields } = require('./updater');

describe('fields/updater', () => {

  describe('findSelectOption', () => {
    const projectField = {
      name: 'Month',
      options: [
        { id: 'opt1', name: 'January' },
        { id: 'opt2', name: 'February' },
        { id: 'opt3', name: 'March' },
      ]
    };

    const autoValues = {
      month: 'January',
      monthShort: 'Jan',
      week: '04',
      weekWithPrefix: 'Week 4',
    };

    it('should find exact match (case-insensitive)', () => {
      const result = findSelectOption(projectField, 'january', autoValues);
      assert.strictEqual(result.id, 'opt1');
      assert.strictEqual(result.name, 'January');
    });

    it('should return null when no options exist', () => {
      const fieldNoOptions = { name: 'Empty', options: null };
      const result = findSelectOption(fieldNoOptions, 'test', autoValues);
      assert.strictEqual(result, null);
    });

    it('should return null when no match found', () => {
      const nonMonthField = {
        name: 'Priority',  // Not a month/week field
        options: [
          { id: 'opt1', name: 'High' },
          { id: 'opt2', name: 'Low' },
        ]
      };
      const result = findSelectOption(nonMonthField, 'Medium', autoValues);
      assert.strictEqual(result, null);
    });

    it('should try month alternatives for month fields', () => {
      const monthField = {
        name: 'Month Field',
        options: [{ id: 'jan', name: 'Jan' }] // Short form only
      };
      const result = findSelectOption(monthField, 'NotMatching', autoValues);
      assert.strictEqual(result.id, 'jan');
    });

    it('should try week alternatives for week fields', () => {
      const weekField = {
        name: 'Week',
        options: [{ id: 'w4', name: 'Week 4' }]
      };
      const result = findSelectOption(weekField, 'NotMatching', autoValues);
      assert.strictEqual(result.id, 'w4');
    });
  });

  describe('fieldHandlers', () => {
    it('should have handlers for all supported field types', () => {
      const expectedTypes = ['date', 'text', 'number', 'single-select'];
      expectedTypes.forEach(type => {
        assert.ok(fieldHandlers[type], `Handler for "${type}" should exist`);
        assert.strictEqual(typeof fieldHandlers[type], 'function');
      });
    });

    describe('date handler', () => {
      it('should call graphql with correct mutation', async () => {
        const mockOctokit = {
          graphql: mock.fn(() => Promise.resolve({}))
        };
        const params = { projectId: 'proj1', itemId: 'item1', fieldId: 'field1' };
        
        const result = await fieldHandlers.date(mockOctokit, params, '2026-01-22');
        
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.value, '2026-01-22');
        assert.strictEqual(mockOctokit.graphql.mock.callCount(), 1);
      });
    });

    describe('text handler', () => {
      it('should call graphql with correct mutation', async () => {
        const mockOctokit = {
          graphql: mock.fn(() => Promise.resolve({}))
        };
        const params = { projectId: 'proj1', itemId: 'item1', fieldId: 'field1' };
        
        const result = await fieldHandlers.text(mockOctokit, params, 'test value');
        
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.value, 'test value');
      });
    });

    describe('number handler', () => {
      it('should parse and send numeric value', async () => {
        const mockOctokit = {
          graphql: mock.fn(() => Promise.resolve({}))
        };
        const params = { projectId: 'proj1', itemId: 'item1', fieldId: 'field1' };
        
        const result = await fieldHandlers.number(mockOctokit, params, '42.5');
        
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.value, 42.5);
      });

      it('should return error for invalid number', async () => {
        const mockOctokit = {
          graphql: mock.fn(() => Promise.resolve({}))
        };
        const params = { projectId: 'proj1', itemId: 'item1', fieldId: 'field1' };
        
        const result = await fieldHandlers.number(mockOctokit, params, 'not-a-number');
        
        assert.strictEqual(result.success, false);
        assert.ok(result.error.includes('Invalid number'));
      });
    });

    describe('single-select handler', () => {
      it('should find option and update field', async () => {
        const mockOctokit = {
          graphql: mock.fn(() => Promise.resolve({}))
        };
        const params = { projectId: 'proj1', itemId: 'item1', fieldId: 'field1' };
        const projectField = {
          name: 'Status',
          options: [{ id: 'opt1', name: 'Done' }]
        };
        const autoValues = {};
        
        const result = await fieldHandlers['single-select'](
          mockOctokit, params, 'Done', projectField, autoValues
        );
        
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.value, 'Done');
      });

      it('should return error when option not found', async () => {
        const mockOctokit = {
          graphql: mock.fn(() => Promise.resolve({}))
        };
        const params = { projectId: 'proj1', itemId: 'item1', fieldId: 'field1' };
        const projectField = {
          name: 'Status',
          options: [{ id: 'opt1', name: 'Done' }]
        };
        const autoValues = {};
        
        const result = await fieldHandlers['single-select'](
          mockOctokit, params, 'NotFound', projectField, autoValues
        );
        
        assert.strictEqual(result.success, false);
        assert.ok(result.error.includes('not found'));
      });
    });
  });

  describe('processField', () => {
    const mockOctokit = {
      graphql: mock.fn(() => Promise.resolve({}))
    };

    const projectFields = [
      { id: 'field1', name: 'Date', dataType: 'DATE' },
      { id: 'field2', name: 'Status', dataType: 'SINGLE_SELECT', options: [{ id: 'opt1', name: 'Done' }] },
    ];

    const autoValues = { date: '2026-01-22' };
    const resolveAutoValue = (name, type, values) => values.date;

    beforeEach(() => {
      mockOctokit.graphql.mock.resetCalls();
    });

    it('should process a valid field successfully', async () => {
      const fieldConfig = { name: 'Date', type: 'date', value: 'auto' };
      
      const result = await processField(
        mockOctokit, 'proj1', 'item1', projectFields, fieldConfig, autoValues, resolveAutoValue
      );
      
      assert.strictEqual(result.success, true);
      assert.strictEqual(result.field, 'Date');
    });

    it('should return error for non-existent field', async () => {
      const fieldConfig = { name: 'NonExistent', type: 'text', value: 'auto' };
      
      const result = await processField(
        mockOctokit, 'proj1', 'item1', projectFields, fieldConfig, autoValues, resolveAutoValue
      );
      
      assert.strictEqual(result.success, false);
      assert.ok(result.error.includes('not found'));
    });

    it('should return error for unknown field type', async () => {
      const fieldConfig = { name: 'Date', type: 'unknown-type', value: 'auto' };
      
      const result = await processField(
        mockOctokit, 'proj1', 'item1', projectFields, fieldConfig, autoValues, resolveAutoValue
      );
      
      assert.strictEqual(result.success, false);
      assert.ok(result.error.includes('Unknown field type'));
    });

    it('should use literal value when not "auto"', async () => {
      const fieldConfig = { name: 'Date', type: 'date', value: '2025-12-25' };
      
      await processField(
        mockOctokit, 'proj1', 'item1', projectFields, fieldConfig, autoValues, resolveAutoValue
      );
      
      // Check that the graphql was called with the literal value, not the auto value
      const call = mockOctokit.graphql.mock.calls[0];
      assert.ok(call.arguments[1].value === '2025-12-25');
    });
  });

  describe('processFields', () => {
    it('should process multiple fields and return results array', async () => {
      const mockOctokit = {
        graphql: mock.fn(() => Promise.resolve({}))
      };

      const projectFields = [
        { id: 'field1', name: 'Date', dataType: 'DATE' },
        { id: 'field2', name: 'Week', dataType: 'TEXT' },
      ];

      const fieldConfigs = [
        { name: 'Date', type: 'date', value: 'auto' },
        { name: 'Week', type: 'text', value: 'auto' },
      ];

      const autoValues = { date: '2026-01-22', week: '04' };
      const resolveAutoValue = (name, type, values) => 
        name.toLowerCase() === 'date' ? values.date : values.week;

      const results = await processFields(
        mockOctokit, 'proj1', 'item1', projectFields, fieldConfigs, autoValues, resolveAutoValue
      );

      assert.strictEqual(results.length, 2);
      assert.strictEqual(results[0].success, true);
      assert.strictEqual(results[1].success, true);
    });
  });
});
