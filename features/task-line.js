/**
 * Task Line (Hermes v1 Simple mode): the user wants "1 task running" replaced by what the task IS.
 * Native shows a bare count line ([data-slot='status-tasks-running']) and hides the background
 * process / subagent rows until it is pressed. We press it for him (once per appearance, so it
 * stays a normal toggle) and hide the count line, so the rows themselves show: each background
 * command or subagent goal with its own spinner.
 */
import { host } from '@hermes/plugin-sdk'

const CSS = `
/* Background task rows: a plain-English description instead of the raw shell command. */
[data-slot="composer-status-stack"] span[data-sv-desc] { font-size: 0 !important; }
[data-slot="composer-status-stack"] span[data-sv-desc]::before { content: attr(data-sv-desc); font-size: .73rem; }
[data-slot="status-tasks-running"][data-tl-open] { display: none !important; }
`

const DESC_PROMPT = 'In 3 to 7 plain English words, say what this background computer task is doing, ' +
  'for a non-technical person. Start with a verb in -ing form. No file paths, no code, no quotes, no punctuation at the end.'
const looksLikeCommand = t => /[~\/]|&&|\s-{1,2}[a-z]|\b(python3?|node|bash|ssh|curl|npm|cd)\b/i.test(t)
const redact = t => t.replace(/\b(?:sk|pk|rk|ghp|gho)[-_][A-Za-z0-9_-]{12,}/g, '[key]').replace(/\b\d{8,10}:[A-Za-z0-9_-]{30,}/g, '[token]').slice(0, 500)

export default {
  id: 'task-line',
  name: 'Task Line',
  register(ctx) {
    const style = document.createElement('style')
    style.dataset.taskLine = ''
    style.textContent = CSS
    document.head.appendChild(style)

    const clicked = new WeakMap()
    let raf = 0
    const apply = () => {
      raf = 0
      for (const line of document.querySelectorAll('[data-slot="status-tasks-running"]')) {
        const trig = line.querySelector('button[aria-expanded]')
        if (!trig) continue
        const open = trig.getAttribute('aria-expanded') === 'true'
        if (open !== line.hasAttribute('data-tl-open')) line.toggleAttribute('data-tl-open', open)
        if (!open && Date.now() - (clicked.get(line) || 0) > 1500) { clicked.set(line, Date.now()); trig.click() }
      }
      describe()
    }
    const cache = new Map(Object.entries(ctx.storage?.get?.('desc', {}) || {}))
    const pending = new Set()
    const describe = () => {
      for (const sp of document.querySelectorAll('[data-slot="composer-status-stack"] span.truncate.flex-1')) {
        const raw = sp.textContent.trim()
        if (sp.dataset.svRaw === raw && sp.hasAttribute('data-sv-desc')) continue
        if (!raw || !looksLikeCommand(raw)) { sp.removeAttribute('data-sv-desc'); continue }
        sp.dataset.svRaw = raw
        sp.title = raw
        const hit = cache.get(raw)
        if (hit) { sp.setAttribute('data-sv-desc', hit); continue }
        if (pending.has(raw)) continue
        pending.add(raw)
        Promise.resolve(host.request('llm.oneshot', { profile: 'default', task: 'working_summary', temperature: 0.2, max_tokens: 24, instructions: DESC_PROMPT, input: redact(raw) }))
          .then(res => {
            let d = String(typeof res === 'string' ? res : res?.text || '').trim().replace(/^["']|["'.]$/g, '')
            if (!d || d.length > 60 || /[—–]/.test(d)) return
            d = d[0].toUpperCase() + d.slice(1)
            cache.set(raw, d)
            if (cache.size > 100) cache.delete(cache.keys().next().value)
            try { ctx.storage?.set?.('desc', Object.fromEntries(cache)) } catch {}
            for (const el of document.querySelectorAll('[data-slot="composer-status-stack"] span[data-sv-raw]')) if (el.dataset.svRaw === raw) el.setAttribute('data-sv-desc', d)
          })
          .catch(() => {})
          .finally(() => pending.delete(raw))
      }
    }

    const mo = new MutationObserver(() => { if (!raf) raf = setTimeout(apply, 400) })
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'], characterData: true })
    apply()

    ctx.onDispose(() => {
      mo.disconnect()
      if (raf) clearTimeout(raf)
      style.remove()
      document.querySelectorAll('[data-tl-open]').forEach(e => e.removeAttribute('data-tl-open'))
      document.querySelectorAll('[data-sv-desc]').forEach(e => e.removeAttribute('data-sv-desc'))
    })
  }
}
