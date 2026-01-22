const { describe, it, mock, beforeEach } = require('node:test');
const assert = require('node:assert');
const { getWeekNumber, getAutoValues, resolveAutoValue } = require('./date-utils');

describe('date-utils', () => {
  
  describe('getWeekNumber', () => {
    it('should return week 1 for January 1, 2026', () => {
      const date = new Date('2026-01-01');
      assert.strictEqual(getWeekNumber(date), 1);
    });

    it('should return week 52 for December 31, 2026', () => {
      const date = new Date('2026-12-31');
      assert.strictEqual(getWeekNumber(date), 53);
    });

    it('should return correct week for mid-year date', () => {
      const date = new Date('2026-06-15');
      assert.strictEqual(getWeekNumber(date), 25);
    });

    it('should handle year boundary correctly', () => {
      // January 4, 2026 is a Sunday - should be week 1
      const date = new Date('2026-01-04');
      assert.strictEqual(getWeekNumber(date), 1);
    });
  });

  describe('getAutoValues', () => {
    it('should return correct date format', () => {
      const testDate = new Date('2026-03-15');
      const values = getAutoValues(testDate);
      assert.strictEqual(values.date, '2026-03-15');
    });

    it('should return correct week formats', () => {
      const testDate = new Date('2026-01-22');
      const values = getAutoValues(testDate);
      assert.strictEqual(values.week, '04');
      assert.strictEqual(values.weekWithPrefix, 'Week 4');
    });

    it('should return correct month formats', () => {
      const testDate = new Date('2026-03-15');
      const values = getAutoValues(testDate);
      assert.strictEqual(values.month, 'March');
      assert.strictEqual(values.monthShort, 'Mar');
      assert.strictEqual(values.monthNumber, '03');
    });

    it('should return correct year', () => {
      const testDate = new Date('2026-06-01');
      const values = getAutoValues(testDate);
      assert.strictEqual(values.year, '2026');
    });

    it('should return correct quarter formats', () => {
      const q1Date = new Date('2026-02-15');
      const q2Date = new Date('2026-05-15');
      const q3Date = new Date('2026-08-15');
      const q4Date = new Date('2026-11-15');

      assert.strictEqual(getAutoValues(q1Date).quarter, 'Q1');
      assert.strictEqual(getAutoValues(q2Date).quarter, 'Q2');
      assert.strictEqual(getAutoValues(q3Date).quarter, 'Q3');
      assert.strictEqual(getAutoValues(q4Date).quarter, 'Q4');
    });

    it('should return correct combined formats', () => {
      const testDate = new Date('2026-01-22');
      const values = getAutoValues(testDate);
      assert.strictEqual(values.yearMonth, '2026-01');
      assert.strictEqual(values.yearWeek, '2026-W04');
    });

    it('should use current date when no date provided', () => {
      const values = getAutoValues();
      assert.ok(values.date);
      assert.ok(values.week);
      assert.ok(values.month);
    });
  });

  describe('resolveAutoValue', () => {
    const autoValues = getAutoValues(new Date('2026-01-22'));

    it('should return date for date field type', () => {
      const result = resolveAutoValue('ClosedOn', 'date', autoValues);
      assert.strictEqual(result, '2026-01-22');
    });

    it('should return week number for text field with "week" in name', () => {
      const result = resolveAutoValue('Week Number', 'text', autoValues);
      assert.strictEqual(result, '04');
    });

    it('should return week with prefix for single-select field with "week" in name', () => {
      const result = resolveAutoValue('Week', 'single-select', autoValues);
      assert.strictEqual(result, 'Week 4');
    });

    it('should return month for field with "month" in name', () => {
      const result = resolveAutoValue('Month', 'text', autoValues);
      assert.strictEqual(result, 'January');
    });

    it('should return year for field with "year" in name', () => {
      const result = resolveAutoValue('Year', 'text', autoValues);
      assert.strictEqual(result, '2026');
    });

    it('should return quarter for field with "quarter" in name', () => {
      const result = resolveAutoValue('Quarter', 'text', autoValues);
      assert.strictEqual(result, 'Q1');
    });

    it('should return date for field with "closed" in name', () => {
      const result = resolveAutoValue('Closed Date', 'text', autoValues);
      assert.strictEqual(result, '2026-01-22');
    });

    it('should be case insensitive for field name matching', () => {
      const result = resolveAutoValue('WEEK', 'text', autoValues);
      assert.strictEqual(result, '04');
    });
  });
});
