var exists = require('./exists')
var unsafeKeyErrMessage = require('./error-messages/unsafe-key')

var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor
var getPrototypeOf = Object.getPrototypeOf
var hasOwnProperty = Object.prototype.hasOwnProperty

// throws if writing at or through `key` could change a prototype or function the
// caller did not pass in. The `prototype` of a function is only allowed as the
// first key, ie. when the caller passed that function. checkInherited is for
// writes that go through key and mutate what they find there (immutable
// operations clone it instead).
module.exports = function checkUnsafeKey (obj, key, state, opts, checkInherited) {
  if (opts.allowPrototypeKeys) return
  if (key === '__proto__' || (key === 'prototype' && typeof obj === 'function' && state.keypathSplit.length > 0)) {
    throw new Error(unsafeKeyErrMessage(key, state, 'prototype keys are not allowed'))
  }
  if (checkInherited && !hasOwnProperty.call(obj, key)) {
    var value = inheritedValue(obj, key)
    // built-ins are reached through inherited functions, eg. constructor
    if (typeof value === 'function' || (key === 'prototype' && exists(value)) || isPrototype(value)) {
      throw new Error(unsafeKeyErrMessage(key, state, 'cannot traverse inherited property'))
    }
  }
}

function isPrototype (value) {
  if (!exists(value) || !hasOwnProperty.call(value, 'constructor')) return false
  return typeof value.constructor === 'function' && value.constructor.prototype === value
}

// value of an inherited data property. undefined for a getter, since what it
// returns usually belongs to the instance.
function inheritedValue (obj, key) {
  var proto = getPrototypeOf(obj)
  while (proto) {
    var descriptor = getOwnPropertyDescriptor(proto, key)
    if (descriptor) return descriptor.value
    proto = getPrototypeOf(proto)
  }
}
