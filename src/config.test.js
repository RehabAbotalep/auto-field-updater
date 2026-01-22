const { describe, it, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const os = require('os');

const { 
  loadConfig, 
  getDefaultConfig, 
  validateFieldConfig, 
  validateConfig,
  DEFAULT_CONFIG 
} = require('./config');

describe('config', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'config-test-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  describe('getDefaultConfig', () => {
    it('should return default configuration with 3 fields', () => {
      const config = getDefaultConfig();
      assert.strictEqual(config.fields.length, 3);
    });

    it('should include Date, Week, and Month fields', () => {
      const config = getDefaultConfig();
      const fieldNames = config.fields.map(f => f.name);
      assert.deepStrictEqual(fieldNames, ['Date', 'Week', 'Month']);
    });

    it('should return a new object each time', () => {
      const config1 = getDefaultConfig();
      const config2 = getDefaultConfig();
      assert.notStrictEqual(config1, config2);
    });
  });

  describe('loadConfig', () => {
    it('should return null for non-existent file', () => {
      const result = loadConfig('/non/existent/path/config.json');
      assert.strictEqual(result, null);
    });

    it('should load valid JSON config file', () => {
      const configPath = path.join(tempDir, 'config.json');
      const testConfig = { fields: [{ name: 'Test', type: 'text', value: 'auto' }] };
      fs.writeFileSync(configPath, JSON.stringify(testConfig));

      const result = loadConfig(configPath);
      assert.deepStrictEqual(result, testConfig);
    });

    it('should return null for invalid JSON', () => {
      const configPath = path.join(tempDir, 'invalid.json');
      fs.writeFileSync(configPath, 'not valid json {{{');

      const result = loadConfig(configPath);
      assert.strictEqual(result, null);
    });

    it('should handle relative paths with GITHUB_WORKSPACE', () => {
      const originalWorkspace = process.env.GITHUB_WORKSPACE;
      process.env.GITHUB_WORKSPACE = tempDir;

      const configPath = path.join(tempDir, 'relative-config.json');
      const testConfig = { fields: [] };
      fs.writeFileSync(configPath, JSON.stringify(testConfig));

      const result = loadConfig('relative-config.json');
      assert.deepStrictEqual(result, testConfig);

      process.env.GITHUB_WORKSPACE = originalWorkspace;
    });
  });

  describe('validateFieldConfig', () => {
    it('should validate a correct field config', () => {
      const field = { name: 'Date', type: 'date', value: 'auto' };
      const result = validateFieldConfig(field);
      assert.strictEqual(result.isValid, true);
      assert.strictEqual(result.errors.length, 0);
    });

    it('should reject field without name', () => {
      const field = { type: 'date', value: 'auto' };
      const result = validateFieldConfig(field);
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some(e => e.includes('name')));
    });

    it('should reject field with invalid type', () => {
      const field = { name: 'Test', type: 'invalid-type', value: 'auto' };
      const result = validateFieldConfig(field);
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some(e => e.includes('type')));
    });

    it('should reject field without value', () => {
      const field = { name: 'Test', type: 'text' };
      const result = validateFieldConfig(field);
      assert.strictEqual(result.isValid, false);
      assert.ok(result.errors.some(e => e.includes('value')));
    });

    it('should accept all valid field types', () => {
      const validTypes = ['date', 'text', 'number', 'single-select'];
      
      validTypes.forEach(type => {
        const field = { name: 'Test', type, value: 'auto' };
        const result = validateFieldConfig(field);
        assert.strictEqual(result.isValid, true, `Type "${type}" should be valid`);
      });
    });
  });

  describe('validateConfig', () => {
    it('should validate a correct config', () => {
      const config = {
        fields: [
          { name: 'Date', type: 'date', value: 'auto' },
          { name: 'Week', type: 'text', value: 'auto' },
        ]
      };
      const result = validateConfig(config);
      assert.strictEqual(result.isValid, true);
    });

    it('should reject null config', () => {
      const result = validateConfig(null);
      assert.strictEqual(result.isValid, false);
    });

    it('should reject config without fields array', () => {
      const result = validateConfig({ notFields: [] });
      assert.strictEqual(result.isValid, false);
    });

    it('should reject config with empty fields array', () => {
      const result = validateConfig({ fields: [] });
      assert.strictEqual(result.isValid, false);
    });

    it('should collect errors from invalid fields', () => {
      const config = {
        fields: [
          { name: 'Valid', type: 'text', value: 'auto' },
          { type: 'text', value: 'auto' }, // missing name
          { name: 'Invalid Type', type: 'bad', value: 'auto' },
        ]
      };
      const result = validateConfig(config);
      assert.strictEqual(result.isValid, false);
      assert.strictEqual(result.errors.length, 2);
    });
  });
});
