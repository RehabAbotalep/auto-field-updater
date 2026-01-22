// Simple test to verify date/week/month logic
// Run with: node src/test-logic.js

function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Test with current date
const now = new Date();
const currentDate = now.toISOString().split('T')[0];
const weekNumber = getWeekNumber(now).toString().padStart(2, '0');
const monthName = now.toLocaleString('en-US', { month: 'long' });
const monthShort = now.toLocaleString('en-US', { month: 'short' });

console.log('=== Date/Week/Month Logic Test ===\n');
console.log(`Current Date: ${now.toDateString()}`);
console.log('');
console.log('Values that would be set:');
console.log(`  Date field  → ${currentDate}`);
console.log(`  Week field  → ${weekNumber}`);
console.log(`  Month field → ${monthName} (or ${monthShort})`);
console.log('');

// Test with specific dates
console.log('=== Additional Test Cases ===\n');

const testDates = [
  new Date('2026-01-01'),
  new Date('2026-03-15'),
  new Date('2026-06-30'),
  new Date('2026-12-31'),
];

testDates.forEach(date => {
  console.log(`${date.toDateString()}:`);
  console.log(`  Date: ${date.toISOString().split('T')[0]}`);
  console.log(`  Week: ${getWeekNumber(date).toString().padStart(2, '0')}`);
  console.log(`  Month: ${date.toLocaleString('en-US', { month: 'long' })} / ${date.toLocaleString('en-US', { month: 'short' })}`);
  console.log('');
});
