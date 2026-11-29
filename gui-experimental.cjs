"use strict"

// Adds a small updated-date label to OpenCode Desktop's Home session rows.
// It reads session timestamps through the plugin's own OpenCode client and
// decorates the existing DOM; it does not modify the app bundle.

const { Plugin, Style } = require("@opencode/plugin/gui")

const CSS = `
[data-opencode-session-date] {
  margin-inline-start: auto;
  flex: 0 0 auto;
  padding-inline-start: 8px;
  font-size: 11px;
  line-height: 1;
  font-weight: 400;
  color: var(--v2-text-text-faint, #8a8a8a);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
  letter-spacing: 0;
}
@media (max-width: 767px) {
  [data-opencode-session-date] {
    font-size: 10px;
    padding-inline-start: 4px;
  }
}
`

const definition = Plugin.define({
  setup(ctx) {
    ctx.add(Style, CSS)

    const zh = (navigator.language || "").toLowerCase().startsWith("zh")
    const TODAY = zh ? "今天" : "Today"
    const YESTERDAY = zh ? "昨天" : "Yesterday"

    const times = new Map()
    let disposed = false
    let retry = 0
    let retryTimer
    let tickTimer
    let refreshTimer
    let observer
    let scheduled = false

    const ROW = '[data-component="home-session-row-container"][data-session-id]'

    const pad = (value) => String(value).padStart(2, "0")

    const sameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

    function format(ts) {
      const date = new Date(ts)
      if (Number.isNaN(date.getTime())) return ""

      const now = new Date()
      const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`

      if (sameDay(date, now)) return `${TODAY} ${clock}`

      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
      if (sameDay(date, yesterday)) return `${YESTERDAY} ${clock}`

      if (date.getFullYear() === now.getFullYear()) {
        return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${clock}`
      }

      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }

    function full(ts) {
      const date = new Date(ts)
      return Number.isNaN(date.getTime()) ? "" : date.toLocaleString()
    }

    async function load() {
      if (disposed) return

      try {
        let cursor
        let pages = 0

        do {
          const input = { parentID: null, archived: false, limit: 200 }
          if (cursor) input.cursor = cursor

          const response = await ctx.client.session.list(input)

          for (const session of response.data || []) {
            const ts = session?.time?.updated ?? session?.time?.created
            if (session?.id && ts) times.set(session.id, ts)
          }

          cursor = response.cursor?.next
          pages += 1
        } while (cursor && pages < 50 && !disposed)

        retry = 0
        schedule()
      } catch (error) {
        if (disposed) return
        console.warn("[session-dates] could not load sessions", error)
        if (retry < 10) {
          retry += 1
          clearTimeout(retryTimer)
          retryTimer = setTimeout(load, Math.min(30_000, 1_000 * 2 ** retry))
        }
      }
    }

    function decorate() {
      if (disposed) return

      const rows = document.querySelectorAll(ROW)

      for (const row of rows) {
        const id = row.getAttribute("data-session-id")
        if (!id) continue

        const labels = row.querySelector('[data-slot="home-session-labels"]')
        if (!labels) continue

        let label = labels.querySelector(":scope > [data-opencode-session-date]")
        if (!label) {
          label = document.createElement("span")
          label.setAttribute("data-opencode-session-date", "")
          labels.appendChild(label)
        }

        const ts = times.get(id)
        const text = ts ? format(ts) : ""
        if (label.textContent !== text) label.textContent = text

        const title = ts ? full(ts) : ""
        if (title) {
          if (label.title !== title) label.title = title
        } else if (label.title) {
          label.removeAttribute("title")
        }
      }
    }

    function schedule() {
      if (disposed || scheduled) return
      scheduled = true
      requestAnimationFrame(() => {
        scheduled = false
        decorate()
      })
    }

    observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue
          if (node.matches?.(ROW) || node.querySelector?.(ROW)) {
            schedule()
            return
          }
        }
      }
    })
    observer.observe(document.documentElement, { childList: true, subtree: true })

    void load()
    tickTimer = setInterval(schedule, 60_000)
    refreshTimer = setInterval(() => void load(), 5 * 60_000)

    return () => {
      disposed = true
      clearTimeout(retryTimer)
      clearInterval(tickTimer)
      clearInterval(refreshTimer)
      observer?.disconnect()
    }
  },
})

exports.default = definition
