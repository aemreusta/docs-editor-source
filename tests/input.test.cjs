const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const vm = require('node:vm')
const source = fs.readFileSync(require.resolve('../editor/input.js'), 'utf8')
const create = vm.runInNewContext(source + '\ncreateParagraphInput')

function fixture() {
  const listeners = {}
  const area = { id: 'area_id' }
  const page = {
    activeElement: area,
    hasFocus: () => true,
    addEventListener(kind, fn, capture) { if (capture) listeners[kind] = fn },
  }
  let expire
  const guard = create({
    document: page,
    addEventListener(kind, fn) { listeners[kind] = fn },
    setTimeout(fn) { expire = fn },
    clearTimeout() { expire = undefined },
  })
  const paragraph = {}
  const inserted = []
  let unlocked = false
  const doc = {
    Qh: () => paragraph,
    KY(points) {
      if (!unlocked) return false
      inserted.push(String.fromCodePoint(...points))
      return true
    },
  }
  const editor = { ye: () => doc, M7: () => false }
  const event = { isTrusted: true, target: area }
  listeners.keydown({ ...event, key: 'Enter' })
  const grant = guard.wrap(() => { unlocked = true })
  listeners.keyup({ key: 'Enter' })
  function type(data, extra = {}) {
    listeners.input({ ...event, inputType: 'insertText', data, ...extra })
    return guard.insert(editor, doc, [data.codePointAt(0)])
  }
  return { type, grant, inserted, listeners, doc, editor, expire, unlock: () => { unlocked = true } }
}

test('a matching grant retries rejected input once, in order', () => {
  const f = fixture()
  for (const ch of 'Fİ📄') assert.equal(f.type(ch), false)
  assert.deepEqual(f.inserted, [])
  f.grant({ lock: {} })
  f.grant({ lock: {} })
  assert.equal(f.type('x'), true)
  assert.deepEqual(f.inserted, ['Fİ📄', 'x'])
})

test('a successful insertion is never repeated', () => {
  const f = fixture()
  f.unlock()
  assert.equal(f.type('F'), true)
  f.grant({ lock: {} })
  assert.deepEqual(f.inserted, ['F'])
})

test('no replay after denial, stale context, navigation or timeout', () => {
  for (const invalidate of [
    f => f.grant({ error: 'denied' }), f => f.expire(), f => f.listeners.blur(),
    f => f.listeners.pointerdown(), f => f.listeners.compositionstart(),
    f => f.listeners.keydown({ key: 'ArrowRight' }), f => { f.doc.Qh = () => ({}) },
    f => { f.editor.M7 = () => true }, f => { f.editor.ye = () => null },
  ]) {
    const f = fixture()
    f.type('F')
    invalidate(f)
    f.grant({ lock: {} })
    assert.deepEqual(f.inserted, [])
  }
})

test('only native plain text is eligible', () => {
  for (const extra of [{isTrusted: false}, {isComposing: true}, {inputType: 'insertFromPaste'}]) {
    const f = fixture()
    f.type('F', extra)
    f.grant({lock: {}})
    assert.deepEqual(f.inserted, [])
  }
})
