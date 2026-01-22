const core = require('@actions/core');

/**
 * Calculate ISO week number for a given date
 * @param {Date} date - The date to calculate the week number for
 * @returns {number} - The ISO week number (1-52/53)
 */
function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

/**
 * Generate all auto values based on current date
 * @param {Date} [date] - Optional date to use (defaults to now)
 * @returns {Object} - Object containing all auto-generated values
 */
function getAutoValues(date = new Date()) {
  const weekNumber = getWeekNumber(date);
  const quarter = Math.ceil((date.getMonth() + 1) / 3);
  
  return {
    // Date formats
    date: date.toISOString().split('T')[0], // YYYY-MM-DD
    
    // Week formats
    week: weekNumber.toString().padStart(2, '0'), // 01-52
    weekWithPrefix: `Week ${weekNumber}`, // Week 1, Week 2, etc.
    
    // Month formats
    month: date.toLocaleString('en-US', { month: 'long' }), // January, February, etc.
    monthShort: date.toLocaleString('en-US', { month: 'short' }), // Jan, Feb, etc.
    monthNumber: (date.getMonth() + 1).toString().padStart(2, '0'), // 01-12
    
    // Year formats
    year: date.getFullYear().toString(), // 2026
    
    // Quarter formats
    quarter: `Q${quarter}`, // Q1, Q2, Q3, Q4
    quarterNumber: quarter.toString(), // 1, 2, 3, 4
    
    // Combined formats
    yearMonth: `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`, // 2026-01
    yearWeek: `${date.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`, // 2026-W04
  };
}

/**
 * Resolve the appropriate auto value based on field name and type
 * @param {string} fieldName - The name of the field
 * @param {string} fieldType - The type of the field (date, text, single-select, etc.)
 * @param {Object} autoValues - The auto values object from getAutoValues()
 * @returns {string} - The resolved auto value
 */
function resolveAutoValue(fieldName, fieldType, autoValues) {
  const nameLower = fieldName.toLowerCase();
  
  // Date field auto values
  if (fieldType === 'date') {
    return autoValues.date;
  }
  
  // Detect by field name for text and single-select
  if (nameLower.includes('week')) {
    return fieldType === 'single-select' ? autoValues.weekWithPrefix : autoValues.week;
  }
  
  if (nameLower.includes('month')) {
    return autoValues.month;
  }
  
  if (nameLower.includes('year')) {
    return autoValues.year;
  }
  
  if (nameLower.includes('quarter')) {
    return autoValues.quarter;
  }
  
  if (nameLower.includes('date') || nameLower.includes('closed')) {
    return autoValues.date;
  }
  
  // Default: return date for unknown auto fields
  core.warning(`Could not determine auto value for field "${fieldName}", using current date`);
  return autoValues.date;
}

module.exports = {
  getWeekNumber,
  getAutoValues,
  resolveAutoValue,
};
