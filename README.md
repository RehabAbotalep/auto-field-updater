# Auto Field Updater

[![GitHub Action](https://img.shields.io/badge/GitHub-Action-blue?logo=github)](https://github.com/features/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A GitHub Action that automatically updates custom project fields when issues are closed. Perfect for tracking completion dates, weeks, months, and other time-based metrics in GitHub Projects.

## Features

- 🗓️ **Auto Date Fields** - Automatically set the closure date
- 📅 **Week Tracking** - Track which week issues were closed
- 📆 **Month Tracking** - Track completion month (supports single-select dropdowns)
- 🔢 **Number Fields** - Set numeric values
- 📝 **Text Fields** - Set custom text values
- ⚙️ **Configurable** - Fully customizable via JSON configuration

## Quick Start

### 1. Create a workflow file

Create `.github/workflows/auto-field-updater.yml`:

```yaml
name: Auto Update Project Fields

on:
  issues:
    types: [closed]

jobs:
  update-fields:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: RehabAbotalep/auto-field-updater@v1
        with:
          github-token: ${{ secrets.PROJECT_TOKEN }}
          project-number: 1
          organization: your-org-name  # Optional: omit for user projects
```

### 2. Create a configuration file (optional)

Create `.github/field-config.json`:

```json
{
  "fields": [
    {
      "name": "Date",
      "type": "date",
      "value": "auto"
    },
    {
      "name": "Week",
      "type": "text",
      "value": "auto"
    },
    {
      "name": "Month",
      "type": "single-select",
      "value": "auto"
    }
  ]
}
```

### 3. Create a GitHub Token

**For organization projects**, create a fine-grained personal access token:
| Permission Type | Permission | Access Level |
|-----------------|------------|--------------|
| Repository | `Issues` | Read |
| Organization | `Projects` | Read and write |

**For user projects**, create a classic personal access token with these scopes:
- `repo`
- `project`

Add the token as a repository secret named `PROJECT_TOKEN`.

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `github-token` | GitHub token with project access | Yes | - |
| `project-number` | The project number (from URL) | Yes | - |
| `organization` | Organization name (for org projects) | No | `''` |
| `config-file` | Path to configuration file | No | `.github/field-config.json` |

## Configuration

### Field Types

| Type | Description | Auto Value |
|------|-------------|------------|
| `date` | Date picker field | Current date (`YYYY-MM-DD`) |
| `text` | Plain text field | Based on field name |
| `number` | Numeric field | Must specify value |
| `single-select` | Dropdown selection | Based on field name |

### Auto Values

When `value` is set to `"auto"`, the action determines the value based on the field name:

| Field Name Contains | Auto Value Example |
|---------------------|-------------------|
| `date`, `closed` | `2026-01-22` |
| `week` | `04` (text) or `Week 4` (single-select) |
| `month` | `January` |
| `year` | `2026` |
| `quarter` | `Q1` |

### Example Configurations

#### Track closure date and month:
```json
{
  "fields": [
    { "name": "Date", "type": "date", "value": "auto" },
    { "name": "Month", "type": "single-select", "value": "auto" }
  ]
}
```

#### Set a specific status:
```json
{
  "fields": [
    { "name": "Resolution", "type": "single-select", "value": "Completed" },
    { "name": "Points", "type": "number", "value": "1" }
  ]
}
```

## Project Structure

```
src/
├── index.js              # Main entry point
├── config.js             # Configuration loading & validation
├── date-utils.js         # Date utilities
├── github-api.js         # GitHub API layer
├── graphql/
│   ├── queries.js        # GraphQL queries
│   └── mutations.js      # GraphQL mutations
└── fields/
    └── updater.js        # Field update logic
```

## Development

### Prerequisites

- Node.js 20+
- npm

### Setup

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build for distribution
npm run build
```

### Testing

The project uses Node.js built-in test runner:

```bash
npm test
```

## Troubleshooting

### "Could not find project #X"
- Verify the project number in the URL (e.g., `https://github.com/orgs/my-org/projects/1` → project number is `1`)
- Ensure your token has `project` scope access

### "Issue is not linked to project"
- Make sure the issue is added to the project before closing it

### "Option not found in field"
- Check that the option name in your config matches exactly (case-insensitive) with the project field options

## License

MIT © [Rehab Ragab](LICENSE)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
