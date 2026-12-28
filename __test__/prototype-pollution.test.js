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
var unsafeKeyRE = /Unsafe key '(__proto__|constructor|prototype)'/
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

class User {
  constructor () {
    this._profile = { name: 'a' }
  }

  get profile () {
    return this._profile
  }
}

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

    test('should change the prototype of a class passed in: set(Klass, "prototype.foo")', function () {
      function Klass () {}
      expect(set(Klass, 'prototype.foo', 1)).toBe(1)
      expect(set(Klass, '["prototype"].bar.qux', 2)).toBe(2)
      expect(new Klass().foo).toBe(1)
      expect(new Klass().bar).toEqual({ qux: 2 })
      expect(del(Klass, 'prototype.foo')).toBe(true)
      expect(new Klass().foo).toBeUndefined()
      var proto = { korge: 3 }
      set(Klass, 'prototype', proto)
      expect(Klass.prototype).toBe(proto)
    })

    test('should error past the prototype of a class passed in', function () {
      class Base {}
      class Klass extends Base {}
      ;[
        'prototype.__proto__.kpPolluted',
        'prototype.constructor.prototype.kpPolluted',
        'prototype.toString.kpPolluted',
        '__proto__.prototype.kpPolluted',
        'constructor.prototype.kpPolluted'
      ].forEach(function (keypath) {
        expect(function () { set(Klass, keypath, true) }).toThrow(/^Unsafe key /)
        expect(function () { del(Klass, keypath) }).toThrow(/^Unsafe key /)
      })
      expect(new Base().kpPolluted).toBeUndefined()
      expect(new Klass().kpPolluted).toBeUndefined()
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

    test('should set own keys named constructor and prototype', function () {
      var obj = { constructor: { name: 'a' }, prototype: { stage: 'alpha' } }
      set(obj, 'constructor.name', 'b')
      set(obj, 'prototype.stage', 'beta')
      expect(obj).toEqual({ constructor: { name: 'b' }, prototype: { stage: 'beta' } })
      obj = {}
      set(obj, 'constructor', 'c')
      expect(hasOwn.call(obj, 'constructor')).toBe(true)
      expect(obj.constructor).toBe('c')
    })

    test('should set and del through a class getter', function () {
      var user = new User()
      expect(set(user, 'profile.name', 'b')).toBe('b')
      expect(user._profile).toEqual({ name: 'b' })
      expect(del(user, 'profile.name')).toBe(true)
      expect(user._profile).toEqual({})
    })

    test('should set and del through an object inherited from defaults or a class', function () {
      function Klass () {}
      Klass.prototype.config = { a: 1 }
      ;[Object.create({ config: { a: 1 } }), new Klass()].forEach(function (obj) {
        set(obj, 'config.a', 2)
        expect(obj.config).toEqual({ a: 2 })
        expect(hasOwn.call(obj, 'config')).toBe(false)
        del(obj, 'config.a')
        expect(obj.config).toEqual({})
      })
    })

    test('should error for an inherited function or prototype', function () {
      function Klass () {}
      function Parent () {}
      Klass.prototype.parent = Parent.prototype
      expect(function () { set(new Klass(), 'parent.foo', 1) }).toThrow(inheritedRE)
      expect(function () { del(new Klass(), 'parent.constructor') }).toThrow(inheritedRE)
      expect(function () { set(Object.create({ p: Object.prototype }), 'p.kpPolluted', 1) }).toThrow(inheritedRE)
      expect(new Parent().foo).toBeUndefined()
      expectNotPolluted()
      Klass.prototype.method = function () {}
      expect(function () { set(new Klass(), 'method.foo', 1) }).toThrow(inheritedRE)
      expect(function () { set(Object.create(Klass), 'prototype.foo', 1) }).toThrow(inheritedRE)
      expect(Klass.prototype.method.foo).toBeUndefined()
      expect(new Klass().foo).toBeUndefined()
    })

    test('should error for a class reached by the keypath: set(obj, "Klass.prototype.foo")', function () {
      function Klass () {}
      expect(function () {
        set({ Klass: Klass }, 'Klass.prototype.foo', 1)
      }).toThrow(unsafeKeyRE)
      expect(new Klass().foo).toBeUndefined()
    })

    test('should error for a primitive that becomes an object: set({ foo: 1 }, "foo.toString.kpPolluted")', function () {
      expect(function () {
        set({ foo: 1 }, 'foo.toString.kpPolluted', true)
      }).toThrow(inheritedRE)
      expect(hasOwn.call(Object.prototype.toString, 'kpPolluted')).toBe(false)
    })
  })

  describe('allowPrototypeKeys', function () {
    var opts = { allowPrototypeKeys: true }

    test('should let set and del change a class prototype', function () {
      function Klass () {}
      set(Klass, 'prototype.foo', 1, opts)
      expect(new Klass().foo).toBe(1)
      del(Klass, 'prototype.foo', opts)
      expect(new Klass().foo).toBeUndefined()
    })

    test('should let set and del change an inherited object', function () {
      var defaults = { config: { a: 1 } }
      var obj = Object.create(defaults)
      set(obj, 'config.a', 2, opts)
      expect(defaults.config).toEqual({ a: 2 })
      del(obj, 'config.a', opts)
      expect(defaults.config).toEqual({})
    })

    test('should let set change the prototype of an object', function () {
      var obj = {}
      set(obj, '__proto__', { inherited: 1 }, opts)
      expect(obj.inherited).toBe(1)
      expect(hasOwn.call(obj, 'inherited')).toBe(false)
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
    // reads cannot change a prototype, so they are not restricted
    test('should read constructor, prototype and __proto__ like any other key', function () {
      var obj = { constructor: { name: 'x' }, prototype: { stage: 'beta' } }
      expect(get(obj, 'constructor.name')).toBe('x')
      expect(get(obj, 'prototype.stage')).toBe('beta')
      expect(has(obj, 'prototype')).toBe(true)
      expect(get({}, 'constructor')).toBe(Object)
      expect(get({}, '__proto__')).toBe(Object.prototype)
      expect(has({}, 'constructor')).toBe(false)
      expect(keypathIn({}, 'constructor')).toBe(true)
    })

    test('should still read other inherited properties', function () {
      expect(get(Object.create({ a: { b: 1 } }), 'a.b')).toBe(1)
      expect(keypathIn({}, 'toString')).toBe(true)
      expect(has({}, 'toString')).toBe(false)
      expect(get({ foo: { bar: 1 } }, 'foo.bar')).toBe(1)
    })
  })
})
