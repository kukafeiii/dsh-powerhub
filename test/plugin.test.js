import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, mkdir, writeFile, copyFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { runInNewContext } from 'node:vm'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { makeHandler, apply, rejectUnadmitted } from '../host.js'
import { startup } from '../platform/control.js'

const powershell = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')

function fixture(overrides = {}) {
  const log = []
  const handler = makeHandler({
    startup: async action => action === 'enable' ? 'on' : 'off',
    canPower: true, desktop: false, power: async action => { log.push(action) }, ...overrides
  })
  const send = async (action, headers = {}) => {
    const result = {}
    await handler({
      method: ['read', 'ping'].includes(action) ? 'GET' : 'POST', socket: { remoteAddress: '127.0.0.1' },
      headers: { host: 'localhost:1234', origin: 'http://localhost:1234', 'x-dsh-powerhub': action, ...headers }
    }, { writeHead(code) { result.code = code }, end(body) { result.data = JSON.parse(body) } })
    return result
  }
  return { send, log }
}

test('Cordis attaches one authenticated route and releases it', () => {
  let route, dispose, removed = false
  apply({ get() {}, effect(fn) { dispose = fn() }, webServer: { register(r) { route = r; return () => { removed = true } } } })
  assert.equal(route.auth, 'required')
  assert.equal(route.kind, 'exact')
  assert.equal(route.path, '/_dsh-powerhub')
  dispose()
  assert.equal(removed, true)
})

test('route admission honours the host decision and survives an absent or throwing fence', async () => {
  const request = { headers: {}, method: 'GET', url: '/_dsh-powerhub', socket: { destroyed: false } }
  assert.equal(rejectUnadmitted({ get: () => undefined }, request), 0)
  assert.equal(rejectUnadmitted({ get: () => ({}) }, request), 0)
  assert.equal(rejectUnadmitted({ get: () => ({ requestRejection: () => 403 }) }, request), 403)
  assert.equal(rejectUnadmitted({ get: () => ({ requestRejection: () => undefined }) }, request), 0)
  assert.equal(rejectUnadmitted({ get: () => ({ admit: () => ({ rejection: 401 }) }) }, request), 401)
  assert.equal(rejectUnadmitted({ get: () => ({ admit: () => ({ peer: {} }) }) }, request), 0)
  assert.equal(rejectUnadmitted({ get: () => ({ requestRejection: () => { throw Error('boom') } }) }, request), 0)
  assert.equal(rejectUnadmitted({ get: () => ({ requestRejection: () => { throw Error('boom') } }) }, request), 0)
  assert.equal(rejectUnadmitted({ get: () => { throw Error('no service') } }, request), 0)

  const denied = fixture({ admit: () => 403 })
  assert.equal((await denied.send('read')).code, 403)
  const allowed = fixture({ admit: () => 0 })
  assert.equal((await allowed.send('read')).code, 200)
})

for (const action of ['restart', 'shutdown']) test(`${action} requires confirmation and coalesces repeats`, async () => {
  const { send, log } = fixture()
  const { instance } = (await send('read')).data
  const headers = { 'x-dsh-powerhub-instance': instance }
  assert.equal((await send(action, headers)).code, 400)
  headers['x-dsh-powerhub-confirm'] = action
  assert.equal((await send(action, { ...headers, origin: undefined })).code, 403)
  assert.equal((await send(action, { ...headers, 'x-dsh-powerhub-instance': 'stale' })).code, 409)
  assert.equal((await send(action, headers)).code, 202)
  assert.equal((await send(action, headers)).code, 409)
  assert.deepEqual(log, [action])
  assert.equal((await send('ping')).data.instance, instance)
})

test('desktop forwarding, unsupported startup and restart failure', async () => {
  const { send } = fixture({ desktop: true, startup: async () => 'unsupported', power: async () => { throw Error() } })
  const state = (await send('read')).data
  assert.equal(state.startup, 'unsupported')
  const headers = { origin: undefined, 'x-dsh-powerhub-instance': state.instance, 'x-dsh-powerhub-confirm': 'restart' }
  assert.equal((await send('enable', headers)).code, 409)
  assert.equal((await send('restart', headers)).code, 503)
  assert.equal((await send('read')).data.busy, false)
})

test('sidebar and main panel share a key, localized labels match the manifest', async () => {
  const registrations = []
  let client, messages, loaderId
  runInNewContext(await readFile(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(mod) { loaderId = mod.id; client = mod.factory(() => ({})) } } }
  })
  client.apply({ effect: f => f(), locale: { register(key, value) { messages = value }, bind() {} },
    slots: { inject: (name, f) => f(), register: o => registrations.push(o) } })
  const [main, entry, header] = registrations
  assert.equal(registrations.length, 3)
  assert.equal(main.name, 'main')
  assert.equal(entry.name, 'sidebar.panellist')
  assert.equal(header.name, 'shell.overlay')
  assert.equal(header.id, 'dsh-powerhub-header')
  assert.equal(entry.id, main.key)
  assert.equal(entry.label(), '掌控台')
  assert.equal(messages.zh.title, entry.label())
  assert.equal(messages.en.title, 'PowerHub')
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.name, 'dsh-powerhub')
  assert.equal(manifest.meta.title, manifest.name)
  assert.equal(entry.id, manifest.name)
  assert.equal(loaderId, manifest.name)
  assert.equal(messages.zh.refresh, '刷新页面')
  assert.equal(messages.en.refresh, 'Refresh page')
  assert.equal(messages.zh.menuLabel, '电源菜单')
  assert.deepEqual(Object.keys(messages.zh).sort(), Object.keys(messages.en).sort())
})

test('header uses a power glyph and restores inline positioning after fallback', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.match(source, /function PowerIcon\(/)
  assert.match(source, /h\(PowerIcon, \{ size: 16 \}\)/)
  assert.match(source, /M12 3v8/)
  assert.match(source, /fallbackTimer = setTimeout/)
  assert.match(source, /span\.style\.cssText = inlineStyle/)
  assert.match(source, /clearTimeout\(fallbackTimer\)/)
})

test('real Windows shortcut round trip, foreign conflict and legacy migration', { skip: process.platform !== 'win32' }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-powerhub-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const action = (op, target = process.execPath, folder = dir) => startup(op, [target], folder)
  assert.equal(await action('read'), 'off')
  assert.equal(await action('enable'), 'on')
  assert.equal(await action('disable', join(dir, 'another.exe')), 'conflict')
  assert.equal(await action('read'), 'on')
  assert.equal(await action('disable'), 'off')
  assert.equal(await action('read'), 'off')

  const current = join(dir, 'DSH PowerHub.lnk')
  for (const [filename, marker] of [
    ['DSH Sentinel.lnk', 'DSH Sentinel (@local/dsh-sentinel)'],
    ['DSH Lifecycle.lnk', 'DSH Lifecycle (dsh-lifecycle)']
  ]) {
    const legacy = join(dir, filename)
    await promisify(execFile)(powershell, ['-NoProfile', '-NonInteractive', '-Command',
      '$s=New-Object -ComObject WScript.Shell;$l=$s.CreateShortcut($env:LINK_PATH);' +
      '$l.TargetPath=$env:LINK_TARGET;$l.Description=$env:LINK_MARKER;$l.Save()'],
      { windowsHide: true, env: { ...process.env, LINK_PATH: legacy, LINK_TARGET: process.execPath, LINK_MARKER: marker } })
    assert.equal(await action('read'), 'on')
    assert.equal(existsSync(legacy), true)
    assert.equal(existsSync(current), false)
    assert.equal(await action('enable'), 'on')
    assert.equal(existsSync(legacy), false)
    assert.equal(existsSync(current), true)
    assert.equal(await action('disable'), 'off')
    assert.equal(existsSync(current), false)
  }

  // A foreign file under the current name is reported, never overwritten.
  await mkdir(join(dir, 'keep'), { recursive: true })
  await writeFile(join(dir, 'keep', 'x.txt'), 'x')
  await copyFile(new URL('../package.json', import.meta.url), current)
  assert.equal(await action('read'), 'conflict')
  assert.equal(await action('enable'), 'conflict')
  assert.equal(await action('disable'), 'conflict')
  assert.equal(existsSync(current), true)
})
