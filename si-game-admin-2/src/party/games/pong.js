import { box, disc, face, field, line, txt } from '../core/draw'
import { tap } from '../core/input'
import { game, teams, won } from '../core/kit'
import { clamp, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { COL, H, TC } from '../core/theme'

export const pongGame = {
  id: 'pong',
  cat: 'team',
  team: true,
  name: 'Пинг-понг',
  key: 'Нажми: ракетка поедет в другую сторону',
  rule: 'Две команды по жребию. Ракетки ездят сами, не пропусти мяч. Играем до пяти очков.',
  bg: '#1f6f8b',
  pic(c) {
    c.setLineDash([12, 10])
    line(c, 160, 0, 160, 180, 4, '#fff8')
    c.setLineDash([])
    box(c, 32, 34, 16, 86, 8, COL[0], 4)
    box(c, 272, 66, 16, 86, 8, COL[7], 4)
    face(c, 40, 76, 18, P[0])
    face(c, 280, 108, 18, P[7])
    disc(c, 196, 62, 12, '#fff', 4)
  },
  make: ps => {
    const tm = teams(ps),
      g = [0, 0],
      HH = [0, 100, 70, 54, 46, 41, 37]
    return game(
      ps,
      p => {
        const k = tm[0].includes(p) ? 0 : 1,
          l = tm[k],
          j = l.indexOf(p)
        return {
          p,
          k,
          x: 800 + (k ? 1 : -1) * (730 - j * 64),
          y: rnd(200, 700),
          v: Math.random() < 0.5 ? 1 : -1,
          h: HH[l.length],
          cd: 0,
          hits: 0,
          e: 0,
        }
      },
      (o, S, n) => {
        const serve = (b, d) =>
            Object.assign(b, { x: 800, y: rnd(250, 650), vx: d * 430, vy: rnd(-200, 200), wait: 0.9 }),
          B = Array.from({ length: n > 7 ? 2 : 1 }, (_, k) => serve({}, k ? -1 : 1))
        B.forEach((b, k) => (b.wait += k * 1.2))
        return {
          note: p => 'отбил: ' + S(p).hits,
          press(p) {
            const s = S(p)
            s.v = -s.v
            snd(s.v > 0 ? 300 : 380, 0.04, 'triangle', 0.04)
          },
          ai(p, dt) {
            const s = S(p)
            if ((s.cd -= dt) > 0) return
            s.cd = rnd(0.1, 0.24)
            if (Math.random() < 0.15) s.e = rnd(-1, 1) * s.h
            const d = s.k ? 1 : -1,
              b = B.filter(b => b.vx * d > 0 && (s.x - b.x) * d > 0).sort(
                (a, c) => Math.abs(a.x - s.x) - Math.abs(c.x - s.x),
              )[0]
            let y = 450
            if (b) {
              y = b.y + b.vy * Math.abs((s.x - b.x) / b.vx)
              y = y < 30 ? 60 - y : y > 870 ? 1740 - y : y
              y += s.e * 0.8
            }
            if (Math.abs(y - s.y) > s.h * 0.35 && (y - s.y) * s.v < 0) tap(p)
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            for (const p of ps) {
              const s = S(p)
              s.y += s.v * 440 * dt
              if (s.y < 20 + s.h || s.y > 880 - s.h) {
                s.v = s.y < 450 ? 1 : -1
                s.y = clamp(s.y, 20 + s.h, 880 - s.h)
              }
            }
            for (const b of B) {
              if (b.wait > 0) {
                b.wait -= dt
                continue
              }
              const x0 = b.x
              b.x += b.vx * dt
              b.y += b.vy * dt
              if (b.y < 34 || b.y > 866) {
                b.vy *= -1
                b.y = clamp(b.y, 34, 866)
                snd(260, 0.04, 'square', 0.03)
              }
              for (const p of ps) {
                const s = S(p),
                  d = s.k ? 1 : -1,
                  q = s.x - d * 22
                if (b.vx * d > 0 && (q - x0) * d >= 0 && (q - b.x) * d <= 0 && Math.abs(b.y - s.y) < s.h + 14) {
                  b.x = q
                  b.vx = -d * Math.min(1700, Math.abs(b.vx) * 1.08 + 16)
                  b.vy = clamp(b.vy * 0.6 + ((b.y - s.y) / s.h) * 330, -620, 620)
                  s.hits++
                  snd(520, 0.06, 'square', 0.06)
                  break
                }
              }
              if (b.x < 14 || b.x > 1586) {
                const k = b.x < 800 ? 1 : 0
                g[k]++
                boom()
                serve(b, k ? -1 : 1)
                if (g[k] >= 5) o.over = won(tm, ...g)
              }
            }
            if (!o.over && o.T > 60) o.over = won(tm, ...g)
          },
          draw(c) {
            field(c, '#1f6f8b', () => {
              c.setLineDash([30, 24])
              c.lineWidth = 8
              c.strokeStyle = '#ffffff55'
              c.beginPath()
              c.moveTo(800, 0)
              c.lineTo(800, H)
              c.stroke()
              c.setLineDash([])
              ;[0, 1].forEach(k => {
                c.fillStyle = TC[k]
                c.fillRect(k ? 1566 : 20, 0, 14, H)
                txt(c, String(g[k]), k ? 940 : 660, 110, 110, { col: '#fff' })
              })
              for (const p of ps) {
                const s = S(p)
                box(c, s.x - 15, s.y - s.h, 30, s.h * 2, 15, COL[p.i], 5)
                face(c, s.x, s.y, Math.min(29, s.h * 0.62), p, { lx: s.k ? -1 : 1, ly: s.v, down: p.down })
              }
              for (const b of B) {
                if (b.wait > 0 && Math.sin(o.T * 18) > 0) continue
                disc(c, b.x, b.y, 18, '#fff', 6)
              }
            })
          },
        }
      },
    )
  },
}
