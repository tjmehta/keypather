var exists = require('../exists')

var getOperation = require('./get.js')
var undefinedErrMessage = require('../error-messages/key-of-undefined')
var checkUnsafeKey = require('../check-unsafe-key')

module.exports = function delOperation (obj, key, state, opts) {
  var isLast = state.i >= state.keypath.length - 1
  if (exists(obj)) checkUnsafeKey(obj, key, state, opts, !isLast)
  if (!isLast) {
    return getOperation(obj, key, state, opts)
  }
  if (exists(obj)) {
    return delete obj[key]
  } else if (opts.force) {
    // no obj, force del returns true
    return true
  } else {
    // no obj, no force
    throw new TypeError(undefinedErrMessage(key, state))
  }
}
