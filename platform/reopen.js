// One use only. The parent first waits for readiness and then commits the restart.
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { dirname } from 'node:path'

const owner = process.ppid
const timeout = setTimeout(() => process.exit(1), 12000)
process.once('message', async ({ args, cwd, desktopPid }) => {
  clearTimeout(timeout)
  process.disconnect()
  if (desktopPid) {
    delete process.env.ELECTRON_RUN_AS_NODE
    args = []
    cwd = dirname(process.execPath)
  }
  for (let i = 0; i < 100; i++) {
    await delay(150)
    try { process.kill(desktopPid || owner, 0) } catch (error) {
      if (error.code !== 'ESRCH') throw error
      const next = spawn(process.execPath, args, { detached: true, windowsHide: true, stdio: 'ignore', cwd })
      next.unref()
      break
    }
  }
})
process.send('ready')
