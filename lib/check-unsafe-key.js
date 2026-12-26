var exists = require('./exists')
var unsafeKeyErrMessage = require('./error-messages/unsafe-key')

var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor
var getPrototypeOf = Object.getPrototypeOf
var hasOwnProperty = Object.prototype.hasOwnProperty

// throws if writing at or through `key` would change an object that other
// objects share. checkInherited is for writes that go through key and mutate
// what they find there (immutable operations clone it instead).
module.exports = function checkUnsafeKey (obj, key, state, opts, checkInherited) {
  if (opts.allowPrototypeKeys) return
  if (key === '__proto__' || (key === 'prototype' && typeof obj === 'function')) {
    throw new Error(unsafeKeyErrMessage(key, state, 'prototype keys are not allowed'))
  }
  if (checkInherited && !hasOwnProperty.call(obj, key) && exists(inheritedValue(obj, key))) {
    throw new Error(unsafeKeyErrMessage(key, state, 'cannot traverse inherited property'))
  }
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
