window.__ModuleLoader__.load({
  id: 'dsh-lifecycle',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const key = 'dsh-lifecycle'
    const dictionaries = {
      zh: {
        title: '掌控台', restart: '重启 DSH', shutdown: '关闭 DSH', startup: '开机自启',
        restartHint: '结束当前实例，随后重新启动。', shutdownHint: '退出后，定时任务将暂停运行。',
        on: '已开启，登录 Windows 后启动 DSH。', off: '已关闭，登录 Windows 后需手动启动。',
        unsupported: '仅支持 Windows 登录自启。', conflict: '同名启动项属于其他配置，已保留原项。',
        error: '读取启动项失败，请检查 Windows 权限。', loading: '正在读取…', cancel: '取消',
        warning: '正在运行的任务可能中断。请先保存工作。', yes: '确认', pending: '正在处理…',
        desktopExit: '确认后请在 DSH 原有的应用菜单中选择「退出」。',
        desktopRestart: '确认后请在 DSH 原有的应用菜单中选择「退出」。应用须在 15 秒内退出才会重新启动。',
        failed: '未完成操作，请重新打开面板并检查宿主状态。', cancelled: '退出已取消或等待超时。',
        stopped: '已发送关闭请求。', unavailable: '当前宿主缺少所需的退出控制或桌面菜单。',
        waiting: '正在等待 DSH 重启…', timeout: '尚未检测到新实例，请检查 DSH 是否已启动。'
      },
      en: {
        title: 'Control Center', restart: 'Restart DSH', shutdown: 'Shut down DSH', startup: 'Start at sign-in',
        restartHint: 'Exit this instance and launch DSH again.', shutdownHint: 'Scheduled tasks pause while DSH is closed.',
        on: 'On. DSH will start when you sign in to Windows.', off: 'Off. Start DSH manually after sign-in.',
        unsupported: 'Start at sign-in is only available on Windows.', conflict: 'A different startup entry has this name. It was left intact.',
        error: 'Could not read the startup entry. Check Windows permissions.', loading: 'Loading…', cancel: 'Cancel',
        warning: 'Running tasks may be interrupted. Save your work first.', yes: 'Confirm', pending: 'Working…',
        desktopExit: 'Choose Exit in the DSH application menu that opens.',
        desktopRestart: 'Choose Exit in the DSH application menu. DSH must exit within 15 seconds to relaunch.',
        failed: 'Action failed. Reopen this panel and check the host.', cancelled: 'Exit cancelled or timed out.',
        stopped: 'Shutdown requested.', unavailable: 'The required host control or desktop menu is unavailable.',
        waiting: 'Waiting for DSH to restart…', timeout: 'No new instance detected. Check whether DSH started.'
      }
    }
    const css = `
      .dss-panel {width:100%;height:100%;overflow:auto;color:var(--dsw-alias-label-primary,inherit);font:inherit;--line:color-mix(in srgb,currentColor 15%,transparent);--accent:var(--dsw-alias-state-business-primary,#4272de)}
      .dss-panel article {margin:clamp(28px,7vh,72px) auto;padding:0 24px;max-width:680px}
      .dss-panel h1 {display:flex;align-items:center;gap:10px;font-size:22px;font-weight:600;margin:0 0 24px}
      .dss-panel section {display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid var(--line);padding:22px 0}
      .dss-panel section div {flex:1 1 190px}
      .dss-panel strong {font-size:15px;font-weight:550}
      .dss-panel p {font-size:13px;line-height:1.6;margin:5px 0 0;color:var(--dsw-alias-label-secondary,inherit)}
      .dss-panel button {font:inherit;font-size:14px;cursor:pointer;padding:7px 16px;border-radius:9px;background:transparent;color:inherit;border:1px solid var(--line)}
      .dss-panel button:enabled:hover {background:var(--dsw-alias-interactive-bg-hover,var(--line))}
      .dss-panel button:focus-visible {outline:2px solid var(--accent);outline-offset:3px}
      .dss-panel button:disabled {cursor:default;opacity:.55}
      .dss-panel .danger {color:var(--dsw-alias-state-error-primary,#dc5252)}
      .dss-panel button[role=switch] {width:42px;height:24px;padding:2px;border-radius:24px;background:color-mix(in srgb,currentColor 35%,transparent);border:0}
      .dss-panel button[aria-checked=true] {background:var(--accent)}
      .dss-panel button[role=switch]::after {display:block;content:'';width:20px;height:20px;border-radius:50%;background:white}
      .dss-panel button[aria-checked=true]::after {transform:translateX(18px)}
      .dss-panel dialog {color:inherit;background:var(--dsw-alias-bg-primary,Canvas);border:1px solid var(--line);border-radius:16px;box-shadow:0 12px 48px #0003;padding:24px;max-width:min(360px,75vw)}
      .dss-panel dialog::backdrop {background:#0005}
      .dss-panel footer {margin-top:24px;display:flex;gap:10px;justify-content:flex-end}
    `
    function Icon({ size = 18 }) {
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M12 2 3.5 5.5v6q0 6 8.5 10.5 8.5-4.5 8.5-10.5v-6Z' }),
        h('path', { d: 'M6 12h3l2-4 2 8 2-4h3' }))
    }
    async function request(action, instance) {
      const headers = { 'X-Dsh-Lifecycle': action }
      if (instance) {
        headers['X-Dsh-Lifecycle-Instance'] = instance
        if (['restart', 'shutdown'].includes(action)) headers['X-Dsh-Lifecycle-Confirm'] = action
      }
      const response = await fetch('/_dsh-lifecycle', {
        headers, method: instance ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(12000)
      })
      if (!response.ok) throw Error(String(response.status))
      return response.json()
    }
    const menu = () => document.querySelector('[data-windows-menu]')?.shadowRoot?.querySelector('[role=menuitem]')
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(key, dictionaries), 'sentinel: messages')
      const t = ctx.locale.bind(key)
      function Panel() {
        const [state, set] = React.useState(null)
        const [confirm, ask] = React.useState(null)
        const [message, notify] = React.useState('')
        const [busy, lock] = React.useState(false)
        const dialog = React.useRef(null)
        const live = React.useRef(false)
        React.useSyncExternalStore(cb => ctx.locale.subscribe(cb), () => ctx.locale.getSnapshot())
        React.useEffect(() => {
          live.current = true
          let active = true
          request('read').then(result => { if (active) set(result) }, () => { if (active) notify('failed') })
          return () => { active = false; live.current = false }
        }, [])
        React.useEffect(() => { if (confirm) dialog.current.showModal() }, [confirm])
        const startup = state?.startup ?? 'loading'
        const supported = state?.canPower && (!state.desktop || Boolean(menu()?.getClientRects().length))
        async function run(action) {
          if (busy) return
          lock(true)
          notify('pending')
          try {
            const result = await request(action, state.instance)
            if (result.startup) {
              set({ ...state, startup: result.startup })
              notify('')
              return
            }
            if (result.desktop) {
              menu().click()
              if (action === 'shutdown') { notify('desktopExit'); return }
            }
            else if (action === 'shutdown') { notify('stopped'); return }
            notify(result.desktop ? 'desktopRestart' : 'waiting')
            const deadline = Date.now() + 35000
            while (live.current && Date.now() < deadline) {
              await new Promise(resolve => setTimeout(resolve, 900))
              const next = await request('ping').catch(() => null)
              if (!next) continue
              if (next.instance !== state.instance) { location.reload(); return }
              if (result.desktop && !next.busy) { notify(next.last === 'failed' ? 'failed' : 'cancelled'); return }
            }
            notify('timeout')
          } catch { notify('failed') } finally { lock(false) }
        }
        return h('div', { className: 'dss-panel' }, h('style', null, css), h('article', null,
          h('h1', null, h(Icon, { size: 24 }), t('title')),
          ...['restart', 'shutdown'].map(action => h('section', { key: action },
            h('div', null, h('strong', null, t(action)), h('p', null, t(action + 'Hint'))),
            h('button', { type: 'button', disabled: busy || !supported, className: action === 'shutdown' ? 'danger' : '', onClick: () => ask(action) }, t(action)))),
          h('section', null, h('div', null, h('strong', null, t('startup')), h('p', null, t(startup))),
            h('button', { type: 'button', 'aria-label': t('startup'), role: 'switch', 'aria-checked': startup === 'on',
              disabled: busy || !['on', 'off'].includes(startup), onClick: () => run(startup === 'on' ? 'disable' : 'enable') })),
          h('p', { role: 'status' }, message ? t(message) : state && !supported ? t('unavailable') : ''),
          h('dialog', { ref: dialog, 'aria-labelledby': 'dss-confirm', onClose: () => ask(null) },
            h('strong', { id: 'dss-confirm' }, confirm && t(confirm)), h('p', null, t('warning')),
            state?.desktop && h('p', null, t(confirm === 'restart' ? 'desktopRestart' : 'desktopExit')),
            h('footer', null, h('button', { type: 'button', onClick: () => dialog.current.close() }, t('cancel')),
              h('button', { type: 'button', className: 'danger', onClick: () => { dialog.current.close(); run(confirm) } }, t('yes'))))))
      }
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key, locale: key }, Panel))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: key, order: 35, label: () => dictionaries.zh.title, locale: key
      }, Icon))
    }
    return { inject: ['slots', 'locale'], apply }
  }
})
