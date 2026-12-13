const assert = require("node:assert/strict");

function validProjectName(name) {
    return name.trim().length > 0;
}

assert.equal(validProjectName("Test Project"), true);
assert.equal(validProjectName(""), false);
assert.equal(validProjectName("   "), false);

console.log("All 3 validation tests passed");