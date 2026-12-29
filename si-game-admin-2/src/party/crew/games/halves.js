import { box, disc, field, line, star, txt } from '../../core/draw'
import { clamp, mixed, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, RED } from '../../core/theme'
import { crew, pairRoles, teamsFor } from '../kit'

const LIMIT = 95
const GROUND = 740
const TALL = 92
const LOW = 48
const RUN = 330
const JUMP = 790
const FALL = 2050

const makeLevel = () => {
  const items = []
  let x = 900
  let last = ''
  for (let k = 0; k < 20; k++) {
    const kind = mixed(['gap', 'spike', 'beam', 'step', 'gap', 'beam'].filter(q => q !== last))[0]
    last = kind
    const w = { gap: rnd(150, 200), spike: 74, beam: 240, step: 90 }[kind]
    items.push({ kind, x, w })
    x += w + rnd(230, 330)
  }
  return { items, end: x + 200 }
}

const spikes = (c, x, w) => {
  c.fillStyle = '#b9c2cf'
  c.strokeStyle = INK
  c.lineWidth = 5
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(x, GROUND)
  for (let k = 0; k < 3; k++) {
    c.lineTo(x + (w / 3) * (k + 0.5), GROUND - 46)
    c.lineTo(x + (w / 3) * (k + 1), GROUND)
  }
  c.closePath()
  c.fill()
  c.stroke()
}

export const halvesGame = crew({
  id: 'halves',
  cat: 'body',
  name: 'Половинки',
  key: 'Один бегает, другой прыгает и приседает',
  rule: 'Один герой на двоих. Через ямы, шипы и тумбы прыгаем, под балками приседаем. Упали: снова перед препятствием.',
  bg: '#9ad9f2',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `run${k}`, name: 'Бег', keys: ['← Беги', 'Беги →'] }),
      k => ({ id: `jump${k}`, name: 'Прыжки', keys: ['Прыгай', 'Приседай'] }),
    ),
  pic(c) {
    c.fillStyle = '#6fbf4a'
    c.fillRect(0, 130, 130, 50)
    c.fillRect(200, 130, 120, 50)
    c.save()
    c.translate(0, -610)
    spikes(c, 236, 60)
    c.restore()
    disc(c, 165, 60, 26, '#ff8c1a', 5)
    disc(c, 165, 92, 26, '#5cc8ff', 5)
    star(c, 270, 40, 16)
  },
  make(io) {
    const { items, end } = makeLevel()
    const count = teamsFor(io.b)
    const heroes = Array.from({ length: count }, (_, k) => ({ k, x: 220 + k * 80, y: 0, v: 0, tall: TALL, dead: 0, falls: 0, end: 0, safe: 220, step: 0 }))
    const coins = items.filter(q => q.kind !== 'beam').map(q => ({ x: q.x + q.w / 2, y: 190, got: false }))
    let cam = 0
    const stars = () => (io.T < 52 ? 3 : io.T < 70 ? 2 : 1)
    const floorAt = (x, y) => {
      if (items.some(q => q.kind === 'gap' && x > q.x + 14 && x < q.x + q.w - 14)) return -999
      const step = items.find(q => q.kind === 'step' && x > q.x - 22 && x < q.x + q.w + 22)
      return step && y >= 76 ? 84 : 0
    }
    const wallAt = (h, x) =>
      items.some(q => {
        if (q.kind === 'step') return h.y < 76 && x > q.x - 24 && x < q.x + q.w + 24
        return q.kind === 'beam' && h.y + h.tall > 62 && h.y < 190 && x > q.x - 24 && x < q.x + q.w + 24
      })
    const die = (h, text) => {
      h.dead = 0.9
      h.falls++
      io.fx.pop(h.x - cam, GROUND - 160, text, RED, 46)
      snd(200, 0.35, 'sawtooth', 0.1, 60)
    }
    return {
      press(id, key) {
        if (!id.startsWith('jump') || key !== 0) return
        const h = heroes[Number(id.at(-1))]
        if (h.dead > 0 || h.end || h.v !== 0 || h.y !== Math.max(0, floorAt(h.x, h.y))) return
        h.v = JUMP
        snd(360, 0.16, 'triangle', 0.08, 640)
      },
      auto(id) {
        const h = heroes[Number(id.at(-1))]
        if (id.startsWith('run')) return 1
        const next = items.find(q => q.x + q.w > h.x - 30)
        if (!next) return 0
        const gap = next.x - h.x
        if (next.kind === 'beam') return [false, gap < 150]
        return [gap < (next.kind === 'gap' ? 62 : 112) && gap > -10, false]
      },
      hud: () => ({ left: LIMIT - io.T, text: count > 1 ? 'Дойти должны все' : `Звёздочки: ${coins.filter(q => q.got).length}`, stars: stars() }),
      update(dt) {
        const inGame = heroes.filter(h => !h.end)
        const goal = inGame.length ? Math.min(...inGame.map(h => h.x)) * 0.6 + Math.max(...inGame.map(h => h.x)) * 0.4 - 560 : cam
        cam += (Math.max(0, goal) - cam) * Math.min(1, dt * 4)
        for (const h of heroes) {
          if (h.end) continue
          if (h.dead > 0) {
            h.dead -= dt
            if (h.dead <= 0) Object.assign(h, { x: h.safe, y: 0, v: 0 })
            continue
          }
          const isLow = io.held(`jump${h.k}`, 1)
          const isUnder = items.some(q => q.kind === 'beam' && h.x > q.x - 24 && h.x < q.x + q.w + 24)
          h.tall = isLow || (isUnder && h.tall === LOW) ? LOW : TALL
          const dir = io.axis(`run${h.k}`)
          const next = clamp(h.x + dir * RUN * (h.tall === LOW && h.y === 0 ? 0.72 : 1) * dt, cam + 30, cam + 1560)
          if (!wallAt(h, next)) h.x = next
          h.step += Math.abs(dir) * dt * 14
          const floor = floorAt(h.x, h.y)
          h.v -= FALL * dt
          h.y += h.v * dt
          if (h.v <= 0 && h.y <= floor) {
            h.y = floor
            h.v = 0
          }
          if (h.y < -170) die(h, 'Ой, яма!')
          else if (h.y < 34 && items.some(q => q.kind === 'spike' && h.x > q.x - 12 && h.x < q.x + q.w + 12)) die(h, 'Колется!')
          const passed = items.filter(q => q.x + q.w + 40 < h.x).at(-1)
          if (passed && h.y === 0) h.safe = passed.x + passed.w + 70
          for (const q of coins)
            if (!q.got && Math.abs(q.x - h.x) < 48 && Math.abs(q.y - h.y - 46) < 70) {
              q.got = true
              io.fx.burst(q.x - cam, GROUND - q.y, '#ffd21f', 10)
              snd(1000, 0.12, 'triangle', 0.09, 1400)
            }
          if (h.x >= end) {
            h.end = io.T
            io.fx.burst(h.x - cam, GROUND - 100, '#ffd21f', 24)
          }
        }
        const falls = heroes.reduce((sum, h) => sum + h.falls, 0)
        if (heroes.every(h => h.end)) io.win(stars(), `Добежали за ${Math.round(io.T)} с, падений ${falls}`)
        else if (io.T >= LIMIT) io.win(heroes.every(h => h.x > end * 0.75) ? 1 : 0, 'Не добежали')
      },
      draw(c) {
        field(c, '#9ad9f2', () => {
          for (let k = 0; k < 7; k++) disc(c, ((((k * 310 - cam * 0.3) % 2000) + 2000) % 2000) - 200, 620, 170 + (k % 3) * 40, '#84cbb0')
          c.save()
          c.translate(-cam, 0)
          c.fillStyle = '#6fbf4a'
          let from = -200
          for (const q of [...items.filter(p => p.kind === 'gap'), { x: end + 1600, w: 0 }]) {
            c.fillStyle = '#a9713a'
            c.fillRect(from, GROUND, q.x - from, 200)
            c.fillStyle = '#6fbf4a'
            c.fillRect(from, GROUND, q.x - from, 26)
            from = q.x + q.w
          }
          for (const q of items) {
            if (q.x > cam + 1700 || q.x + q.w < cam - 100) continue
            if (q.kind === 'spike') spikes(c, q.x, q.w)
            if (q.kind === 'step') {
              box(c, q.x, GROUND - 84, q.w, 86, 8, '#b98a4a', 6)
              line(c, q.x + 12, GROUND - 42, q.x + q.w - 12, GROUND - 42, 5, '#8b5a2b')
            }
            if (q.kind === 'beam') {
              box(c, q.x, GROUND - 200, q.w, 138, 10, '#8d879c', 6)
              for (let k = 30; k < q.w; k += 60) line(c, q.x + k, GROUND - 190, q.x + k - 20, GROUND - 74, 8, '#ffc81a')
            }
          }
          for (const q of coins) if (!q.got) star(c, q.x, GROUND - q.y - 46 + Math.sin(io.T * 4 + q.x) * 5, 20)
          line(c, end, GROUND, end, GROUND - 260, 10, INK)
          box(c, end, GROUND - 260, 130, 74, 6, RED, 5)
          txt(c, 'Финиш', end + 65, GROUND - 222, 28, { col: '#fff' })
          for (const h of heroes) {
            if (h.end) continue
            const y = GROUND - h.y
            c.globalAlpha = h.dead > 0 ? 0.4 : 1
            for (const k of [0, 1]) line(c, h.x + k * 18 - 9, y - 18, h.x + k * 18 - 9 + Math.sin(h.step + k * Math.PI) * 14, y - 2, 10, INK)
            const squash = h.tall === LOW
            io.seat(c, `run${h.k}`, h.x, y - (squash ? 28 : 34), 27)
            io.seat(c, `jump${h.k}`, h.x + (squash ? 34 : 0), y - (squash ? 28 : 78), 27)
            c.globalAlpha = 1
          }
          c.restore()
          c.fillStyle = '#fff9'
          c.fillRect(300, 850, 1000, 14)
          for (const h of heroes) disc(c, 300 + 1000 * clamp(h.x / end, 0, 1), 857, 14, ['#ff8c1a', '#5cc8ff', '#9b5cff'][h.k], 4)
          if (heroes.some(h => h.end) && heroes.some(h => !h.end)) txt(c, 'Ждём остальных', 800, 820, 34, { col: GRN, st: '#fff' })
        })
      },
    }
  },
})
