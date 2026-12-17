import { atom, read, update } from 'claude-code'
import type { ElementTable, EngineInterface, Register } from 'claude-code'

import type { Limit } from '../types'
import { CRITTER_H, critterSvg } from './critter'

const limits = atom({ plugin: 'usage-bar', key: 'limits' } as const, [])
const now = atom({ plugin: 'usage-bar', key: 'now' } as const, 0)

// Lucide icons (ISC license), 24x24 stroke paths.
const ICONS = {
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
}
type IconName = keyof typeof ICONS

// Per-pill tint: [light bg, light accent, dark bg, dark accent].
const TINTS = {
  sage: ['#e4ebe5', '#5d7a64', '#263129', '#9cc2a5'],
  violet: ['#e8e5f6', '#6f5fc4', '#2b2843', '#b4a9f2'],
}
type Tint = keyof typeof TINTS

const WINDOWS = [
  { kind: 'five_hour', label: '5h', icon: 'gauge', tint: 'sage', ms: 5 * 3600_000 },
  { kind: 'seven_day', label: '7d', icon: 'calendar', tint: 'violet', ms: 7 * 86400_000 },
] as const

export const fmtLeft = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60_000))
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60
  return d ? `${d}d ${h}h` : h ? `${h}h ${mm}m` : `${mm}m`
}

type Piece =
  | { t: 'icon'; name: IconName }
  | { t: 'text'; s: string; bold?: boolean; muted?: boolean }
  | { t: 'bar'; pct: number; pace: number | null; w?: number }
  | { t: 'sep' }

type Pill = { key: string; tint: Tint; alt: string; pieces: Piece[] }

const buildPills = (ls: Limit[], at: number): Pill[] => {
  const pills: Pill[] = []
  for (const w of WINDOWS) {
    const l = ls.find(x => x.kind === w.kind)
    if (!l) continue
    const resetAt = l.resetsAt ? Date.parse(l.resetsAt) : NaN
    const left = Number.isNaN(resetAt) || !at ? null : resetAt - at
    // Pace marker: share of the window's time already elapsed.
    const pace = left === null ? null : Math.min(1, Math.max(0, 1 - left / w.ms))
    const pct = Math.round(l.percentUsed)
    const pieces: Piece[] = [
      { t: 'icon', name: w.icon },
      { t: 'text', s: w.label, muted: true },
      { t: 'bar', pct: l.percentUsed, pace },
      { t: 'text', s: `${pct}%`, bold: true },
    ]
    if (left !== null) pieces.push({ t: 'sep' }, { t: 'icon', name: 'history' }, { t: 'text', s: fmtLeft(left), muted: true })
    pills.push({ key: w.kind, tint: w.tint, alt: `${w.label} limit ${pct}% used${left !== null ? `, resets in ${fmtLeft(left)}` : ''}`, pieces })
  }
  return pills
}

// --- Desktop: one SVG per pill; colors switch with prefers-color-scheme. ---

const H = 24, PAD = 8, ICON = 14, GAP = 5, CW = 7.3, BAR_W = 44, FONT = 12, PILL_GAP = 6
// ponytail: desktop reports width in code-font cells, not px; calibrated by eye. Tune if the row over/undershoots.
const CELL_PX = 7.8

const pieceW = (p: Piece) =>
  p.t === 'icon' ? ICON : p.t === 'text' ? p.s.length * CW : p.t === 'bar' ? p.w ?? BAR_W : 1

// One pill as a group at x; its tint arrives as CSS vars on its class.
const pillSvg = (tint: Tint, pieces: Piece[], x0: number) => {
  const w = Math.ceil(PAD * 2 + pieces.reduce((a, p) => a + pieceW(p), 0) + GAP * (pieces.length - 1))
  const mid = H / 2
  let x = PAD
  const body = pieces.map(p => {
    const at = x
    x += pieceW(p) + GAP
    switch (p.t) {
      case 'icon':
        return `<svg x="${at}" y="${mid - ICON / 2}" width="${ICON}" height="${ICON}" viewBox="0 0 24 24" class="ic">${ICONS[p.name]}</svg>`
      case 'text':
        return `<text x="${at}" y="${mid}" class="${p.muted ? 'mu' : 'fg'}${p.bold ? ' b' : ''}">${p.s}</text>`
      case 'sep':
        return `<rect x="${at}" y="${mid - 6}" width="1" height="12" class="tr"/>`
      case 'bar': {
        const bw = p.w ?? BAR_W
        const fill = (Math.max(0, Math.min(100, p.pct)) / 100) * bw
        const mark = p.pace === null ? '' : `<rect x="${(at + p.pace * (bw - 2)).toFixed(1)}" y="${mid - 6}" width="2" height="12" rx="1" class="mk"/>`
        return `<rect x="${at}" y="${mid - 2.5}" width="${bw}" height="5" rx="2.5" class="tr"/>` +
          `<rect x="${at}" y="${mid - 2.5}" width="${fill.toFixed(1)}" height="5" rx="2.5" class="fi"/>` +
          // A nested svg clips the sheen to the filled part.
          `<svg x="${at}" y="${mid - 2.5}" width="${fill.toFixed(1)}" height="5"><rect x="-30" width="30" height="5" rx="2.5" class="sh" style="--to:${Math.ceil(fill) + 30}px"/></svg>${mark}`
      }
    }
  }).join('')
  return { width: w, body: `<g class="t-${tint}" transform="translate(${x0})"><rect class="pill" width="${w}" height="${H}" rx="${H / 2}"/>${body}</g>` }
}

const tintCss = (i: 0 | 2) =>
  Object.entries(TINTS).map(([k, v]) => `.t-${k}{--bg:${v[i]};--ac:${v[i + 1]}}`).join('')

// The whole row as one SVG sized to `avail` px: the bars stretch so the pills fill it.
// Narrower than natural, the surface scales it down rather than wrapping.
const naturalW = (pills: Pill[]) =>
  pills.reduce((a, p) => a + pillSvg(p.tint, p.pieces, 0).width, 0) + PILL_GAP * (pills.length - 1)

export const rowSvg = (pills: Pill[], avail = 0) => {
  const extra = Math.max(0, avail - naturalW(pills))
  const bars = pills.flatMap(p => p.pieces.filter(x => x.t === 'bar'))
  // Floor per bar so rounded pill widths never overshoot `avail`.
  const grow = bars.length ? Math.floor(extra / bars.length) : 0
  let x = 0
  const groups = pills.map(p => {
    const pieces = p.pieces.map(q => (q.t === 'bar' ? { ...q, w: BAR_W + grow } : q))
    const g = pillSvg(p.tint, pieces, Math.round(x))
    x += g.width + PILL_GAP
    return g.body
  }).join('')
  const w = Math.max(1, Math.round(x - PILL_GAP))
  const css =
    `svg{--fg:#2a2d2b;--mu:#5f6661;--tr:rgba(0,0,0,.13);--mk:#3a3f3c}${tintCss(0)}` +
    `@media (prefers-color-scheme:dark){svg{--fg:#ecebe8;--mu:#a9aea9;--tr:rgba(255,255,255,.18);--mk:#ecebe8}${tintCss(2)}}` +
    `.pill{fill:var(--bg)}.ic{fill:none;stroke:var(--ac);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}` +
    `text{font:500 ${FONT}px ui-monospace,"SF Mono",Menlo,monospace;dominant-baseline:central}` +
    `.fg{fill:var(--fg)}.mu{fill:var(--mu)}.b{font-weight:700;fill:var(--fg)}.tr{fill:var(--tr)}.fi{fill:var(--ac)}.mk{fill:var(--mk)}` +
    `.fi{filter:drop-shadow(0 0 3px var(--ac));animation:glow 2.4s ease-in-out infinite alternate}.sh{fill:#fff;opacity:.45;animation:sheen 3.6s ease-in-out infinite}` +
    `@keyframes glow{from{filter:drop-shadow(0 0 1px var(--ac))}to{filter:drop-shadow(0 0 5px var(--ac))}}` +
    `@keyframes sheen{60%,100%{transform:translateX(var(--to))}}` +
    `@media (prefers-reduced-motion:reduce){.fi{animation:none}.sh{display:none}}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}"><style>${css}</style>${groups}</svg>`
}

// --- Terminal: text in theme color keys, so light and dark themes both read. ---

const TERM_ICON: Record<IconName, string> = {
  gauge: '◷', calendar: '▦', history: '↺',
}
const TERM_COLOR: Record<Tint, string> = {
  sage: 'success', violet: 'permission',
}
const termBar = (pct: number) => {
  const n = Math.round((Math.max(0, Math.min(100, pct)) / 100) * 8)
  return ['━'.repeat(n), '━'.repeat(8 - n)]
}

// Markdown for surfaces that show the row's text, and for the model.
export const summary = (ls: Limit[], at: number) =>
  WINDOWS.flatMap(w => {
    const l = ls.find(x => x.kind === w.kind)
    if (!l) return []
    const left = l.resetsAt && at ? Date.parse(l.resetsAt) - at : NaN
    if (Number.isNaN(left)) return [`**${w.label}** ${Math.round(l.percentUsed)}%`]
    const pace = Math.round(Math.min(1, Math.max(0, 1 - left / w.ms)) * 100)
    const flag = l.percentUsed > pace ? ' · ahead of pace' : ''
    return [`**${w.label}** ${Math.round(l.percentUsed)}% used · ${pace}% of window elapsed${flag} · resets in ${fmtLeft(left)}`]
  }).join('  \n') || 'No rate limits reported (they show on a Pro or Max subscription).'

const PANE = 'usage-bar'
const openPane = ($: { ui: { open: (a: { id: string; title: string }) => Promise<unknown> } }) =>
  $.ui.open({ id: PANE, title: 'Usage' })

type TermEls = ElementTable<'terminal'>
const termTree = ({ Box, Text }: TermEls, pills: Pill[]) => (
  <Box flexWrap="wrap" columnGap={3}>
    {pills.map(p => (
      <Box key={p.key}>
        <Text>
          {p.pieces.map(x => {
            if (x.t === 'icon') return <Text color={TERM_COLOR[p.tint]}>{TERM_ICON[x.name]} </Text>
            if (x.t === 'text') return <Text bold={x.bold} dimColor={x.muted}>{x.s} </Text>
            if (x.t === 'sep') return <Text dimColor>· </Text>
            const [full, empty] = termBar(x.pct)
            return <Text><Text color={TERM_COLOR[p.tint]}>{full}</Text><Text dimColor>{empty}</Text> </Text>
          })}
        </Text>
      </Box>
    ))}
  </Box>
)

type SvgEls = ElementTable<'desktop' | 'vscode' | 'mobile'>
const svgTree = ({ Svg }: SvgEls, pills: Pill[], columns: number) => {
  const avail = Math.floor(columns * CELL_PX)
  return <Svg source={rowSvg(pills, avail)} alt={pills.map(p => p.alt).join('; ')} width={avail} />
}

const currentPills = async ($: Parameters<typeof read>[0]) =>
  buildPills(await read($, limits), await read($, now))

// With the theme-studio mod installed, a row of two dropdowns under the pills picks its
// look and mode through its /look command. Without it, the value is unset and no row draws.
const STUDIO = { plugin: 'theme-studio', key: 'current' } as const
const themePicker = async ($: EngineInterface, { Box, Select }: SvgEls) => {
  const { value: c } = await $.state.get(STUDIO)
  if (!c) return null
  const look = (v: string) => void $.command.run({ command: 'look', args: v })
  return (
    <Box flexDirection="row" gap={2}>
      <Select key="theme-look" label="Theme" value={c.look} options={c.looks.map(l => ({ value: l.id, label: l.label }))} onSelect={look} />
      <Select
        key="theme-mode"
        label={c.variant === 'day' ? `☀ ${c.variantLabel}` : `☾ ${c.variantLabel}`}
        value={c.mode}
        options={[
          { value: 'auto', label: `Auto (light ${c.dayStart}:00–${c.nightStart}:00)` },
          { value: 'light', label: 'Always light' },
          { value: 'dark', label: 'Always dark' },
        ]}
        onSelect={look}
      />
    </Box>
  )
}

// Null when there is nothing to draw: a new session has no limits until its first reply,
// and an empty SVG stretched to the band's width becomes a huge blank box.
const withPicker = async ($: EngineInterface, els: SvgEls, pills: Pill[], columns: number) => {
  const picker = await themePicker($, els)
  // Pip has an Svg of its own: its source never changes, so the minute tick does not restart it.
  const width = Math.floor(columns * CELL_PX)
  const row = pills.length ? (
    <els.Box flexDirection="column">
      <els.Svg source={critterSvg(width)} alt="Pip, a small creature walking along the bar" width={width} height={CRITTER_H} isInteractive />
      {svgTree(els, pills, columns)}
    </els.Box>
  ) : null
  return picker && row ? <els.Box flexDirection="column" gap={1}>{row}{picker}</els.Box> : row ?? picker
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const u = await $.session.usage()
    await update($, limits, () => u.rateLimits)
    const tick = async () => {
      const ms = await $.clock.now()
      await update($, now, () => ms)
    }
    await tick()
    // ponytail: minute tick only drives the reset countdown; finer is wasted redraws.
    $.clock.every(60_000, () => void tick())
    await $.command.register({ name: 'usage-bar', description: 'Show 5h / 7d rate limits in a pane' })
    // VS Code has no band above the prompt, so the pane stands in for it there.
    if ((await $.session.surfaces()).includes('vscode')) void openPane($)
    return next(e)
  })

  on('session.attach', { surface: 'vscode' }, ($, e, next) => {
    void openPane($)
    return next(e)
  })

  // Surfaces that draw mod UI replace the row's text with live pills; the rest
  // (Remote Control on a phone mirrors text only) show the markdown summary.
  on('command.run', { command: 'usage-bar' }, async $ => {
    void openPane($)
    return { text: summary(await read($, limits), await read($, now)) }
  })

  on('ui.render', { component: 'CommandOutput', props: { command: 'usage-bar' } }, async ($, e, next) => {
    const pills = await currentPills($)
    if (!pills.length) return next(e)
    const columns = Math.max(20, (e.viewport?.columns ?? 80) - 4)
    return e.surface === 'terminal'
      ? termTree($.ui.resolve(e), pills)
      : svgTree($.ui.resolve(e), pills, columns)
  })

  on('session.measure', async ($, e, next) => {
    await update($, limits, () => e.rateLimits)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const pills = await currentPills($)
    if (e.surface === 'terminal') return pills.length ? termTree($.ui.resolve(e), pills) : next(e)
    return (await withPicker($, $.ui.resolve(e), pills, e.props.bodyColumns)) ?? next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const pills = await currentPills($)
    const { Text } = $.ui.resolve(e)
    const empty = <Text dimColor>No rate limits yet. They appear after the first reply on a Pro or Max plan.</Text>
    if (e.surface === 'terminal') return pills.length ? termTree($.ui.resolve(e), pills) : empty
    return (await withPicker($, $.ui.resolve(e), pills, e.props.bodyColumns)) ?? empty
  })
}
