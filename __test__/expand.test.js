/* eslint-env jest */
const expand = require('../expand')
const testCases = require('./fixtures/flatten-expand-test-cases.js').common

describe('expand', function () {
  testCases.forEach(function (testCase) {
    const full = testCase.full
    const flat = testCase.flat
    const opts = testCase.opts
    const expandAssert = testCase.expandAssert

    test('expand: ' + JSON.stringify(flat), function () {
      const result = expand(flat, opts)
      expect(result).toEqual(full)
      if (expandAssert) expandAssert(testCase, result)
    })
  })
})
