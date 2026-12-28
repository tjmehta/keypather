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

  describe('own __proto__ key', () => {
    const values = {
      'empty object': {},
      'empty array': [],
      date: new Date(0),
      null: null,
      regexp: /a/,
      number: 1
    }
    Object.keys(values).forEach(name => {
      it(`should keep it as a key and not change the prototype of the result (${name})`, () => {
        const obj = Object.defineProperty({ foo: 1 }, '__proto__', {
          value: values[name],
          enumerable: true
        })
        const flat = flatten(obj)
        expect(Object.getPrototypeOf(flat)).toBe(Object.prototype)
        expect(Object.keys(flat)).toEqual(['foo', '__proto__'])
        expect(Object.getOwnPropertyDescriptor(flat, '__proto__')).toEqual({
          value: values[name],
          writable: true,
          enumerable: true,
          configurable: true
        })
      })
    })
  })
})
