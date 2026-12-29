import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, RED } from '../../core/theme'
import { crew, near, pairRoles, teamsFor } from '../kit'

const LIMIT = 95
const GOAL = 1900
const CATCH = 46
const RISE = 170
const EARLY = 62
const LIMBS = [
  { part: 'hands', key: 0, x: -84, low: 40, high: 225, rest: 135 },
  { part: 'hands', key: 1, x: 84, low: 40, high: 225, rest: 135 },
  { part: 'feet', key: 0, x: -36, low: -225, high: -45, rest: -140 },
  { part: 'feet', key: 1, x: 36, low: -225, high: -45, rest: -140 },
]
const HOLDS = ['#ff7ac2', '#5cc8ff', '#9ad42a', '#ffc81a']

const climber = (c, x, y, points, col) => {
  points.forEach((q, k) => {
    const isHand = k < 2
    const sx = x + (k % 2 ? 1 : -1) * 22
    const sy = y + (isHand ? -30 : 34)
    line(c, sx, sy, q.x, q.y, 24, INK)
    line(c, sx, sy, q.x, q.y, 15, isHand ? col : '#4b465c')
  })
  box(c, x - 32, y - 46, 64, 92, 24, col, 5)
  points.forEach(q => disc(c, q.x, q.y, 17, q.grip ? '#ffe0b8' : q.slip ? RED : '#fff', 5))
}

export const climbGame = crew({
  id: 'climb',
  cat: 'body',
  name: 'Скалолаз',
  key: 'Один руки, другой ноги',
  rule: 'Держишь кнопку, значит вцепился. Отпустил, и рука тянется вверх: снова зажми её на зацепе. Держаться надо хотя бы двумя.',
  bg: '#c8b6a0',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `hands${k}`, name: 'Руки', keys: ['Левая рука', 'Правая рука'] }),
      k => ({ id: `feet${k}`, name: 'Ноги', keys: ['Левая нога', 'Правая нога'] }),
    ),
  pic(c) {
    for (let k = 0; k < 9; k++) disc(c, 30 + ((k * 97) % 270), 20 + ((k * 53) % 150), 11, HOLDS[k % 4], 4)
    climber(
      c,
      160,
      100,
      [
        { x: 110, y: 36, grip: true },
        { x: 212, y: 24, grip: false },
        { x: 130, y: 164, grip: true },
        { x: 196, y: 150, grip: true },
      ],
      '#ff8c1a',
    )
  },
  make(io) {
    const count = teamsFor(io.b)
    const width = 1560 / count
    const makeHolds = () => {
      const list = []
      for (let h = -260; h < GOAL + 400; h += rnd(60, 82)) list.push(h)
      return list
    }
    const men = Array.from({ length: count }, (_, k) => ({
      k,
      b: 0,
      v: 0,
      safe: 4,
      falls: 0,
      end: 0,
      limbs: LIMBS.map(limb => ({ ...limb, h: limb.rest, grip: false, slip: false, was: false, holds: makeHolds() })),
    }))
    const grips = m => m.limbs.filter(q => q.grip).length
    const reachOf = q => q.holds.filter(h => h > q.h - CATCH && h < q.h + EARLY).sort((a, b) => Math.abs(a - q.h - 8) - Math.abs(b - q.h - 8))[0]
    const stars = () => (io.T < 55 ? 3 : io.T < 72 ? 2 : 1)
    return {
      auto(id) {
        const m = men[Number(id.at(-1))]
        const lag = q => q.h - m.b - q.rest
        return m.limbs
          .filter(q => id.startsWith(q.part))
          .map(q => {
            if (q.grip) {
              const others = m.limbs.filter(p => p !== q && p.grip)
              const isLast = others.every(p => lag(p) >= lag(q))
              return !(isLast && others.length === 3)
            }
            if (q.slip) return false
            return q.was || reachOf(q) - m.b > q.rest + 14
          })
      },
      hud: () => ({ left: LIMIT - io.T, text: count > 1 ? 'Залезть должны все' : 'До вершины!', stars: stars() }),
      update(dt) {
        for (const m of men) {
          if (m.end) continue
          m.safe -= dt
          for (const q of m.limbs) {
            const isHeld = io.held(`${q.part}${m.k}`, q.key)
            if (isHeld && !q.was) {
              q.reach = reachOf(q)
              q.slip = q.reach === undefined
              if (q.slip) snd(150, 0.06, 'square', 0.03)
            }
            if (isHeld && !q.grip && !q.slip) {
              q.h = near(q.h, q.reach, 420 * dt)
              if (q.h === q.reach) {
                q.grip = true
                snd(360 + q.h * 0.1, 0.06, 'triangle', 0.08)
              }
            }
            if (!isHeld) {
              q.grip = false
              q.slip = false
              q.h += RISE * dt
              if (q.h > m.b + q.high) q.h = m.b + q.low
            }
            q.h = q.grip ? q.h : clamp(q.h, m.b + q.low, m.b + q.high)
            q.was = isHeld
          }
          const held = m.limbs.filter(q => q.grip)
          if (held.length >= 2) {
            m.v = 0
            const target = held.reduce((sum, q) => sum + q.h - q.rest, 0) / held.length
            const roofs = held.map(q => q.h - q.low)
            const floors = held.map(q => q.h - q.high)
            m.b = near(m.b, clamp(target, Math.max(...floors) - 30, Math.min(...roofs) + 30), 260 * dt)
          } else if (m.safe <= 0) {
            m.v += 700 * dt
            m.b -= m.v * dt
            for (const q of m.limbs) q.grip = false
            if (m.v > 520 || m.b < 0) {
              m.b = Math.max(0, m.b)
              if (m.v > 200) {
                m.falls++
                io.fx.pop(20 + width * (m.k + 0.5), 380, 'Сорвались!', RED, 46)
                snd(160, 0.35, 'sawtooth', 0.1, 60)
              }
              m.v = 0
              m.safe = 3
              for (const q of m.limbs) q.was = false
            }
          }
          if (m.b >= GOAL) {
            m.end = io.T
            io.fx.burst(20 + width * (m.k + 0.5), 400, '#ffd21f', 26)
          }
        }
        const falls = men.reduce((sum, m) => sum + m.falls, 0)
        if (men.every(m => m.end)) io.win(stars(), `На вершине за ${Math.round(io.T)} с, срывов ${falls}`)
        else if (io.T >= LIMIT) io.win(men.every(m => m.b > GOAL * 0.75) ? 1 : 0, 'До вершины не долезли')
      },
      draw(c) {
        field(c, '#c8b6a0', () => {
          for (const m of men) {
            const left = 20 + width * m.k
            const mid = left + width / 2
            const at = h => 520 - (h - m.b)
            c.save()
            c.beginPath()
            c.rect(left, 0, width, 900)
            c.clip()
            c.fillStyle = m.k % 2 ? '#bda990' : '#c8b6a0'
            c.fillRect(left, 0, width, 900)
            for (let k = -2; k < 14; k++) {
              const h = Math.floor(m.b / 120) * 120 + k * 120 - 500
              disc(c, left + ((((h * 13) % width) + width) % width), at(h), 46, '#0000000d')
            }
            for (const q of m.limbs)
              for (const h of q.holds) {
                if (Math.abs(h - m.b) > 560) continue
                const isNear = !q.grip && h === reachOf(q)
                disc(c, mid + q.x * 1.5, at(h), isNear ? 25 : 20, HOLDS[LIMBS.findIndex(p => p.x === q.x && p.part === q.part)], isNear ? 7 : 4)
              }
            if (at(GOAL) > -200) {
              c.fillStyle = '#8fd14f'
              c.fillRect(left, at(GOAL + 190) - 600, width, 600)
              line(c, mid, at(GOAL + 190), mid, at(GOAL + 330), 8, INK)
              box(c, mid, at(GOAL + 330), 80, 46, 4, RED, 5)
            }
            if (m.safe > 0 && grips(m) < 2) line(c, mid, at(m.b) - 40, mid, 0, 7, '#ffc81a')
            climber(
              c,
              mid,
              at(m.b),
              m.limbs.map(q => ({ x: mid + q.x * 1.5, y: at(q.h), grip: q.grip, slip: q.slip })),
              ['#ff8c1a', '#5cc8ff', '#9b5cff'][m.k],
            )
            io.seat(c, `hands${m.k}`, mid, at(m.b) - 34, 30)
            io.seat(c, `feet${m.k}`, mid, at(m.b) + 26, 24)
            if (m.safe > 0 && !m.end) txt(c, `Хватайтесь! ${Math.ceil(m.safe)}`, mid, 700, 40, { col: RED, st: '#fff' })
            if (m.end) txt(c, 'Вершина!', mid, 300, 60, { col: GRN, st: '#fff' })
            box(c, left + width - 40, 130, 18, 640, 9, '#0002')
            box(c, left + width - 40, 130 + 640 * (1 - clamp(m.b / GOAL, 0.02, 1)), 18, 640 * clamp(m.b / GOAL, 0.02, 1), 9, GRN)
            c.restore()
            if (m.k) line(c, left, 100, left, 890, 8, '#fff8')
          }
        })
      },
    }
  },
})
