/* eslint-env jest */
var del = require('../del')
var expand = require('../expand')
var get = require('../get')
var has = require('../has')
var immutableDel = require('../immutable-del')
var immutableSet = require('../immutable-set')
var keypathIn = require('../in')
var set = require('../set')

var hasOwn = Object.prototype.hasOwnProperty
var unsafeKeyRE = /Unsafe key '(__proto__|constructor|prototype)'.*prototype keys are not allowed/
var inheritedRE = /Unsafe key .*cannot traverse inherited property/

function expectNotPolluted () {
  expect(({}).kpPolluted).toBeUndefined()
  expect(hasOwn.call(Object.prototype, 'kpPolluted')).toBe(false)
  expect(hasOwn.call(Function.prototype, 'kpPolluted')).toBe(false)
  expect(hasOwn.call(Object.prototype.hasOwnProperty, 'kpPolluted')).toBe(false)
}

afterEach(function () {
  delete Object.prototype.kpPolluted
  delete Function.prototype.kpPolluted
  delete Object.prototype.hasOwnProperty.kpPolluted
  delete Object.prototype.toString.kpPolluted
})

describe('prototype pollution', function () {
  describe('set', function () {
    var keypaths = [
      '__proto__.kpPolluted',
      'constructor.prototype.kpPolluted',
      '["__proto__"]["kpPolluted"]',
      "['__proto__'].kpPolluted",
      '["constructor"]["prototype"]["kpPolluted"]',
      'foo.__proto__.kpPolluted',
      'foo["__proto__"].kpPolluted'
    ]
    keypaths.forEach(function (keypath) {
      [true, false].forEach(function (force) {
        test('should error: set({ foo: {} }, ' + keypath + ') force: ' + force, function () {
          expect(function () {
            set({ foo: {} }, keypath, true, { force: force })
          }).toThrow(unsafeKeyRE)
          expectNotPolluted()
        })
      })
    })

    test('should error: set(Object, "prototype.kpPolluted")', function () {
      expect(function () {
        set(Object, 'prototype.kpPolluted', true)
      }).toThrow(unsafeKeyRE)
      expectNotPolluted()
    })

    test('should error and not replace prototype: set(obj, "__proto__", val)', function () {
      var obj = {}
      expect(function () {
        set(obj, '__proto__', { kpPolluted: true })
      }).toThrow(unsafeKeyRE)
      expect(Object.getPrototypeOf(obj)).toBe(Object.prototype)
      expect(obj.kpPolluted).toBeUndefined()
    })

    test('should error: set({}, "hasOwnProperty.kpPolluted") (inherited property)', function () {
      expect(function () {
        set({}, 'hasOwnProperty.kpPolluted', true)
      }).toThrow(inheritedRE)
      expectNotPolluted()
    })

    test('should error: set({}, "toString.kpPolluted", val, { force: false })', function () {
      expect(function () {
        set({}, 'toString.kpPolluted', true, { force: false })
      }).toThrow(inheritedRE)
      expect(hasOwn.call(Object.prototype.toString, 'kpPolluted')).toBe(false)
    })

    test('should still set own and missing keys', function () {
      var obj = { foo: { bar: 1 } }
      expect(set(obj, 'foo.bar', 2)).toBe(2)
      expect(set(obj, 'qux.korge', 3)).toBe(3)
      expect(obj).toEqual({ foo: { bar: 2 }, qux: { korge: 3 } })
      var dict = Object.create(null)
      expect(set(dict, 'foo.bar', 1)).toBe(1)
      expect(dict.foo.bar).toBe(1)
    })
  })

  describe('expand', function () {
    var objs = [
      { '__proto__.kpPolluted': true },
      { 'constructor.prototype.kpPolluted': true },
      { '["__proto__"]["kpPolluted"]': true },
      { 'foo.__proto__.kpPolluted': true },
      JSON.parse('{ "__proto__": { "kpPolluted": true } }')
    ]
    objs.forEach(function (obj) {
      test('should error: expand(' + JSON.stringify(obj) + ')', function () {
        expect(function () {
          expand(obj)
        }).toThrow(unsafeKeyRE)
        expectNotPolluted()
      })
    })
  })

  describe('del', function () {
    test('should error and not delete: del({}, "__proto__.hasOwnProperty")', function () {
      var original = Object.prototype.hasOwnProperty
      var err
      try {
        del({}, '__proto__.hasOwnProperty')
      } catch (_err) {
        err = _err
      } finally {
        var deleted = !original.call(Object.prototype, 'hasOwnProperty')
        if (deleted) {
          Object.defineProperty(Object.prototype, 'hasOwnProperty', { // eslint-disable-line no-extend-native
            value: original,
            writable: true,
            configurable: true,
            enumerable: false
          })
        }
      }
      expect(deleted).toBe(false)
      expect(err.message).toMatch(unsafeKeyRE)
    })

    test('should error and not delete: del({}, "constructor.prototype.kpPolluted")', function () {
      Object.prototype.kpPolluted = true // eslint-disable-line no-extend-native
      expect(function () {
        del({}, 'constructor.prototype.kpPolluted')
      }).toThrow(unsafeKeyRE)
      expect(hasOwn.call(Object.prototype, 'kpPolluted')).toBe(true)
    })

    test('should error and not delete: del({}, "toString.name") (inherited property)', function () {
      expect(function () {
        del({}, 'toString.name')
      }).toThrow(inheritedRE)
      expect(Object.prototype.toString.name).toBe('toString')
    })

    test('should still del own keys', function () {
      var obj = { foo: { bar: 1 } }
      expect(del(obj, 'foo.bar')).toBe(true)
      expect(obj).toEqual({ foo: {} })
    })
  })

  describe('immutable-set', function () {
    test('should error: immutableSet({}, "__proto__.kpPolluted")', function () {
      expect(function () {
        immutableSet({}, '__proto__.kpPolluted', true)
      }).toThrow(unsafeKeyRE)
      expectNotPolluted()
    })

    test('should error: immutableSet({}, "constructor.prototype.kpPolluted")', function () {
      expect(function () {
        immutableSet({}, 'constructor.prototype.kpPolluted', true)
      }).toThrow(unsafeKeyRE)
      expectNotPolluted()
    })
  })

  describe('immutable-del', function () {
    test('should error: immutableDel({}, "__proto__.hasOwnProperty")', function () {
      expect(function () {
        immutableDel({}, '__proto__.hasOwnProperty')
      }).toThrow(unsafeKeyRE)
      expect(hasOwn.call(Object.prototype, 'hasOwnProperty')).toBe(true)
    })
  })

  describe('get, has and in', function () {
    var keypaths = [
      '__proto__',
      'constructor',
      'constructor.constructor',
      '["__proto__"]',
      'foo.prototype'
    ]
    keypaths.forEach(function (keypath) {
      test('should error: get, has and in ' + keypath, function () {
        expect(function () { get({ foo: {} }, keypath) }).toThrow(unsafeKeyRE)
        expect(function () { has({ foo: {} }, keypath) }).toThrow(unsafeKeyRE)
        expect(function () { keypathIn({ foo: {} }, keypath) }).toThrow(unsafeKeyRE)
      })
    })
  })
})
