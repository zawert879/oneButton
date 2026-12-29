import { box, disc, field, line, ring, star, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PI, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 75
const SPARE = 7
const BALL = 19
const TOP = 112
const REST = 0.42
const UP = -0.5
const PADS = ['#ff7ac2', '#5cc8ff', '#9ad42a', '#ffc81a', '#9b5cff', '#ff8c1a']

export const flipperGame = crew({
  id: 'flipper',
  cat: 'thing',
  name: 'Большой флиппер',
  key: 'У каждого своя пара лопаток',
  rule: 'Общий стол, лопатки у всех свои. Шарик над твоими: бей! Собирайте звёзды и не давайте шарикам упасть.',
  bg: '#4b3f8f',
  roles: (n, b) => Array.from({ length: clamp(Math.round(b / 2), 2, 6) }, (_, k) => ({ id: `pair${k}`, name: `Лопатки ${k + 1}`, keys: ['Левая лопатка', 'Правая лопатка'] })),
  pic(c) {
    c.fillStyle = '#4b3f8f'
    c.fillRect(0, 0, 320, 180)
    disc(c, 90, 56, 24, '#ff7ac2', 5)
    disc(c, 220, 48, 24, '#5cc8ff', 5)
    star(c, 156, 36, 18)
    disc(c, 170, 92, 12, '#fff', 5)
    line(c, 90, 128, 146, 152, 17, INK)
    line(c, 90, 128, 146, 152, 10, '#ffc81a')
    line(c, 230, 128, 176, 118, 17, INK)
    line(c, 230, 128, 176, 118, 10, '#ffc81a')
  },
  make(io) {
    const count = io.roles.length
    const wide = 1560 / count
    const length = Math.min(count < 3 ? 235 : 160, wide * 0.36)
    const pads = Array.from({ length: count * 2 }, (_, k) => {
      const pair = Math.floor(k / 2)
      const isRight = k % 2 === 1
      return { pair, key: k % 2, isRight, x: 20 + wide * pair + (isRight ? wide - wide * 0.1 : wide * 0.1), y: 762, a: REST, w: 0 }
    })
    const bumps = Array.from({ length: Math.max(3, count) }, (_, k, all = Math.max(3, count)) => ({ x: 160 + ((k + 0.5) * 1280) / all, y: k % 2 ? 300 : 420, r: 46, hit: 0, col: PADS[k % 6] }))
    const goal = 14 + count * 3
    const stars = []
    let balls = []
    let spare = SPARE
    let got = 0
    let wait = 0.4
    const most = clamp(Math.ceil(count / 2), 1, 3)
    const plant = () => {
      for (let k = 0; k < 30; k++) {
        const q = { x: rnd(120, 1480), y: rnd(170, 560) }
        if (bumps.some(p => Math.hypot(p.x - q.x, p.y - q.y) < p.r + 60) || stars.some(p => Math.hypot(p.x - q.x, p.y - q.y) < 110)) continue
        stars.push(q)
        return
      }
    }
    while (stars.length < 6 + count) plant()
    const tipOf = q => {
      const a = q.isRight ? PI - q.a : q.a
      return { x: q.x + Math.cos(a) * length, y: q.y + Math.sin(a) * length }
    }
    const hits = (b, x1, y1, x2, y2, r) => {
      const dx = x2 - x1
      const dy = y2 - y1
      const t = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy), 0, 1)
      const px = x1 + dx * t
      const py = y1 + dy * t
      const d = Math.hypot(b.x - px, b.y - py) || 0.01
      return d < r + BALL ? { nx: (b.x - px) / d, ny: (b.y - py) / d, gap: r + BALL - d, t } : null
    }
    const bounce = (b, hit, k, vx = 0, vy = 0) => {
      b.x += hit.nx * hit.gap
      b.y += hit.ny * hit.gap
      const v = (b.vx - vx) * hit.nx + (b.vy - vy) * hit.ny
      if (v >= 0) return 0
      b.vx -= hit.nx * v * (1 + k)
      b.vy -= hit.ny * v * (1 + k)
      return -v
    }
    const grade = () => (got >= goal ? 3 : got >= goal * 0.65 ? 2 : got >= goal * 0.35 ? 1 : 0)
    return {
      press(id, key) {
        snd(key ? 210 : 190, 0.04, 'square', 0.05)
      },
      auto(id) {
        const pair = Number(id.slice(4))
        return [0, 1].map(key => {
          const q = pads[pair * 2 + key]
          return balls.some(b => {
            const along = q.isRight ? q.x - b.x : b.x - q.x
            return along > length * 0.3 && along < length * 1.12 && b.y > q.y - 60 && b.y < q.y + 70 && b.vy > -60
          })
        })
      },
      hud: () => ({ left: LIMIT - io.T, text: `Звёзды: ${got} из ${goal}, запасных шариков: ${spare}`, stars: grade() }),
      update(dt) {
        wait -= dt
        if (balls.length < Math.min(most, 1 + Math.floor(io.T / 12)) && spare > 0 && wait <= 0) {
          spare--
          wait = 1.2
          balls.push({ x: rnd(300, 1300), y: 150, vx: rnd(-120, 120), vy: 0 })
          snd(500, 0.2, 'triangle', 0.1, 800)
        }
        for (const q of bumps) q.hit -= dt
        const steps = 5
        const h = dt / steps
        for (let n = 0; n < steps; n++) {
          for (const q of pads) {
            const was = q.a
            q.a = near(q.a, io.held(`pair${q.pair}`, q.key) ? UP : REST, 15 * h)
            q.w = (q.a - was) / h
          }
          for (const b of balls) {
            b.vy += 640 * h
            const v = Math.hypot(b.vx, b.vy)
            if (v > 1150) {
              b.vx *= 1150 / v
              b.vy *= 1150 / v
            }
            b.x += b.vx * h
            b.y += b.vy * h
            if (b.x < 20 + BALL || b.x > 1580 - BALL) {
              b.x = clamp(b.x, 20 + BALL, 1580 - BALL)
              b.vx *= -0.85
            }
            if (b.y < TOP + BALL) {
              b.y = TOP + BALL
              b.vy = Math.abs(b.vy) * 0.7
            }
            for (const q of pads) {
              const tip = tipOf(q)
              const hit = hits(b, q.x, q.y, tip.x, tip.y, 14)
              if (!hit) continue
              const px = (tip.x - q.x) * hit.t
              const py = (tip.y - q.y) * hit.t
              const w = q.isRight ? -q.w : q.w
              if (bounce(b, hit, 0.35, -w * py, w * px) > 300) snd(260, 0.06, 'triangle', 0.08, 420)
            }
            for (const q of bumps) {
              const d = Math.hypot(b.x - q.x, b.y - q.y) || 0.01
              if (d > q.r + BALL) continue
              const hit = { nx: (b.x - q.x) / d, ny: (b.y - q.y) / d, gap: q.r + BALL - d }
              bounce(b, hit, 0.6)
              b.vx += hit.nx * 160
              b.vy += hit.ny * 160
              if (q.hit <= 0) snd(720, 0.06, 'square', 0.05)
              q.hit = 0.15
            }
            for (let k = 0; k < pads.length; k += 2) {
              const x = pads[k].x
              for (const [x1, x2] of [
                [20 + wide * (k / 2), x],
                [20 + wide * (k / 2 + 1), pads[k + 1].x],
              ]) {
                const hit = hits(b, x1, 700, x2, 762, 8)
                if (hit) bounce(b, hit, 0.3)
              }
            }
          }
        }
        for (const b of balls) {
          for (let k = stars.length - 1; k >= 0; k--) {
            const q = stars[k]
            if (Math.hypot(q.x - b.x, q.y - b.y) > 52) continue
            stars.splice(k, 1)
            got++
            io.fx.burst(q.x, q.y, '#ffd21f', 9)
            snd(700 + got * 14, 0.12, 'triangle', 0.1)
            plant()
          }
          if (b.y > 930) {
            b.isGone = true
            io.fx.pop(clamp(b.x, 120, 1480), 800, 'Упустили!', RED, 46)
            snd(200, 0.35, 'sawtooth', 0.1, 60)
            wait = Math.max(wait, 0.6)
          }
        }
        balls = balls.filter(b => !b.isGone)
        if (got >= goal) io.win(3, `Все звёзды собраны за ${Math.round(io.T)} с`)
        else if (io.T >= LIMIT || (spare <= 0 && !balls.length)) io.win(grade(), `Собрали ${got} из ${goal}`)
      },
      draw(c) {
        field(c, '#4b3f8f', () => {
          c.fillStyle = '#574a9f'
          for (let k = 0; k < count; k += 2) c.fillRect(20 + wide * k, 100, wide, 800)
          box(c, 12, TOP - 10, 1576, 900, 20, '#0000', 10)
          for (const q of stars) star(c, q.x, q.y + Math.sin(io.T * 3 + q.x) * 3, 26)
          for (const q of bumps) {
            disc(c, q.x, q.y, q.r + (q.hit > 0 ? 8 : 0), q.hit > 0 ? '#fff' : q.col, 7)
            ring(c, q.x, q.y, q.r * 0.55, 1, '#fff9')
          }
          for (let k = 0; k < pads.length; k += 2) {
            const left = 20 + wide * (k / 2)
            line(c, left, 700, pads[k].x, 762, 16, INK)
            line(c, left + wide, 700, pads[k + 1].x, 762, 16, INK)
          }
          pads.forEach(q => {
            const tip = tipOf(q)
            c.lineCap = 'round'
            line(c, q.x, q.y, tip.x, tip.y, 34, INK)
            line(c, q.x, q.y, tip.x, tip.y, 22, PADS[q.pair])
            c.lineCap = 'butt'
            disc(c, q.x, q.y, 9, INK)
          })
          for (let k = 0; k < count; k++) io.seat(c, `pair${k}`, 20 + wide * (k + 0.5), 850, 28)
          for (const b of balls) {
            disc(c, b.x, b.y, BALL, '#fff', 6)
            disc(c, b.x - 5, b.y - 6, 5, '#d9d5e4')
          }
          if (!balls.length) txt(c, 'Новый шарик!', 800, 620, 50, { col: GRN, st: '#fff' })
        })
      },
    }
  },
})
