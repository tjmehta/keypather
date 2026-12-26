// inlined from 101@1.6.3 (MIT, Tejesh Mehta): 101/last
var exists = require('./exists')

module.exports = function last (item) {
  var val
  if (exists(item && item.length) && typeof item !== 'function') {
    val = item[item.length - 1]
  } else {
    val = (item && item.toString) ? last(item.toString()) : undefined
  }
  return val
}
