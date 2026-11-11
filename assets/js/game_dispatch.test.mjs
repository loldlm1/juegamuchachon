import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const source = readFileSync(process.env.GAME_DISPATCH_SOURCE || new URL('./game.js', import.meta.url), 'utf8')
  .replace(/^import .*\n/gm, '').replace('export function initGame', 'function initGame')

for (const adapter of ['snake-preview-v1', 'snake-configured-feedback-v1', 'unknown', undefined]) {
  test(`remembered ${adapter ?? 'missing'} adapter cannot launch Canvas or the private fixture`, () => {
    let connections = 0, retiredMounts = 0, keyListeners = 0
    const button = {disabled: false}, status = {textContent: ''}
    const root = {
      dataset: {gameKey: 'snake-primitive', gameAdapter: adapter},
      querySelectorAll: () => [button],
      querySelector: selector => selector === '#game-status' ? status : null,
    }
    const document = {getElementById: () => root, querySelector: () => ({content: 'test-csrf'}),
      addEventListener: () => {keyListeners++}}
    runInNewContext(`${source}\ninitGame()`, {document, window: {addEventListener() {}},
      mountSnake() {retiredMounts++}, Socket: class {constructor() {connections++}}})
    assert.equal(retiredMounts, 0)
    assert.equal(connections, 0)
    assert.equal(keyListeners, 0)
    assert.equal(button.disabled, true)
    assert.equal(root.dataset.status, 'unavailable')
    assert.match(status.textContent, /no disponible/)
  })
}

test('a forged fixture adapter without the private fixture identity remains unavailable', () => {
  const root = {dataset: {gameAdapter: 'finite-fixture-v1'}, querySelectorAll: () => [], querySelector: () => null}
  runInNewContext(`${source}\ninitGame()`, {document: {getElementById: () => root, querySelector: () => ({content: "test-csrf"})}, window: {addEventListener() {}},
    Socket: class {constructor() {throw Error('fixture identity required')}}})
  assert.equal(root.dataset.status, 'unavailable')
})
