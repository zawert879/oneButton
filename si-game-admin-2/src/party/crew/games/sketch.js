import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, pick } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER } from '../../core/theme'
import { crew, near, pairRoles, teamsFor } from '../kit'

const LIMIT = 70
const SPEED = 270
const CATCH = 27
const INKS = ['#e8372f', '#3b6cff', '#1f9d4d']

const arc = (x, y, r, from, to, steps = 18, ry = r) =>
  Array.from({ length: steps + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / steps
    return [x + Math.cos(a) * r, y + Math.sin(a) * ry]
  })

const PICTURES = [
  { name: 'Дом', lines: [[[22, 92], [22, 46], [78, 46], [78, 92], [22, 92]], [[14, 48], [50, 12], [86, 48]], [[42, 92], [42, 66], [58, 66], [58, 92]]] },
  { name: 'Рыба', lines: [arc(42, 50, 32, 0.35, 5.93, 24, 24), [[72, 58], [94, 76], [94, 24], [72, 42]]] },
  { name: 'Звезда', lines: [Array.from({ length: 11 }, (_, k) => [50 + Math.sin((k * Math.PI) / 5) * (k % 2 ? 19 : 45), 52 - Math.cos((k * Math.PI) / 5) * (k % 2 ? 19 : 45)])] },
  { name: 'Сердце', lines: [Array.from({ length: 29 }, (_, k) => { const a = (k / 28) * Math.PI * 2; return [50 + 2.6 * 16 * Math.sin(a) ** 3, 46 - 2.6 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))] })] },
  { name: 'Кораблик', lines: [[[10, 66], [90, 66], [74, 90], [26, 90], [10, 66]], [[50, 66], [50, 10], [82, 56], [50, 56]]] },
  { name: 'Гриб', lines: [arc(50, 50, 38, Math.PI, Math.PI * 2, 18, 38), [[12, 50], [88, 50]], [[38, 50], [36, 90], [64, 90], [62, 50]]] },
  { name: 'Ёлка', lines: [[[50, 6], [74, 36], [62, 36], [84, 62], [66, 62], [90, 86], [10, 86], [34, 62], [16, 62], [38, 36], [26, 36], [50, 6]]] },
]

const dots = lines =>
  lines.flatMap(points => {
    const list = []
    for (let k = 1; k < points.length; k++) {
      const [x1, y1] = points[k - 1]
      const [x2, y2] = points[k]
      const count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 3))
      for (let q = 0; q < count; q++) list.push([x1 + ((x2 - x1) * q) / count, y1 + ((y2 - y1) * q) / count])
    }
    list.push(points.at(-1))
    return list
  })

export const sketchGame = crew({
  id: 'sketch',
  cat: 'thing',
  name: 'Рисовалка',
  key: 'Один ведёт карандаш вбок, другой вверх и вниз',
  rule: 'Обведите рисунок по точкам. Карандаш один, а крутилки две, как на волшебном экране. Наискосок получится, только если жать вместе.',
  bg: '#f7c8d8',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `penX${k}`, name: 'Карандаш вбок', keys: ['← Влево', 'Вправо →'] }),
      k => ({ id: `penY${k}`, name: 'Карандаш вверх-вниз', keys: ['↑ Вверх', '↓ Вниз'] }),
    ),
  pic(c) {
    box(c, 40, 10, 240, 160, 16, PAPER, 6)
    for (const points of PICTURES[0].lines) for (const [x, y] of dots([points]).filter((_, k) => k % 2 === 0)) disc(c, 85 + x * 1.5, 14 + y * 1.5, 3, '#b9b4c6')
    for (const [a, b] of [
      [[107, 152], [107, 86]],
      [[106, 86], [160, 32]],
      [[160, 32], [186, 58]],
    ])
      line(c, ...a, ...b, 8, INKS[0])
    line(c, 188, 56, 222, 14, 16, INK)
    line(c, 188, 56, 220, 17, 9, '#ffc81a')
  },
  make(io) {
    const count = teamsFor(io.b)
    const size = Math.min(660, 1560 / count - 64)
    const start = pick([0, 1, 2, 3, 4, 5, 6])
    const sheets = Array.from({ length: count }, (_, k) => {
      const left = 20 + (1560 / count) * (k + 0.5) - size / 2
      const top = 480 - size / 2
      const make = turn => {
        const picture = PICTURES[(start + k + turn * count) % PICTURES.length]
        const points = dots(picture.lines).map(([x, y]) => ({ x: left + (x / 100) * size, y: top + (y / 100) * size, got: false }))
        return { name: picture.name, points, x: points[0].x, y: points[0].y, vx: 0, vy: 0, trail: [], ink: 0, wait: 0 }
      }
      return { k, left, top, turn: 0, make, done: 0, sum: 0, ...make(0) }
    })
    const pages = 2
    const coverOf = q => q.points.filter(p => p.got).length / q.points.length
    const total = () => sheets.reduce((sum, q) => sum + q.sum + (q.done < pages ? coverOf(q) : 0), 0) / (count * pages)
    const grade = () => (total() >= 0.9 ? 3 : total() >= 0.72 ? 2 : total() >= 0.45 ? 1 : 0)
    const next = q => {
      const last = q.points.findLastIndex(p => p.got && Math.hypot(p.x - q.x, p.y - q.y) < CATCH * 1.6)
      const after = q.points.slice(last + 1).find(p => !p.got)
      if (after && Math.hypot(after.x - q.x, after.y - q.y) < 130) return after
      return q.points.filter(p => !p.got).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]
    }
    return {
      auto(id) {
        const q = sheets[Number(id.at(-1))]
        const goal = next(q)
        if (!goal || q.wait > 0) return 0
        const d = id.startsWith('penX') ? goal.x - q.x - q.vx * 0.12 : goal.y - q.y - q.vy * 0.12
        return Math.abs(d) < 9 ? 0 : d
      },
      hud: () => ({ left: LIMIT - io.T, text: `Обвели ${Math.round(total() * 100)}%`, stars: grade() }),
      update(dt) {
        for (const q of sheets) {
          if (q.done >= pages) continue
          if (q.wait > 0) {
            q.wait -= dt
            if (q.wait <= 0) {
              q.sum += coverOf(q)
              q.done++
              q.turn++
              if (q.done < pages) Object.assign(q, q.make(q.turn))
            }
            continue
          }
          const dx = io.axis(`penX${q.k}`)
          const dy = io.axis(`penY${q.k}`)
          q.vx = near(q.vx, dx * SPEED, 1900 * dt)
          q.vy = near(q.vy, dy * SPEED, 1900 * dt)
          q.x = clamp(q.x + q.vx * dt, q.left, q.left + size)
          q.y = clamp(q.y + q.vy * dt, q.top, q.top + size)
          const last = q.trail.at(-1)
          if (!last || Math.hypot(last.x - q.x, last.y - q.y) > 6) q.trail.push({ x: q.x, y: q.y })
          let isNew = false
          for (const p of q.points) {
            if (p.got || Math.hypot(p.x - q.x, p.y - q.y) > CATCH) continue
            p.got = true
            isNew = true
          }
          if (isNew) snd(420 + coverOf(q) * 500, 0.03, 'triangle', 0.03)
          if (coverOf(q) >= 0.97) {
            q.wait = 1
            io.fx.pop(q.left + size / 2, q.top + size / 2, `${q.name}!`, GRN, 60)
            io.fx.burst(q.left + size / 2, q.top + size / 2, INKS[q.k], 24, 400)
            snd(800, 0.25, 'triangle', 0.13, 1200)
          }
        }
        if (sheets.every(q => q.done >= pages)) io.win(3, `Все рисунки готовы за ${Math.round(io.T)} с`)
        else if (io.T >= LIMIT) io.win(grade(), `Обвели ${Math.round(total() * 100)}%`)
      },
      draw(c) {
        field(c, '#f7c8d8', () => {
          for (const q of sheets) {
            box(c, q.left - 26, q.top - 26, size + 52, size + 52, 26, PAPER, 8)
            if (q.done >= pages) {
              txt(c, 'Готово!', q.left + size / 2, q.top + size / 2, 70, { col: GRN })
              continue
            }
            for (const p of q.points) if (!p.got) disc(c, p.x, p.y, 6, '#b9b4c6')
            if (q.trail.length > 1) {
              c.strokeStyle = INKS[q.k]
              c.lineWidth = 13
              c.lineCap = 'round'
              c.lineJoin = 'round'
              c.beginPath()
              q.trail.forEach((p, k) => (k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
              c.stroke()
              c.lineCap = 'butt'
            }
            line(c, q.x, q.y, q.x + 56, q.y - 78, 26, INK)
            line(c, q.x + 7, q.y - 10, q.x + 52, q.y - 73, 16, '#ffc81a')
            disc(c, q.x, q.y, 7, INKS[q.k])
            io.seat(c, `penX${q.k}`, q.left + 26, q.top + size, 30)
            io.seat(c, `penY${q.k}`, q.left + size - 26, q.top + size, 30)
            txt(c, `Рисунок ${q.done + 1} из ${pages}`, q.left + size / 2, q.top + size + 8, 28, { thin: 1 })
          }
        })
      },
    }
  },
})
