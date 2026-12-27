/* eslint-env jest */
const flatten = require('../flatten')
const testCases = require('./fixtures/flatten-expand-test-cases.js').common.concat(
  require('./fixtures/flatten-expand-test-cases.js').flatten
)

describe('flatten', function () {
  testCases.forEach(function (testCase) {
    const full = testCase.full
    const flat = testCase.flat
    const opts = testCase.opts

    test('flatten: ' + JSON.stringify(full), function () {
      expect(flatten(full, opts)).toEqual(flat)
    })
  })
})
