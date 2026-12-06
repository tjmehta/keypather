// inlined from 101@1.6.3 (MIT, Tejesh Mehta): 101/is-object
var exists = require('./exists')

module.exports = function isObject (val) {
  return typeof val === 'object' &&
    exists(val) &&
    !Array.isArray(val) &&
    !(val instanceof RegExp) &&
    !(val instanceof String) &&
    !(val instanceof Number)
}
