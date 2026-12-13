import assert from "node:assert/strict";
import {
  parseClosedDays,
  wibDateStr,
  wibWeekday,
  isClosedOn,
  getClosedDatesInMonth,
  getOpenDaysInMonth,
  dailyShareForDate,
  intersectClosedDays,
} from "../lib/closed-days";

// Dec 2026 [1]
assert.deepEqual(getClosedDatesInMonth(2026, 12, [1]), ["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"]);
assert.equal(getOpenDaysInMonth(2026, 12, [1]), 27);
// Mar 2027 [1]
assert.deepEqual(getClosedDatesInMonth(2027, 3, [1]), ["2027-03-01", "2027-03-08", "2027-03-15", "2027-03-22", "2027-03-29"]);
assert.equal(getOpenDaysInMonth(2027, 3, [1]), 26);
assert.equal(getOpenDaysInMonth(2027, 2, [1]), 24);
assert.equal(getOpenDaysInMonth(2026, 12, []), 31);
assert.equal(getOpenDaysInMonth(2026, 12, [0, 1]), 23);

// Timezone WIB
const a = new Date("2026-12-06T17:00:00Z");
assert.equal(wibDateStr(a), "2026-12-07");
assert.equal(wibWeekday(a), 1);
assert.equal(isClosedOn(a, [1]), true);
assert.equal(isClosedOn(new Date("2026-12-06T16:59:59Z"), [1]), false);

// Daily share
assert.equal(dailyShareForDate(2_700_000, "2026-12-07", [1]), 0);
assert.equal(dailyShareForDate(2_700_000, "2026-12-08", [1]), 100_000);
let sum = 0;
for (let d = 1; d <= 31; d++) sum += dailyShareForDate(2_700_000, `2026-12-${String(d).padStart(2, "0")}`, [1]);
assert.equal(Math.round(sum), 2_700_000);

// Parse / intersect
assert.deepEqual(parseClosedDays('[1,1,9,"x"]'), [1]);
assert.deepEqual(parseClosedDays(null), []);
assert.deepEqual(intersectClosedDays([[1], [1, 0]]), [1]);

console.log("OK");
