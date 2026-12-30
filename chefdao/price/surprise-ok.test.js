// node chefdao/price/surprise-ok.test.js
var ok = require("./surprise-ok.js"), assert = require("assert");
var three = ["2027-01-01T10:00:00+08:00", "2027-01-02T10:00:00+08:00", "2027-01-05T10:00:00+08:00"];
assert.strictEqual(ok(three, [], false), true);
assert.strictEqual(ok(three.slice(0, 2), [], false), false);
assert.strictEqual(ok(["2027-01-01T01:00:00+08:00", "2027-01-01T23:00:00+08:00", "2027-01-02T10:00:00+08:00"], [], false), false);
assert.strictEqual(ok(["2027-01-01T23:59:00+08:00", "2027-01-02T00:01:00+08:00", "2027-01-03T00:00:00+08:00"], [], false), true);
assert.strictEqual(ok(three, [{ id: 1 }], false), false);
assert.strictEqual(ok(three, [], true), false);
assert.strictEqual(ok(null, null, false), false);
assert.strictEqual(ok(["x", "y", "z"], [], false), false);
console.log("8 项通过");
