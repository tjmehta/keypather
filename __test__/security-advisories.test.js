/* eslint-env jest */
// Regression tests for the proof-of-concept code in the private security
// advisory reports (GHSA-46vc-4cvh-vv8j, GHSA-h8r4-6v7h-8prm,
// GHSA-4pg9-p7rc-mpcr, GHSA-jcmq-gm6w-m388, GHSA-qxvm-w5xp-cjhw) and in
// PR #43 (huntr.dev). Each test runs the reported calls, restores any
// built-in the call changed, and then asserts that nothing changed.
var del = require('../del')
var expand = require('../expand')
var get = require('../get')
var immutableDel = require('../immutable-del')
var immutableSet = require('../immutable-set')
var set = require('../set')

var getOwnPropertyNames = Object.getOwnPropertyNames
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor
var defineProperty = Object.defineProperty
var unsafeKeyRE = /^Unsafe key /

var BUILT_INS = [
  ['Object.prototype', Object.prototype],
  ['Function.prototype', Function.prototype],
  ['Array.prototype', Array.prototype],
  ['Object.prototype.toString', Object.prototype.toString],
  ['Object.prototype.hasOwnProperty', Object.prototype.hasOwnProperty]
]

function snapshot () {
  return BUILT_INS.map(function (entry) {
    var obj = entry[1]
    // a Map, so that '__proto__' is stored like any other name
    var descriptors = new Map()
    getOwnPropertyNames(obj).forEach(function (name) {
      descriptors.set(name, getOwnPropertyDescriptor(obj, name))
    })
    return { name: entry[0], obj: obj, descriptors: descriptors }
  })
}

// restores every snapshotted built-in and returns the names that changed
function restore (snap) {
  var changed = []
  snap.forEach(function (item) {
    var obj = item.obj
    var before = item.descriptors
    getOwnPropertyNames(obj).forEach(function (name) {
      if (!before.has(name)) {
        changed.push(item.name + '.' + name + ' (added)')
        delete obj[name]
      }
    })
    before.forEach(function (was, name) {
      var now = getOwnPropertyDescriptor(obj, name)
      var same = now &&
        now.value === was.value &&
        now.get === was.get &&
        now.set === was.set
      if (!same) {
        changed.push(item.name + '.' + name + (now ? ' (changed)' : ' (deleted)'))
        defineProperty(obj, name, was)
      }
    })
  })
  return changed
}

// runs a PoC; returns { changed: [...built-ins it modified], errors: [...] }
function runPoc (calls) {
  var snap = snapshot()
  var errors = []
  try {
    calls.forEach(function (call) {
      try {
        call()
      } catch (err) {
        errors.push(err)
      }
    })
  } finally {
    var changed = restore(snap)
  }
  return { changed: changed, errors: errors }
}

function expectBlocked (calls) {
  var result = runPoc(calls)
  expect(result.changed).toEqual([])
  expect(result.errors.length).toBe(calls.length)
  result.errors.forEach(function (err) {
    expect(err.message).toMatch(unsafeKeyRE)
  })
}

describe('security advisory proofs of concept', function () {
  test('GHSA-46vc-4cvh-vv8j: set() via __proto__, quoted bracket and constructor.prototype', function () {
    var target = {}
    expectBlocked([
      function () { set(target, '__proto__.isAdmin', true) },
      function () { set(target, "['__proto__']['role']", 'superadmin') },
      function () { set(target, 'constructor.prototype.status', 'polluted') }
    ])
    expect(({}).isAdmin).toBeUndefined()
    expect(({}).role).toBeUndefined()
    expect(({}).status).toBeUndefined()
  })

  // the report uses the 1.x/2.x factory API (require('keypather')()), which
  // 3.x does not have; these are the same calls through the 3.x set()
  test('GHSA-h8r4-6v7h-8prm: set() via __proto__ and constructor.prototype', function () {
    expectBlocked([
      function () { set({}, '__proto__.polluted', 'PWNED') },
      function () { set({}, 'constructor.prototype.polluted', 'PWNED') }
    ])
    expect(({}).polluted).toBeUndefined()
  })

  test('GHSA-4pg9-p7rc-mpcr: set() via __proto__ and constructor.prototype', function () {
    expectBlocked([
      function () { set({}, '__proto__.polluted', 'pwned') },
      function () { set({}, 'constructor.prototype.polluted2', 'x') }
    ])
    expect(({}).polluted).toBeUndefined()
    expect(({}).polluted2).toBeUndefined()
  })

  // the report says immutableSet() is also affected; on 3.1.0 it only
  // changes the prototype of the returned copy, not Object.prototype
  test('GHSA-4pg9-p7rc-mpcr: immutableSet() via __proto__ and constructor.prototype', function () {
    expectBlocked([
      function () { immutableSet({}, '__proto__.polluted', 'pwned') },
      function () { immutableSet({}, 'constructor.prototype.polluted2', 'x') }
    ])
  })

  test('GHSA-jcmq-gm6w-m388: set() and expand() vectors', function () {
    expectBlocked([
      function () { set({}, '__proto__.kpPoc1', true) },
      function () { set({}, 'constructor.prototype.kpPoc2', true) },
      function () { set({}, '["__proto__"]["kpPoc3"]', true) },
      function () { expand({ '__proto__.kpPoc4': true }) }
    ])
  })

  test('GHSA-jcmq-gm6w-m388: del() of a built-in method', function () {
    expectBlocked([
      function () { del({}, '__proto__.hasOwnProperty') }
    ])
  })

  test('GHSA-jcmq-gm6w-m388: denial of service by overwriting toString', function () {
    expectBlocked([
      function () { set({}, '__proto__.toString', 'x') }
    ])
    expect(String({})).toBe('[object Object]')
  })

  test('GHSA-qxvm-w5xp-cjhw: set() via __proto__, constructor.prototype and double-quoted brackets', function () {
    var target = { a: {} }
    expectBlocked([
      function () { set(target, '__proto__.ppMarker', 'polluted') },
      function () { set(target, 'constructor.prototype.ppMarker', 'polluted') },
      function () { set(target, '["__proto__"]["ppMarker"]', 'polluted') },
      function () { set({}, '__proto__.isAdmin', true) }
    ])
    expect(({}).ppMarker).toBeUndefined()
    expect(({}).isAdmin).toBeUndefined()
  })

  test('GHSA-qxvm-w5xp-cjhw: immutableSet() and immutableDel() through prototype keys', function () {
    expectBlocked([
      function () { immutableSet({ a: {} }, '__proto__.ppMarker', 'polluted') },
      function () { immutableDel({}, '__proto__.hasOwnProperty') },
      function () { immutableDel({}, 'constructor.prototype.toString') }
    ])
  })

  test('PR #43 (huntr.dev): set() via __proto__', function () {
    expectBlocked([
      function () { set({}, '__proto__.polluted', 'Yes! Its Polluted') }
    ])
    expect(({}).polluted).toBeUndefined()
  })

  test('set() and del() do not descend into inherited built-ins', function () {
    var result = runPoc([
      function () { set({}, 'hasOwnProperty.kpPolluted', true) },
      function () { set({}, 'toString.kpPolluted', true, { force: false }) },
      function () { del({}, 'toString.name') }
    ])
    expect(result.changed).toEqual([])
    expect(result.errors.length).toBe(3)
  })

  test('get() does not return the Function constructor', function () {
    expect(get({}, 'constructor.constructor')).toBeUndefined()
    expect(get({}, 'toString.constructor')).toBeUndefined()
    expect(get({}, '__proto__')).toBeUndefined()
  })
})
