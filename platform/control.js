import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { basename, join } from 'node:path'
import { once } from 'node:events'

const script = name => fileURLToPath(new URL(name, import.meta.url))
const shell = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
const flags = ['-NoLogo', '-NoProfile', '-NonInteractive', '-File']

function startupTarget(desktop, port) {
  if (desktop) return [process.execPath]
  const args = ['web', '--no-open', '--port', String(port)]
  if (process.env.ELECTRON_RUN_AS_NODE === '1') {
    const cli = join(process.execPath, '..', 'resources', 'runtime', 'cli', 'bin', 'dsh.cmd')
    if (!existsSync(cli)) throw Error('CLI unavailable')
    return [cli, '-Arguments', args.join(' ')]
  }
  return [process.execPath, '-Arguments', `"${process.argv[1]}" ${args.join(' ')}`]
}

export async function startup(action, target, folder) {
  const args = [...flags, script('startup.ps1'), '-Action', action, '-Target', ...target]
  if (folder) args.push('-Folder', folder)
  const { stdout } = await promisify(execFile)(shell, args, { windowsHide: true, timeout: 7000 })
  const result = stdout.trim()
  if (!['on', 'off', 'conflict'].includes(result)) throw Error('Invalid startup state')
  if (result !== 'conflict' && action !== 'read' && (action === 'enable') !== (result === 'on')) throw Error('Startup verification failed')
  return result
}

async function prepareRestart(port, desktop, done) {
  const args = [...process.execArgv, ...process.argv.slice(1)]
  // When launched with --port 0, reuse the actual bound port for the browser.
  const pos = args.indexOf('--port')
  if (pos !== -1 && args[pos + 1] === '0') args[pos + 1] = String(port)
  if (args.includes('--port=0')) args[args.indexOf('--port=0')] = `--port=${port}`
  const child = spawn(process.execPath, [script('reopen.js')], {
    detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc']
  })
  const signal = AbortSignal.timeout(5000)
  const [value] = await Promise.race([once(child, 'message', { signal }), once(child, 'exit', { signal })])
  if (value !== 'ready') throw Error('Restart unavailable')
  if (desktop) child.once('exit', code => done(code === 0))
  const message = desktop ? { desktopPid: process.ppid } : { args, cwd: process.cwd() }
  await new Promise((resolve, reject) => child.send(message, error => error ? reject(error) : resolve()))
  child.unref()
}

export function controls(ctx) {
  const desktop = ctx.get('profileContext')?.name === 'desktop'
  const windows = process.platform === 'win32'
  const exit = ctx.get('appExit')
  const canPower = desktop ? windows && process.connected && basename(process.execPath).toLowerCase() === 'deepseek harness.exe' : typeof exit === 'function'
  const port = () => {
    const url = new URL(ctx.webServer.getOrigin())
    return url.port || (url.protocol === 'https:' ? '443' : '80')
  }
  return {
    desktop, canPower,
    async startup(action) {
      if (!windows) return 'unsupported'
      return startup(action, startupTarget(desktop, port()))
    },
    async power(action, done) {
      if (!canPower) throw Error('Unavailable')
      if (action === 'restart') await prepareRestart(port(), desktop, done)
      if (desktop) {
        // The desktop owns shutdown, including any active-task warning.
        if (action === 'shutdown') done(true)
        return
      }
      return () => exit(0)
    }
  }
}
