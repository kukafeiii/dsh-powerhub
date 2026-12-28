window.__ModuleLoader__.load({
  id: 'dsh-powerhub',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let createPortal = null
    try { createPortal = require('react-dom').createPortal } catch { createPortal = null }
    const key = 'dsh-powerhub'
    const dictionaries = {
      zh: {
        title: '掌控台', restart: '重启 DSH', shutdown: '关闭 DSH', startup: '开机自启',
        refresh: '刷新页面', menuLabel: '电源菜单',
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
        title: 'PowerHub', restart: 'Restart DSH', shutdown: 'Shut down DSH', startup: 'Start at sign-in',
        refresh: 'Refresh page', menuLabel: 'Power menu',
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
    const headerCss = `
      .dsh-hdr-btn {display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary,inherit);cursor:pointer;-webkit-app-region:no-drag}
      .dsh-hdr-btn:hover,.dsh-hdr-btn[aria-expanded=true] {background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));color:var(--dsw-alias-label-primary,inherit)}
      .dsh-hdr-btn:focus-visible {outline:2px solid var(--dsw-alias-state-focus,#4d6bfe);outline-offset:1px}
      .dsh-hdr-menu {position:fixed;z-index:2147482000;min-width:160px;padding:6px;border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas);border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.08));box-shadow:0 14px 36px rgba(0,0,0,.18);color:var(--dsw-alias-label-primary,inherit);font:inherit}
      .dsh-hdr-item {display:flex;align-items:center;gap:10px;width:100%;height:38px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;text-align:left;cursor:pointer}
      .dsh-hdr-item:hover,.dsh-hdr-item:focus-visible {background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));outline:none}
      .dsh-hdr-item.danger {color:var(--dsw-alias-state-error-primary,#dc5252)}
      .dsh-hdr-status {position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483001;padding:8px 14px;border-radius:10px;background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-primary,inherit);border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.08));box-shadow:0 8px 24px rgba(0,0,0,.18);font-size:13px}
      .dsh-hdr-dialog {color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-layer-1,Canvas);border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.08));border-radius:14px;box-shadow:0 12px 48px rgba(0,0,0,.24);padding:20px;max-width:min(340px,75vw);font:inherit}
      .dsh-hdr-dialog::backdrop {background:rgba(0,0,0,.28)}
      .dsh-hdr-dialog footer {display:flex;gap:10px;justify-content:flex-end;margin-top:18px}
      .dsh-hdr-dialog button {font:inherit;font-size:14px;padding:7px 14px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.12));background:transparent;color:inherit;cursor:pointer}
      .dsh-hdr-dialog button.danger {color:var(--dsw-alias-state-error-primary,#dc5252)}
    `
    function Icon({ size = 18 }) {
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M12 2 3.5 5.5v6q0 6 8.5 10.5 8.5-4.5 8.5-10.5v-6Z' }),
        h('path', { d: 'M6 12h3l2-4 2 8 2-4h3' }))
    }
    function PowerIcon({ size = 18 }) {
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M12 3v8' }),
        h('path', { d: 'M6.15 6.55a8 8 0 1 0 11.7 0' }))
    }
    async function request(action, instance) {
      const headers = { 'X-Dsh-PowerHub': action }
      if (instance) {
        headers['X-Dsh-PowerHub-Instance'] = instance
        if (['restart', 'shutdown'].includes(action)) headers['X-Dsh-PowerHub-Confirm'] = action
      }
      const response = await fetch('/_dsh-powerhub', {
        headers, method: instance ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(12000)
      })
      if (!response.ok) throw Error(String(response.status))
      return response.json()
    }
    const menu = () => document.querySelector('[data-windows-menu]')?.shadowRoot?.querySelector('[role=menuitem]')
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(key, dictionaries), 'dsh-powerhub: messages')
      const t = ctx.locale.bind(key)
      if (typeof document !== 'undefined' && document.getElementById('dsh-powerhub-header-css') === null) {
        const style = document.createElement('style')
        style.id = 'dsh-powerhub-header-css'
        style.textContent = headerCss
        document.head.append(style)
      }
      function HeaderMenu() {
        const [state, setState] = React.useState(null)
        const [open, setOpen] = React.useState(false)
        const [anchor, setAnchor] = React.useState(null)
        const [confirm, ask] = React.useState(null)
        const [status, setStatus] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const button = React.useRef(null)
        const dialog = React.useRef(null)
        React.useEffect(() => {
          let active = true
          request('read').then(result => { if (active) setState(result) }, () => {})
          return () => { active = false }
        }, [])
        React.useEffect(() => {
          if (!open) return
          const rect = button.current.getBoundingClientRect()
          setAnchor({ top: Math.round(rect.bottom + 6), right: Math.max(8, Math.round(window.innerWidth - rect.right)) })
          const dismiss = event => { if (!event.target.closest('.dsh-hdr-menu') && !event.target.closest('.dsh-hdr-btn')) setOpen(false) }
          const escape = event => { if (event.key === 'Escape') setOpen(false) }
          document.addEventListener('pointerdown', dismiss, true)
          document.addEventListener('keydown', escape, true)
          return () => {
            document.removeEventListener('pointerdown', dismiss, true)
            document.removeEventListener('keydown', escape, true)
          }
        }, [open])
        React.useEffect(() => { if (confirm) dialog.current.showModal() }, [confirm])
        async function perform(action) {
          if (busy || !state?.canPower) return
          setBusy(true)
          setStatus('pending')
          try {
            const result = await request(action, state.instance)
            if (result.desktop) {
              menu().click()
              setStatus(action === 'shutdown' ? 'desktopExit' : 'desktopRestart')
              return
            }
            if (action === 'shutdown') { setStatus('stopped'); return }
            setStatus('waiting')
            const deadline = Date.now() + 35000
            while (Date.now() < deadline) {
              await new Promise(resolve => setTimeout(resolve, 900))
              const next = await request('ping').catch(() => null)
              if (!next) continue
              if (next.instance !== state.instance) { location.reload(); return }
            }
            setStatus('timeout')
          } catch { setStatus('failed') } finally { setBusy(false) }
        }
        const choose = action => {
          setOpen(false)
          if (action === 'refresh') { location.reload(); return }
          ask(action)
        }
        return h(React.Fragment, null,
          h('button', { ref: button, type: 'button', className: 'dsh-hdr-btn', title: t('menuLabel'),
            'aria-label': t('menuLabel'), 'aria-haspopup': 'menu', 'aria-expanded': open,
            onClick: () => setOpen(value => !value) }, h(PowerIcon, { size: 16 })),
          open && h('div', { className: 'dsh-hdr-menu', role: 'menu', style: anchor },
            ...['refresh', 'restart', 'shutdown'].map(action => h('button', {
              type: 'button', role: 'menuitem', key: action,
              className: action === 'shutdown' ? 'dsh-hdr-item danger' : 'dsh-hdr-item',
              disabled: busy || (action !== 'refresh' && !state?.canPower),
              onClick: () => choose(action)
            }, t(action)))),
          status && h('div', { className: 'dsh-hdr-status', role: 'status' }, t(status)),
          h('dialog', { ref: dialog, className: 'dsh-hdr-dialog', 'aria-labelledby': 'dsh-header-confirm',
            onClose: () => ask(null) },
            h('strong', { id: 'dsh-header-confirm' }, confirm && t(confirm)), h('p', null, t('warning')),
            state?.desktop && h('p', null, t(confirm === 'restart' ? 'desktopRestart' : 'desktopExit')),
            h('footer', null,
              h('button', { type: 'button', onClick: () => dialog.current.close() }, t('cancel')),
              h('button', { type: 'button', className: 'danger',
                onClick: () => { dialog.current.close(); perform(confirm) } }, t('yes')))))
      }
      function HeaderMount() {
        const [host, setHost] = React.useState(null)
        React.useLayoutEffect(() => {
          const span = document.createElement('span')
          const inlineStyle = 'display:inline-flex;align-items:center;margin-left:4px;-webkit-app-region:no-drag;'
          const floatingStyle = 'position:fixed;top:12px;right:16px;z-index:2147481000;display:inline-flex;align-items:center;-webkit-app-region:no-drag;'
          span.setAttribute('data-dsh-powerhub-header', '')
          span.style.cssText = inlineStyle
          setHost(span)
          let missingSince = 0
          let fallbackTimer = null
          const place = () => {
            const corner = document.querySelector('[data-conversation-header-corner]')
            if (corner !== null) {
              missingSince = 0
              if (fallbackTimer !== null) { clearTimeout(fallbackTimer); fallbackTimer = null }
              span.style.cssText = inlineStyle
              if (span.parentElement !== corner) corner.appendChild(span)
              return
            }
            // The observer sees our own append too. Leave the floating button in place.
            if (span.parentElement === document.body) return
            if (missingSince === 0) missingSince = Date.now()
            if (fallbackTimer === null) {
              const delay = Math.max(0, 1200 - (Date.now() - missingSince))
              fallbackTimer = setTimeout(() => {
                fallbackTimer = null
                if (document.querySelector('[data-conversation-header-corner]') !== null) { place(); return }
                span.style.cssText = floatingStyle
                document.body.appendChild(span)
              }, delay)
            }
          }
          place()
          const observer = new MutationObserver(place)
          observer.observe(document.body, { childList: true, subtree: true })
          return () => { observer.disconnect(); if (fallbackTimer !== null) clearTimeout(fallbackTimer); span.remove() }
        }, [])
        if (host === null || createPortal === null) return null
        return createPortal(h(HeaderMenu), host)
      }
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
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay', id: 'dsh-powerhub-header', locale: key
      }, HeaderMount))
    }
    return { inject: ['slots', 'locale'], apply }
  }
})
