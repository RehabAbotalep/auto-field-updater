const core = require('@actions/core');
const fs = require('fs');
const path = require('path');

/**
 * Default field configuration when no config file is found
 */
const DEFAULT_CONFIG = {
  fields: [
    { name: 'Date', type: 'date', value: 'auto' },
    { name: 'Week', type: 'text', value: 'auto' },
    { name: 'Month', type: 'single-select', value: 'auto' }
  ]
};

/**
 * Load configuration from a JSON file
 * @param {string} configPath - Path to the configuration file
 * @returns {Object|null} - The configuration object or null if not found
 */
function loadConfig(configPath) {
  try {
    // Handle both absolute and relative paths
    const fullPath = path.isAbsolute(configPath) 
      ? configPath 
      : path.join(process.env.GITHUB_WORKSPACE || process.cwd(), configPath);

    if (!fs.existsSync(fullPath)) {
      return null;
    }

    const content = fs.readFileSync(fullPath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    core.warning(`Failed to load config: ${error.message}`);
    return null;
  }
}

/**
 * Get the default configuration
 * @returns {Object} - The default configuration object
 */
function getDefaultConfig() {
  return { ...DEFAULT_CONFIG };
}

/**
 * Validate a field configuration object
 * @param {Object} fieldConfig - The field configuration to validate
 * @returns {Object} - Validation result with isValid and errors array
 */
function validateFieldConfig(fieldConfig) {
  const errors = [];
  const validTypes = ['date', 'text', 'number', 'single-select'];

  if (!fieldConfig.name || typeof fieldConfig.name !== 'string') {
    errors.push('Field must have a valid "name" property');
  }

  if (!fieldConfig.type || !validTypes.includes(fieldConfig.type)) {
    errors.push(`Field must have a valid "type" property (one of: ${validTypes.join(', ')})`);
  }

  if (fieldConfig.value === undefined || fieldConfig.value === null) {
    errors.push('Field must have a "value" property');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate the entire configuration object
 * @param {Object} config - The configuration object to validate
 * @returns {Object} - Validation result with isValid and errors array
 */
function validateConfig(config) {
  const errors = [];

  if (!config || typeof config !== 'object') {
    return { isValid: false, errors: ['Config must be a valid object'] };
  }

  if (!Array.isArray(config.fields)) {
    return { isValid: false, errors: ['Config must have a "fields" array'] };
  }

  if (config.fields.length === 0) {
    return { isValid: false, errors: ['Config must have at least one field'] };
  }

  config.fields.forEach((field, index) => {
    const fieldValidation = validateFieldConfig(field);
    if (!fieldValidation.isValid) {
      errors.push(`Field at index ${index}: ${fieldValidation.errors.join(', ')}`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  DEFAULT_CONFIG,
  loadConfig,
  getDefaultConfig,
  validateFieldConfig,
  validateConfig,
};
