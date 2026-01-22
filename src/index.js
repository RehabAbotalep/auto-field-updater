const core = require('@actions/core');
const github = require('@actions/github');

// Import modular components
const { loadConfig, getDefaultConfig, validateConfig } = require('./config');
const { getAutoValues, resolveAutoValue } = require('./date-utils');
const { processFields } = require('./fields/updater');
const { getProjectData, getProjectItemForIssue, getProjectFields } = require('./github-api');

/**
 * Main entry point for the GitHub Action
 */
async function run() {
  try {
    // Parse inputs
    const inputs = parseInputs();
    const { token, projectNumber, organization, configPath } = inputs;

    const octokit = github.getOctokit(token);
    const context = github.context;

    // Validate event
    if (!validateEvent(context)) {
      return;
    }

    const issue = context.payload.issue;
    core.info(`Processing closed issue #${issue.number}: ${issue.title}`);

    // Load and validate configuration
    const config = loadAndValidateConfig(configPath);
    core.info(`Loaded ${config.fields.length} field(s) from configuration`);

    // Get current date information for auto values
    const autoValues = getAutoValues();

    // Determine if we're working with an org or user project
    const owner = organization || context.repo.owner;
    const isOrg = !!organization;

    // Get project information
    const projectData = await getProjectData(octokit, owner, projectNumber, isOrg);
    if (!projectData) {
      core.setFailed(`Could not find project #${projectNumber}`);
      return;
    }

    core.info(`Found project: ${projectData.title}`);

    // Get the project item for this issue
    const projectItem = await getProjectItemForIssue(octokit, projectData.id, issue.node_id);
    if (!projectItem) {
      core.warning(`Issue #${issue.number} is not linked to project #${projectNumber}`);
      return;
    }

    core.info(`Found project item: ${projectItem.id}`);

    // Get field information from the project
    const projectFields = await getProjectFields(octokit, projectData.id);

    // Process all configured fields
    const results = await processFields(
      octokit,
      projectData.id,
      projectItem.id,
      projectFields,
      config.fields,
      autoValues,
      resolveAutoValue
    );

    // Log summary
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;
    
    if (failCount > 0) {
      core.warning(`Completed with ${successCount} successful and ${failCount} failed field updates`);
    } else {
      core.info(`Successfully updated ${successCount} issue field(s)!`);
    }

  } catch (error) {
    core.setFailed(`Action failed: ${error.message}`);
  }
}

/**
 * Parse and validate action inputs
 * @returns {Object} - Parsed inputs
 */
function parseInputs() {
  return {
    token: core.getInput('github-token', { required: true }),
    projectNumber: parseInt(core.getInput('project-number', { required: true }), 10),
    organization: core.getInput('organization'),
    configPath: core.getInput('config-file') || '.github/field-config.json',
  };
}

/**
 * Validate the GitHub event context
 * @param {Object} context - GitHub context
 * @returns {boolean} - Whether the event is valid
 */
function validateEvent(context) {
  if (context.payload.action !== 'closed') {
    core.info('Issue was not closed, skipping...');
    return false;
  }

  if (!context.payload.issue) {
    core.setFailed('No issue found in the event payload');
    return false;
  }

  return true;
}

/**
 * Load configuration from file or use defaults
 * @param {string} configPath - Path to configuration file
 * @returns {Object} - Configuration object
 */
function loadAndValidateConfig(configPath) {
  let config = loadConfig(configPath);
  
  if (!config || !config.fields || config.fields.length === 0) {
    core.info(`No config file found at ${configPath}, using default fields (Date, Week, Month)`);
    return getDefaultConfig();
  }

  const validation = validateConfig(config);
  if (!validation.isValid) {
    core.warning(`Config validation warnings: ${validation.errors.join('; ')}`);
  }

  return config;
}

run();
