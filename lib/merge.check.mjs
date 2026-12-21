// Run: node lib/merge.check.mjs
import assert from "node:assert/strict";
import { mergeRecords } from "./merge.js";

const a1 = { id: "a", content: "old", lastModified: 1 };
const a2 = { id: "a", content: "new", lastModified: 2 };
const b = { id: "b", content: "only local", lastModified: 5 };
const cDeleted = { id: "c", deleted: true, lastModified: 9 };
const c = { id: "c", content: "stale", lastModified: 3 };

// newer local wins and is pushed; newer remote is pulled
let m = mergeRecords({ a: a2, b }, { a: a1 });
assert.deepEqual(m.merged, { a: a2, b });
assert.equal(m.push, true);
assert.deepEqual(m.pull, []);

m = mergeRecords({ a: a1 }, { a: a2 });
assert.deepEqual(m.pull, [a2]);
assert.equal(m.push, false);

// a deletion on another device removes the local copy
m = mergeRecords({ c }, { c: cDeleted });
assert.deepEqual(m.pull, [cDeleted]);

// equal timestamps: nothing to do
m = mergeRecords({ a: a1 }, { a: a1 });
assert.deepEqual([m.pull, m.push], [[], false]);

console.log("merge ok");
