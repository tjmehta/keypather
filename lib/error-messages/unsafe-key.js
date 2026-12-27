var keyToString = require('../key-to-string')
var stateToAtKeypath = require('../state-to-at-keypath')

module.exports = function unsafeKeyErrorMessage (key, state, reason) {
  var atKeypath = stateToAtKeypath(state)
  return "Unsafe key $keyStr at keypath '$atKeypath' of '$keypath' ($reason)"
    .replace(/\$atKeypath/, atKeypath)
    .replace(/\$keypath/, state.keypath)
    .replace(/\$keyStr/, keyToString(key))
    .replace(/\$reason/, reason)
}
