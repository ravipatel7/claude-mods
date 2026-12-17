// Pip, a small original creature that roams along the top of the bar.
// The SVG runs no script: walking and sitting are CSS keyframes, the temper is :hover.
// While hovered, `.hit` widens over the escape path: else Pip outruns the pointer, the
// hover ends and it freezes mid-run.

export const CRITTER_H = 30
const SIZE = 30

export const critterSvg = (width: number) => {
  const w = Math.max(SIZE * 4, Math.floor(width))
  // Pip always flees opposite to its heading, so the walk stays `flee` px clear of both ends.
  const flee = Math.min(130, Math.floor((w - SIZE) / 3))
  const from = flee, to = w - SIZE - flee
  // Seconds per lap: about 22px a second each way, plus two rests.
  const lap = Math.max(16, Math.round((2 * (to - from)) / 22 / 0.7))
  const css = `
svg{--fur:#e58a6b;--dark:#b65f45;--belly:#fbe3d3;--ink:#2d2422}
@media (prefers-color-scheme:dark){svg{--fur:#f0a182;--dark:#c8745a}}
g{transform-box:view-box;transform-origin:0 0}
.walk{animation:walk ${lap}s linear infinite}
.head,.flip{transform-origin:15px 0}
.head{animation:head ${lap}s step-end infinite}
.body{animation:sit ${lap}s linear infinite}
.bob{animation:bob .36s ease-in-out infinite alternate}
.leg{transform-origin:0 22px;animation:step .36s ease-in-out infinite alternate}
.l2{animation-direction:alternate-reverse}
.legs{animation:legs ${lap}s step-end infinite}
.eye{transform-origin:0 15px;animation:blink 4.2s infinite}
.hit{fill:transparent}
.flee{transition:transform 3.5s ease-in-out 1.4s}
.flip{transition:transform 0s 1.4s}
.mad{opacity:0;transition:opacity .2s 1.4s}
.calm{transition:opacity .2s 1.4s}
.skin{fill:var(--fur);transition:fill .3s 1.4s}
.flee:hover{transform:translateX(-${flee}px);transition:transform .55s cubic-bezier(.2,.8,.3,1) .12s}
.flee:hover .flip{transform:scaleX(-1);transition:none}
.flee:hover .hit{width:${flee + 36}px}
.flee:hover .mad{opacity:1;transition:none}
.flee:hover .calm{opacity:0;transition:none}
.flee:hover .skin{fill:#e2553f;transition:none}
@keyframes walk{0%{transform:translateX(${from}px)}35%,50%{transform:translateX(${to}px)}85%,100%{transform:translateX(${from}px)}}
@keyframes head{0%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
@keyframes sit{0%,35%{transform:none}36.5%,48.5%{transform:translateY(3px)}50%,85%{transform:none}86.5%,98.5%{transform:translateY(3px)}100%{transform:none}}
@keyframes legs{0%{opacity:1}36%{opacity:0}49%{opacity:1}86%{opacity:0}99%{opacity:1}}
@keyframes bob{to{transform:translateY(-1.2px)}}
@keyframes step{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}
@keyframes blink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.walk{transform:translateX(${to}px)}}`.replace(/\n/g, '')
  const leg = (x: number, c: string) => `<g transform="translate(${x})"><g class="leg ${c}"><path d="M0 22v6h2" stroke="var(--dark)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${CRITTER_H}" viewBox="0 0 ${w} ${CRITTER_H}"><style>${css}</style>` +
    `<g class="walk"><g class="head"><g class="flee"><rect class="hit" x="-3" width="36" height="30"/><g class="flip">` +
    `<g class="legs">${leg(11.5, '')}${leg(18.5, 'l2')}</g><g class="body"><g class="bob">` +
    // Curled tail, ears, round body, belly.
    `<path d="M6 21q-5 0-4-4t4-2" stroke="var(--dark)" stroke-width="2" stroke-linecap="round" fill="none"/>` +
    `<path class="skin" d="M8 12 7 4.5 13 8zM22 12l1-7.5L17 8z"/><ellipse class="skin" cx="15" cy="16.5" rx="10" ry="9"/>` +
    `<ellipse cx="17" cy="21" rx="5.5" ry="3.6" fill="var(--belly)"/>` +
    `<g class="eye" fill="var(--ink)"><circle cx="15" cy="15" r="1.6"/><circle cx="21" cy="15" r="1.6"/></g>` +
    `<path class="calm" d="M16.5 18q1.5 1.5 3 0" stroke="var(--ink)" stroke-width="1.2" stroke-linecap="round" fill="none"/>` +
    // Irritated: lowered brows, a frown and puffs of steam.
    `<g class="mad" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="m12.5 11.5 4 1.8M23.5 11.5l-4 1.8M16.5 19q1.5-1.5 3 0"/>` +
    `<path d="M3 8q-2-1.5 0-3M27 8q2-1.5 0-3" stroke="#e2553f"/></g>` +
    `</g></g></g></g></g></g></svg>`
}
