import { face, field, line, txt } from '../core/draw'
import { tapFor } from '../core/input'
import { game } from '../core/kit'
import { num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { snd } from '../core/sound'
import { INK, W } from '../core/theme'

export const sprintGame = {
  id: 'sprint',
  cat: 'race',
  name: 'Спринт',
  key: 'Жми как можно чаще',
  rule: 'Каждое нажатие даёт рывок. Держать бесполезно, только долбить. Один забег до финиша.',
  bg: '#e8622f',
  pic(c) {
    c.fillStyle = '#fff'
    for (let k = 0; k < 4; k++) c.fillRect(0, 20 + k * 46, 320, 3)
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 ? '#fff' : INK
        c.fillRect(276 + x * 12, 20 + y * 17, 12, 17)
      }
    ;[
      [90, 43, 1],
      [196, 89, 4],
      [140, 135, 10],
    ].forEach(([x, y, i]) => face(c, x, y, 20, P[i], { lx: 1, down: i == 4 }))
  },
  make: ps => {
    const n = ps.length,
      LEN = 4000
    let first = 0
    return game(
      ps,
      () => ({ x: 0, v: 0, k: 0, done: 0, rate: rnd(5.6, 7.6), nx: rnd(0, 0.15), hop: 0 }),
      (o, S) => ({
        note: p => (S(p).done ? num(S(p).done, 1) + ' с' : 'не добежал') + ', нажатий: ' + S(p).k,
        press(p) {
          const s = S(p)
          if (s.done) return
          s.k++
          s.v += 42
          s.hop = 0.12
          snd(200 + s.v * 0.6, 0.03, 'square', 0.025)
        },
        ai(p, dt) {
          const s = S(p)
          if (s.done || (s.nx -= dt) > 0 || p.down) return
          tapFor(p, 0.04)
          s.nx = (1 / s.rate) * rnd(0.75, 1.25)
          if (Math.random() < 0.03) s.rate = rnd(5.6, 7.6)
        },
        update(dt) {
          o.T += dt
          for (const p of ps) {
            const s = S(p)
            s.hop -= dt
            s.v *= Math.exp(-dt)
            s.x += s.v * dt
            if (!s.done && s.x >= LEN) {
              s.done = o.T - (s.x - LEN) / Math.max(1, s.v)
              first ||= o.T
              snd(700, 0.15, 'triangle', 0.08, 1000)
            }
          }
          if (!o.over && (ps.every(p => S(p).done) || (first && o.T > first + 6) || o.T > 60))
            o.over = rank(ps, p => (S(p).done ? -S(p).done : S(p).x - 1e6))
        },
        draw(c) {
          field(c, '#e8622f', () => {
            const h = Math.min(110, 840 / n),
              y0 = 450 - (h * n) / 2
            c.fillStyle = '#ffffff88'
            for (let k = 0; k <= n; k++) c.fillRect(0, y0 + k * h - 2, W, 4)
            const q = Math.round((h * n) / 16)
            for (let y = 0; y < 16; y++)
              for (let x = 0; x < 2; x++) {
                c.fillStyle = (x + y) % 2 ? '#fff' : INK
                c.fillRect(1450 + x * 20, y0 + (y * h * n) / 16, 20, (h * n) / 16 + 1)
              }
            ps.forEach((p, k) => {
              const s = S(p),
                r = h * 0.36,
                x = 90 + Math.min(1.06, s.x / LEN) * 1360,
                y = y0 + h * (k + 0.5)
              for (let j = 1; j < 4 && s.v > 150; j++)
                line(
                  c,
                  x - r - 12 - j * 10,
                  y - r * 0.5 + j * r * 0.3,
                  x - r - 20 - j * 10 - s.v * 0.08,
                  y - r * 0.5 + j * r * 0.3,
                  4,
                  '#ffffff88',
                )
              face(c, x, y - (s.hop > 0 ? s.hop * 60 : 0), r, p, { lx: 1, down: p.down })
              if (s.done) txt(c, num(s.done, 1), x - r - 14, y, h * 0.36, { al: 'right', col: '#fff' })
            })
          })
        },
      }),
    )
  },
}
