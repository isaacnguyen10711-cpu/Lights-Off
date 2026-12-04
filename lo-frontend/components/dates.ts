// oldest night you can still log or edit, same rule as the backend.
// go back 1 day so last month stays open on the 1st, then it locks on the 2nd
export function getOldestNightAllowedToLog() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  // 1st of yesterday's month, like "2026-11-01"
  const firstOfMonth = new Date(yesterday.getFullYear(), yesterday.getMonth(), 1);
  return firstOfMonth.toLocaleDateString("en-CA");
}
