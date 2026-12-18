import { randomUUID } from 'node:crypto'
import { controls } from './platform/control.js'

export const name = 'dsh-powerhub'
export const inject = ['webServer']
const local = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

/**
 * Apply the host's own route admission to one request.
 * Fail closed: a host without the connection service, or without an admission
 * hook, must not reach plugin state. `requestRejection` is the documented gate;
 * `admit` is the same decision on hosts that expose it under that name.
 * @returns 0 when admitted, otherwise the HTTP status to answer with.
 */
export function rejectUnadmitted(ctx, req) {
  const connection = ctx.get('connection')
  if (!connection) return 403
  if (typeof connection.requestRejection === 'function') return connection.requestRejection(req) || 0
  if (typeof connection.admit === 'function') {
    const admission = connection.admit({
      headers: req.headers, method: req.method, url: req.url,
      socket: req.socket, signal: req.signal
    })
    return admission && 'rejection' in admission ? admission.rejection : 0
  }
  return 403
}

export function makeHandler(system) {
  const instance = randomUUID()
  let busy = false
  let last = ''
  return async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    const { host, origin, 'x-dsh-powerhub': action } = req.headers
    if (!local.has(req.socket.remoteAddress) || !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) return send(403, {})
    // Electron's dsh-app://app bridge removes Origin before forwarding to WebServer.
    const expected = `${req.socket.encrypted ? 'https' : 'http'}://${host}`
    if (origin !== undefined ? origin !== expected : !system.desktop && req.method === 'POST') return send(403, {})
    const denied = system.admit ? system.admit(req) : 0
    if (denied) return send(denied, {})
    if (req.method === 'GET' && action === 'ping') return send(200, { instance, busy, last })
    if (req.method === 'GET' && action === 'read') {
      const startup = await system.startup('read').catch(() => 'error')
      return send(200, { instance, startup, desktop: system.desktop, canPower: system.canPower, busy, last })
    }
    if (req.method !== 'POST') return send(405, {})
    if (req.headers['x-dsh-powerhub-instance'] !== instance) return send(409, {})
    if (!['enable', 'disable', 'restart', 'shutdown'].includes(action)) return send(400, {})
    if (busy) return send(409, {})
    busy = true
    try {
      if (action === 'enable' || action === 'disable') {
        const startup = await system.startup(action)
        busy = false
        return send(['on', 'off'].includes(startup) ? 200 : 409, { startup })
      }
      if (req.headers['x-dsh-powerhub-confirm'] !== action || !system.canPower) {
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
  const system = controls(ctx)
  system.admit = req => rejectUnadmitted(ctx, req)
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/_dsh-powerhub', auth: 'required', handler: makeHandler(system)
  }), 'dsh-powerhub: local controls')
}
