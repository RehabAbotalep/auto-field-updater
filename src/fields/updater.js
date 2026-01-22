const core = require('@actions/core');
const {
  UPDATE_DATE_FIELD,
  UPDATE_TEXT_FIELD,
  UPDATE_NUMBER_FIELD,
  UPDATE_SELECT_FIELD,
} = require('../graphql/mutations');

/**
 * Field type handlers using strategy pattern
 */
const fieldHandlers = {
  date: async (octokit, params, resolvedValue) => {
    await octokit.graphql(UPDATE_DATE_FIELD, { ...params, value: resolvedValue });
    return { success: true, value: resolvedValue };
  },

  text: async (octokit, params, resolvedValue) => {
    await octokit.graphql(UPDATE_TEXT_FIELD, { ...params, value: resolvedValue });
    return { success: true, value: resolvedValue };
  },

  number: async (octokit, params, resolvedValue) => {
    const numValue = parseFloat(resolvedValue);
    if (isNaN(numValue)) {
      return { success: false, error: `Invalid number value: ${resolvedValue}` };
    }
    await octokit.graphql(UPDATE_NUMBER_FIELD, { ...params, value: numValue });
    return { success: true, value: numValue };
  },

  'single-select': async (octokit, params, resolvedValue, projectField, autoValues) => {
    const option = findSelectOption(projectField, resolvedValue, autoValues);
    
    if (!option) {
      const availableOptions = projectField.options?.map(o => o.name).join(', ') || 'none';
      return { 
        success: false, 
        error: `Option "${resolvedValue}" not found. Available: ${availableOptions}` 
      };
    }
    
    await octokit.graphql(UPDATE_SELECT_FIELD, { ...params, optionId: option.id });
    return { success: true, value: option.name };
  },
};

/**
 * Find a matching option in a single-select field
 * @param {Object} projectField - The project field with options
 * @param {string} resolvedValue - The value to match
 * @param {Object} autoValues - Auto values for alternative matching
 * @returns {Object|null} - The matching option or null
 */
function findSelectOption(projectField, resolvedValue, autoValues) {
  if (!projectField.options) return null;

  // Try exact match first (case-insensitive)
  let option = projectField.options.find(opt => 
    opt.name.toLowerCase() === resolvedValue.toLowerCase()
  );

  if (option) return option;

  const fieldNameLower = projectField.name.toLowerCase();

  // Try month alternatives
  if (fieldNameLower.includes('month')) {
    const monthAlternatives = [
      autoValues.month,      // January
      autoValues.monthShort, // Jan
    ];
    for (const alt of monthAlternatives) {
      option = projectField.options.find(opt => 
        opt.name.toLowerCase() === alt.toLowerCase()
      );
      if (option) return option;
    }
  }

  // Try week alternatives
  if (fieldNameLower.includes('week')) {
    const weekAlternatives = [
      autoValues.weekWithPrefix, // Week 4
      autoValues.week,           // 04
      `W${autoValues.week}`,     // W04
    ];
    for (const alt of weekAlternatives) {
      option = projectField.options.find(opt => 
        opt.name.toLowerCase() === alt.toLowerCase()
      );
      if (option) return option;
    }
  }

  return null;
}

/**
 * Process a single field update
 * @param {Object} octokit - GitHub Octokit instance
 * @param {string} projectId - Project ID
 * @param {string} itemId - Item ID
 * @param {Array} projectFields - All project fields
 * @param {Object} fieldConfig - Field configuration
 * @param {Object} autoValues - Auto-generated values
 * @param {Function} resolveAutoValue - Function to resolve auto values
 * @returns {Object} - Result object with success status
 */
async function processField(octokit, projectId, itemId, projectFields, fieldConfig, autoValues, resolveAutoValue) {
  const { name, type, value } = fieldConfig;
  
  // Find the field in the project
  const projectField = projectFields.find(f => f.name === name);
  if (!projectField) {
    core.warning(`Field "${name}" not found in project`);
    return { success: false, field: name, error: 'Field not found' };
  }

  // Resolve the value (handle 'auto')
  const resolvedValue = value.toLowerCase() === 'auto' 
    ? resolveAutoValue(name, type, autoValues)
    : value;

  core.info(`Processing field "${name}" (${type}) with value "${resolvedValue}"`);

  // Get the handler for this field type
  const handler = fieldHandlers[type];
  if (!handler) {
    core.warning(`Unknown field type "${type}" for field "${name}"`);
    return { success: false, field: name, error: `Unknown field type: ${type}` };
  }

  try {
    const params = { projectId, itemId, fieldId: projectField.id };
    const result = await handler(octokit, params, resolvedValue, projectField, autoValues);
    
    if (result.success) {
      core.info(`✓ Updated "${name}" to "${result.value}"`);
    } else {
      core.warning(`Failed to update "${name}": ${result.error}`);
    }
    
    return { ...result, field: name };
  } catch (error) {
    core.warning(`Failed to update field "${name}": ${error.message}`);
    return { success: false, field: name, error: error.message };
  }
}

/**
 * Process multiple fields
 * @param {Object} octokit - GitHub Octokit instance
 * @param {string} projectId - Project ID
 * @param {string} itemId - Item ID
 * @param {Array} projectFields - All project fields
 * @param {Array} fieldConfigs - Array of field configurations
 * @param {Object} autoValues - Auto-generated values
 * @param {Function} resolveAutoValue - Function to resolve auto values
 * @returns {Array} - Array of results
 */
async function processFields(octokit, projectId, itemId, projectFields, fieldConfigs, autoValues, resolveAutoValue) {
  const results = [];
  
  for (const fieldConfig of fieldConfigs) {
    const result = await processField(
      octokit, 
      projectId, 
      itemId, 
      projectFields, 
      fieldConfig, 
      autoValues, 
      resolveAutoValue
    );
    results.push(result);
  }
  
  return results;
}

module.exports = {
  fieldHandlers,
  findSelectOption,
  processField,
  processFields,
};
