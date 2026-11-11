import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, mkdir, writeFile, readFile, rm, cp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const {GenMapping, addSegment, toEncodedMap} = require('@jridgewell/gen-mapping')
const helper = new URL('./source_mapped_coverage.mjs', import.meta.url)

// Small identity maps exercise the real pinned converter, including anonymous code
// and its default-covered result when no range belongs to a mapped function/branch.
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'mapped-report-'))
  await mkdir(join(root, 'assets/js/rebulu'), {recursive: true})
  const entry = async (path, source, blocks) => {
    await writeFile(join(root, path), source)
    const map = new GenMapping({file: 'bundle.js'})
    source.split('\n').forEach((line, lineIndex) => {
      for(let column = 0; column <= line.length; column++) {
        addSegment(map, lineIndex, column, path, lineIndex, column)
      }
    })
    const rawMap = {...toEncodedMap(map), sourcesContent: [source]}
    const bundle = source + '//# sourceMappingURL=data:application/json;base64,' + Buffer.from(JSON.stringify(rawMap)).toString('base64')
    const functions = blocks.map(({name = '', start = 0, end = source.length - 1, count = 1, block = true}) =>
      ({functionName: name, ranges: [{startOffset: start, endOffset: end, count}], isBlockCoverage: block}))
    return {url: 'http://fixture/bundle.js', source: bundle, functions}
  }
  const scene = await entry('assets/js/rebulu/scene.ts', 'function scene() {\n  return true\n}\nscene()\n', [{name: 'scene'}])
  const sanitySource = 'function outer(value) {\n  function nested() {\n    return 7\n  }\n  if(value) {\n    return nested()\n  }\n  return 9\n}\nouter(false)\n'
  const sanity = await entry('coverage_sanity.ts', sanitySource, [{name: 'outer'},
    {name: 'nested', start: sanitySource.indexOf('function nested'), end: sanitySource.indexOf('  if(value)'), count: 0},
    {start: sanitySource.indexOf('  if(value)'), end: sanitySource.indexOf('  return 9'), count: 0}])
  const app = await entry('assets/js/app.js', 'const app = true\nif(app) globalThis.ready = true\nif(!app) globalThis.missed = true\n', [{}, {start: 17, end: 47}, {start: 48, count: 0}])
  const game = await entry('assets/js/game.js', 'function play() {\n  return true\n}\nplay()\n', [{name: 'play'}])
  await writeFile(join(root, 'scene-native.json'), JSON.stringify({scriptPath: join(root, 'bundle.js'), entries: [scene, sanity]}))
  // Same URL, different entries: the default-covered entry must never erase zeros.
  const unmapped = {...app, functions: app.functions.slice(0, 1).map(fn => ({...fn, isBlockCoverage: false}))}
  await writeFile(join(root, 'fixture-phoenix.json'), JSON.stringify({scriptPath: join(root, 'bundle.js'), entries: [unmapped, app, game, {...app, functions: app.functions.map(fn => ({...fn, ranges: fn.ranges.map(range => ({...range, count: 1}))}))}]}))
  await writeFile(join(root, 'server-coverage.json'), 'not a browser capture')
  return root
}

function run(root, cwd = root) {
  return execFileSync(process.execPath, [helper.pathname, root], {cwd, env: process.env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']})
}

test('anonymous mapped branches qualify; empty entries and empty metrics never become 100%', async () => {
  const root = await fixture()
  try {
    run(root)
    const report = JSON.parse(await readFile(join(root, 'source-mapped-summary.json'), 'utf8'))
    const app = report.modules.find(module => module.path === 'assets/js/app.js')
    assert.ok(app, 'anonymous app with mapped branches must be measured')
    assert.equal(app.branches.total, 3)
    assert.equal(app.functions.total, 0)
    assert.equal(app.functions.pct, null, 'zero denominator is N/A')
    assert.ok(app.lines.pct < 100, 'unmapped default100 entry cannot erase missed source lines')
    assert.equal(report.captures.filter(capture => capture.filename === 'fixture-phoenix.json').length, 4)
    assert.equal(report.captures.find(capture => capture.entryIndex === 0 && capture.filename === 'fixture-phoenix.json').unmeasured.length, 1)
    const independent = report.modules.filter(module => module.path === 'assets/js/app.js')
    assert.equal(independent.length, 2)
    assert.ok(independent[0].lines.pct < 100)
    assert.equal(independent[1].lines.pct, 100, 'a separate eligible entry keeps its own denominator')
    assert.match(report.aggregation, /Independent per-entry/)
    assert.match(report.sanity, /PASS/)
  } finally {await rm(root, {recursive: true, force: true})}
})


test('worktree paths normalize only when current source bytes are identical', async () => {
  const root = await fixture(), current = await mkdtemp(join(tmpdir(), 'mapped-current-'))
  try {
    await cp(join(root, 'assets'), join(current, 'assets'), {recursive: true})
    run(root, current)
    await writeFile(join(current, 'assets/js/app.js'), 'changed source')
    assert.throws(() => run(root, current), error => /captured source differs from current disk/.test(error.stderr))
  } finally {await rm(root, {recursive: true, force: true}); await rm(current, {recursive: true, force: true})}
})

test('actual Phoenix capture still requires the exact served bundle', async () => {
  const root = await fixture()
  try {
    const capture = JSON.parse(await readFile(join(root, 'fixture-phoenix.json'), 'utf8'))
    capture.kind = 'actual Phoenix browser journey'
    capture.entries = [capture.entries[1]]
    await writeFile(capture.scriptPath, capture.entries[0].source + '// different build')
    await writeFile(join(root, 'fixture-phoenix.json'), JSON.stringify(capture))
    assert.throws(() => run(root), error => /served\/captured bundle must match the exact local build/.test(error.stderr))
  } finally {await rm(root, {recursive: true, force: true})}
})
