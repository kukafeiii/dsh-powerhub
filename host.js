import { randomUUID } from 'node:crypto'
import { controls } from './platform/control.js'

export const name = 'dsh-lifecycle'
export const inject = ['webServer']
const local = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

export function makeHandler(system) {
  const instance = randomUUID()
  let busy = false
  let last = ''
  return async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    const { host, origin, 'x-dsh-lifecycle': action } = req.headers
    if (!local.has(req.socket.remoteAddress) || !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) return send(403, {})
    // Electron's dsh-app://app bridge removes Origin before forwarding to WebServer.
    const expected = `${req.socket.encrypted ? 'https' : 'http'}://${host}`
    if (origin !== undefined ? origin !== expected : !system.desktop && req.method === 'POST') return send(403, {})
    if (req.method === 'GET' && action === 'ping') return send(200, { instance, busy, last })
    if (req.method === 'GET' && action === 'read') {
      const startup = await system.startup('read').catch(() => 'error')
      return send(200, { instance, startup, desktop: system.desktop, canPower: system.canPower, busy, last })
    }
    if (req.method !== 'POST') return send(405, {})
    if (req.headers['x-dsh-lifecycle-instance'] !== instance) return send(409, {})
    if (!['enable', 'disable', 'restart', 'shutdown'].includes(action)) return send(400, {})
    if (busy) return send(409, {})
    busy = true
    try {
      if (action === 'enable' || action === 'disable') {
        const startup = await system.startup(action)
        busy = false
        return send(['on', 'off'].includes(startup) ? 200 : 409, { startup })
      }
      if (req.headers['x-dsh-lifecycle-confirm'] !== action || !system.canPower) {
        busy = false
        return send(400, {})
      }
      last = 'pending'
      const exit = await system.power(action, ok => { busy = false; last = ok ? 'cancelled' : 'failed' })
      send(202, { desktop: system.desktop })
      if (exit) setTimeout(exit, 250)
    } catch {
      busy = false
      last = 'failed'
      send(503, {})
    }
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/_dsh-lifecycle', auth: 'required', handler: makeHandler(controls(ctx))
  }), 'dsh-lifecycle: local controls')
}
