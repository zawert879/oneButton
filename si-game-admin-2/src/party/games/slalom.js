import { face, field, line, txt } from '../core/draw'
import { tap } from '../core/input'
import { Elim, game, lineup, series } from '../core/kit'
import { clamp, num, rnd } from '../core/math'
import { P } from '../core/players'
import { tree } from '../core/props'
import { boom, snd } from '../core/sound'
import { COL, INK } from '../core/theme'

export const slalomGame = {
  id: 'slalom',
  cat: 'live',
  name: 'Слалом',
  key: 'Нажми, чтобы сменить направление',
  rule: 'Лыжник едет вниз наискосок. Объезжай ёлки, они всё чаще. Кто проехал дольше, тот и молодец. Три раунда.',
  bg: '#dff1ff',
  pic(c) {
    tree(c, 60, 70, 26)
    tree(c, 250, 110, 30)
    tree(c, 150, 150, 24)
    line(c, 110, 0, 170, 60, 5, '#9cc3e0')
    line(c, 170, 60, 140, 92, 5, '#9cc3e0')
    face(c, 138, 90, 24, P[0], { lx: -1, rot: 0.2 })
    face(c, 206, 46, 24, P[5], { lx: 1, rot: -0.2 })
  },
  make: series(ps => {
    const Y = 250,
      E = Elim(ps),
      X = lineup(ps.length, 800, 1200)
    let tr = [],
      v = 300,
      row = 0
    return game(
      ps,
      (p, k) => ({ x: X(k), d: Math.random() < 0.5 ? 1 : -1, live: true, cd: 0, way: [] }),
      (o, S) => {
        const risk = (s, d) => {
          let m = 9
          for (const q of tr) {
            const t = (q.y - Y) / v
            if (t < -0.06 || t > 0.8) continue
            let x = s.x + d * 430 * t
            x = x < 60 ? 120 - x : x > 1540 ? 3080 - x : x
            if (Math.abs(x - q.x) < q.r + 26) m = Math.min(m, Math.max(0, t))
          }
          return m
        }
        return {
          dead: p => !S(p).live,
          note: p => (S(p).t ? 'проехал ' + num(S(p).t, 1) + ' с' : 'доехал'),
          press(p) {
            const s = S(p)
            if (s.live) {
              s.d = -s.d
              snd(520, 0.05, 'triangle', 0.05, 380)
            }
          },
          ai(p, dt) {
            const s = S(p)
            s.cd -= dt
            if (!s.live || s.cd > 0) return
            s.cd = rnd(0.07, 0.2)
            const a = risk(s, s.d)
            if (a < 0.55 && risk(s, -s.d) > a + 0.05) tap(p)
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            v = Math.min(620, 270 + o.T * 9)
            for (const q of tr) q.y -= v * dt
            tr = tr.filter(q => q.y > -80)
            if ((row -= v * dt) < 0) {
              row = 145
              const xs = []
              for (let k = 0; k < Math.min(10, 1.8 + o.T * 0.2); k++) {
                const x = rnd(50, 1550)
                if (xs.every(q => Math.abs(q - x) > 105)) xs.push(x)
              }
              xs.forEach(x => tr.push({ x, y: 980 + rnd(-30, 30), r: rnd(24, 34) }))
            }
            const g = []
            for (const p of ps) {
              const s = S(p)
              if (!s.live) continue
              s.x += s.d * 430 * dt
              if (s.x < 60 || s.x > 1540) {
                s.d = s.x < 60 ? 1 : -1
                s.x = clamp(s.x, 60, 1540)
              }
              for (const w of s.way) w[1] -= v * dt
              s.way.push([s.x, Y])
              if (s.way.length > 34) s.way.shift()
              if (tr.some(q => Math.hypot(q.x - s.x, q.y - Y) < q.r * 0.8 + 20)) {
                s.live = false
                s.t = o.T
                g.push(p)
                boom()
              }
            }
            if (g.length)
              o.over = E(
                ps.filter(p => S(p).live),
                g,
              )
          },
          draw(c) {
            field(c, '#f4fbff', () => {
              for (const p of ps) {
                const s = S(p)
                if (!s.live) continue
                c.lineWidth = 9
                c.strokeStyle = COL[p.i] + '66'
                c.beginPath()
                s.way.forEach(w => c.lineTo(w[0], w[1]))
                c.stroke()
              }
              for (const p of ps) {
                const s = S(p)
                if (s.live) {
                  line(c, s.x - 26, Y + 30, s.x - 26 + s.d * 18, Y + 52, 7, INK)
                  line(c, s.x + 14, Y + 30, s.x + 14 + s.d * 18, Y + 52, 7, INK)
                  face(c, s.x, Y, 31, p, { lx: s.d, ly: 1, rot: -s.d * 0.16 })
                }
              }
              for (const q of tr) tree(c, q.x, q.y, q.r)
              txt(c, num(o.T, 1), 800, 70, 50, { st: '#fff' })
            })
          },
        }
      },
    )
  }, 3),
}
