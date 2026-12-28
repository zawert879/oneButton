import { arrow, box, face, field, txt } from '../core/draw'
import { tap } from '../core/input'
import { Elim, game } from '../core/kit'
import { mixed, num, rnd } from '../core/math'
import { P } from '../core/players'
import { snd } from '../core/sound'
import { COL, PI } from '../core/theme'

export const iceGame = {
  id: 'ice',
  cat: 'live',
  name: 'Тающий лёд',
  key: 'Нажми: поворот направо',
  rule: 'Льдина тает у тебя за спиной и замерзает всё медленнее. Не шагни в воду и за край.',
  bg: '#2f7fe0',
  pic(c) {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 7; x++)
        if ((x * 3 + y * 5) % 7 && (x + y) % 6) box(c, 10 + x * 43, 6 + y * 43, 39, 39, 7, '#dff4ff')
    face(c, 72, 66, 20, P[4])
    arrow(c, 72, 66, 0, COL[4], 24)
    face(c, 202, 110, 20, P[9])
  },
  make: ps => {
    const C = 20,
      Rw = 10,
      Z = 76,
      ox = 40,
      oy = 78,
      n = ps.length,
      E = Elim(ps),
      mel = new Float32Array(C * Rw)
    let f = 0,
      tau = 0.36,
      step = 0
    const has = (x, y) => x >= 0 && y >= 0 && x < C && y < Rw && mel[y * C + x] <= 0,
      DX = [1, 0, -1, 0],
      DY = [0, 1, 0, -1],
      col = Math.ceil(Math.sqrt(n * 2)),
      spot = mixed([...Array(col * Math.ceil(n / col)).keys()])
    return game(
      ps,
      (p, k) => {
        const q = spot[k],
          x = Math.floor((((q % col) + 0.5) * C) / col),
          y = Math.floor(((Math.floor(q / col) + 0.5) * Rw) / Math.ceil(n / col))
        return { x, y, px: x, py: y, d: Math.floor(rnd(0, 4)), live: true, cd: 0 }
      },
      (o, S) => {
        const run = (s, d) => {
          let k = 0,
            x = s.x,
            y = s.y
          while (k < 6) {
            x += DX[d]
            y += DY[d]
            if (!has(x, y)) break
            k++
          }
          return k
        }
        return {
          dead: p => !S(p).live,
          note: p => (S(p).t ? 'продержался ' + num(S(p).t, 1) + ' с' : 'остался на льду'),
          press(p) {
            const s = S(p)
            if (s.live) {
              s.d = (s.d + 1) % 4
              snd(500, 0.05, 'triangle', 0.05)
            }
          },
          ai(p, dt) {
            const s = S(p)
            s.cd -= dt
            if (!s.live || s.cd > 0 || p.down) return
            s.cd = 0.075
            const a = [0, 1, 2, 3].map(k => run(s, (s.d + k) % 4) - (k == 2 ? 2 : 0))
            if (a[0] < 1 || (a[0] < 2 && Math.max(a[1], a[3]) > 2)) {
              if (Math.random() < 0.93) tap(p)
            } else if (f < 0.2 && Math.random() < 0.02 && a[1] > 3) tap(p)
          },
          update(dt) {
            o.T += dt
            for (let k = 0; k < mel.length; k++) if (mel[k] > 0) mel[k] -= dt
            if (o.over) return
            f += dt / tau
            if (f < 1) return
            f = 0
            step++
            tau = Math.max(0.19, 0.36 - step * 0.002)
            const g = []
            for (const p of ps) {
              const s = S(p)
              if (!s.live) continue
              s.px = s.x
              s.py = s.y
              s.x += DX[s.d]
              s.y += DY[s.d]
            }
            for (const p of ps) {
              const s = S(p)
              if (s.live && !has(s.x, s.y)) {
                s.live = false
                s.t = o.T
                g.push(p)
                snd(300, 0.4, 'sine', 0.15, 60)
              }
            }
            for (const p of ps) {
              const s = S(p)
              if ((s.live || g.includes(p)) && s.px >= 0) mel[s.py * C + s.px] = 3 + step * 0.22
            }
            if (g.length)
              o.over = E(
                ps.filter(p => S(p).live),
                g,
              )
          },
          draw(c) {
            field(c, '#2f7fe0', () => {
              for (let y = 0; y < Rw; y++)
                for (let x = 0; x < C; x++) {
                  const m = mel[y * C + x]
                  if (m <= 0)
                    box(c, ox + x * Z + 3, oy + y * Z + 3, Z - 6, Z - 6, 12, (x + y) % 2 ? '#eaf8ff' : '#d3eefc')
                  else if (m < 1)
                    box(
                      c,
                      ox + x * Z + 3 + m * 30,
                      oy + y * Z + 3 + m * 30,
                      Z - 6 - m * 60,
                      Z - 6 - m * 60,
                      10,
                      '#a9d5f2',
                    )
                }
              for (const p of ps) {
                const s = S(p),
                  q = s.live ? Math.min(1, f * 1.6) : 1,
                  x = ox + (s.px + (s.x - s.px) * q + 0.5) * Z,
                  y = oy + (s.py + (s.y - s.py) * q + 0.5) * Z
                if (!s.live && o.T - s.t > 1.4) continue
                if (s.live) arrow(c, x, y, (s.d * PI) / 2, COL[p.i], 34)
                face(c, x, y, s.live ? 30 : 30 * (1 - (o.T - s.t) * 0.5), p, {
                  dead: !s.live,
                  a: s.live ? 1 : 0.6,
                  lx: DX[s.d],
                  ly: DY[s.d],
                })
              }
              txt(c, num(o.T, 1), 800, 46, 38, { col: '#fff' })
            })
          },
        }
      },
    )
  },
}
