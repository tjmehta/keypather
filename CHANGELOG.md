# Changelog

## 3.2.2
- fix: 3.2.0 threw on some writes that are not prototype pollution. These work again, as in 3.1.0:
  - changing the prototype of a class you pass in, eg. `set(MyClass, 'prototype.foo', val)`
  - writing or deleting through an inherited object, eg. `set(Object.create(defaults), 'config.foo', val)`. This changes `defaults`
- a `__proto__` key, a class reached by the keypath (`set({ MyClass }, 'MyClass.prototype.foo', val)`) and a keypath that goes through an inherited function (`constructor.prototype.foo`) or an inherited prototype still throw

## 3.2.1
- fix: `flatten` keeps empty arrays and objects, and values with no keys of their own such as dates, eg. `flatten({ foo: [], bar: {} })` returns `{ foo: [], bar: {} }` instead of `{}` ([#41](https://github.com/tjmehta/keypather/issues/41))
- fix: `flatten` keeps an own `__proto__` key, eg. from `JSON.parse('{"__proto__":null}')`, as a key. Before, it was dropped or changed the prototype of the returned object

## 3.2.0
- security: fix prototype pollution (GHSA-jcmq-gm6w-m388) in `set`, `del` and `expand`. These writes now throw (the first two also in `immutable-set` and `immutable-del`):
  - a `__proto__` key
  - a `prototype` key on a function, eg. `set(MyClass, 'prototype.foo', val)`
  - a keypath that goes through an inherited value, eg. `set({}, 'constructor.prototype.foo', val)` or `set(Object.create(defaults), 'config.foo', val)`. Inherited getters still work
- feature: `allowPrototypeKeys` option turns these checks off. Never use it with keypaths from untrusted input
- security: removed the `101` dependency (its four helpers are inlined). `101@1.x` depends on keypather 1.x, so installing keypather pulled in a vulnerable keypather 1.10.2

## 3.1.0
- feature: added immutable-set
- feature: should immutable-del
- patch: fix issue w/ setting number indexes
- patch: improved error messages
- patch: improved readme

## 3.0.0 - rewrote keypather as a string parser!
- breaking!: dropped support for functions
- breaking!: expand doesn't support custom delimeters larger than 1 character
- breaking!: export keypather's modules separately
- feature: bundling keypather into web apps should be much smaller
- feature: should be much more performant
- patch: expand was not creating nested arrays properly [see tests](https://github.com/tjmehta/keypather/pull/26/files)
- patch: this should fix various inconsistencies with parsing old

## 2.0.1
- patch: bug-fix flatten removes empty nested objects

## 2.0.0
- breaking!: default non-existant values to `undefined` vs `null`
- patch: updated 101@v1.5.0

## 1.10.1
- patch: `delimeter` option documentation for `expand` and `flatten`

## 1.10.0
- feature: `keypather.expand`

## 1.9.0
- feature: `keypather.flatten`
- patch: fixed readme typos and examples

## 1.8.1
- patch: fixed bug w/ setting keypaths w/ dots w/in brackets [see added tests](https://github.com/tjmehta/keypather/commit/0904fe7aa0f6556879170424d2781281976e7b28)

## 1.8.0
- feature: added support for keypaths w/ dots w/in brackets

## 1.7.5 (and 1.7.4, same tag, whoops!)
- patch: fixed bug w/ keypaths that have depth greater than three, eg. foo.bar.qux.korge

... more
