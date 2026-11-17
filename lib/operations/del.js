var exists = require('101/exists')

var getOperation = require('./get.js')
var undefinedErrMessage = require('../error-messages/key-of-undefined')
var unsafeKeyErrMessage = require('../error-messages/unsafe-key')

var hasOwnProperty = Object.prototype.hasOwnProperty

module.exports = function delOperation (obj, key, state, opts) {
  if (state.i < state.keypath.length - 1) {
    if (exists(obj) && exists(obj[key]) && !hasOwnProperty.call(obj, key)) {
      // do not traverse into inherited properties (shared prototypes)
      throw new Error(unsafeKeyErrMessage(key, state, 'cannot traverse inherited property'))
    }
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
