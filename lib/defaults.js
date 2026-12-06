// inlined from 101@1.6.3 (MIT, Tejesh Mehta): 101/defaults, two-argument
// form only. Returns target, or a new object when target is falsy.
var exists = require('./exists')

module.exports = function defaults (target, source) {
  target = target || {}
  if (!source) return target
  return Object.keys(source).reduce(function (target, key) {
    target[key] = exists(target[key]) ? target[key] : source[key]
    return target
  }, target)
}
