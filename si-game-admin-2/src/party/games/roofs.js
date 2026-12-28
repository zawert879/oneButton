import { box, disc, face, field } from '../core/draw'
import { tapFor } from '../core/input'
import { far, game, lineup } from '../core/kit'
import { clamp, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { W } from '../core/theme'

export const roofsGame = {
  id: 'roofs',
  cat: 'live',
  name: 'Крыши',
  key: 'Нажми, чтобы прыгнуть. Держи дольше: прыгнешь выше',
  rule: 'Беги по крышам и не свались. Скорость растёт, пропасти всё шире. Побеждает тот, кто пробежит дальше.',
  bg: '#ff9a6b',
  pic(c) {
    box(c, -10, 120, 130, 80, 4, '#4b465c', 5)
    box(c, 190, 100, 150, 90, 4, '#4b465c', 5)
    c.fillStyle = '#ffe23d'
    for (const [x, y] of [
      [20, 140],
      [60, 140],
      [220, 124],
      [262, 124],
    ])
      c.fillRect(x, y, 18, 18)
    face(c, 64, 98, 24, P[8], { lx: 1 })
    face(c, 154, 52, 24, P[2], { lx: 1, rot: -0.2 })
  },
  make: ps => {
    const X = lineup(ps.length, 400, 440),
      R = [{ a: -300, b: 1500, y: 640, id: 0 }]
    let v = 400
    const roof = s => R.find(r => s.x > r.a - 12 && s.x < r.b + 12)
    return game(
      ps,
      (p, k) => ({ x: X(k), y: 640, vy: 0, live: true, on: true, g: 0, e: 0.08 }),
      (o, S) => ({
        dead: p => !S(p).live,
        note: p => 'крыш: ' + S(p).g,
        press(p) {
          const s = S(p)
          if (s.live && s.on) {
            s.vy = -900
            s.on = false
            snd(340 + p.i * 20, 0.1, 'triangle', 0.06, 600)
          }
        },
        release(p) {
          const s = S(p)
          if (s.vy < -330) s.vy = -330
        },
        ai(p) {
          const s = S(p)
          if (!s.live || !s.on || p.down) return
          const r = R.find(r => r.id == s.g),
            q = R.find(r => r.id == s.g + 1)
          if (r && q && (r.b - s.x) / v < s.e) tapFor(p, (q.a - r.b) / v > 0.36 || q.y < r.y - 40 ? 0.4 : 0.12)
        },
        update(dt) {
          o.T += dt
          v = Math.min(960, 400 + o.T * 12)
          for (const r of R) {
            r.a -= v * dt
            r.b -= v * dt
          }
          if (R[0].b < -400) R.shift()
          while (R.at(-1).b < W + 500) {
            const l = R.at(-1),
              a = l.b + v * rnd(0.24, 0.32 + Math.min(0.2, o.T * 0.006))
            R.push({ a, b: a + v * rnd(0.85, 1.6), y: clamp(l.y + rnd(-85, 110), 470, 740), id: l.id + 1 })
          }
          for (const p of ps) {
            const s = S(p),
              y0 = s.y
            if (s.y > 1100) continue
            s.vy += 2400 * dt
            s.y += s.vy * dt
            if (!s.live) {
              s.x -= v * 0.5 * dt
              continue
            }
            const r = roof(s)
            if (r && s.vy >= 0 && s.y >= r.y && y0 <= r.y + 24) {
              s.y = r.y
              s.vy = 0
              s.on = true
              if (r.id != s.g) {
                s.g = r.id
                s.e = Math.random() < 0.05 ? -0.05 : rnd(0.02, 0.13)
              }
            } else {
              s.on = false
              if ((r && s.y > r.y + 24) || s.y > 930) {
                s.live = false
                s.vy = Math.min(s.vy, -200)
                boom()
              }
            }
          }
          o.over ??= far(ps, S)
        },
        draw(c) {
          field(c, '#ff9a6b', () => {
            disc(c, 1250, 240, 110, '#ffe08a')
            c.fillStyle = '#e87a58'
            for (let k = 0; k < 14; k++) {
              const x = ((((k * 150 - o.T * 70) % 2100) + 2100) % 2100) - 200
              c.fillRect(x, 430 + ((k * 67) % 150), 120, 600)
            }
            for (const r of R) {
              box(c, r.a, r.y, r.b - r.a, 500, 6, '#4b465c', 8)
              c.fillStyle = '#e8372f'
              c.fillRect(r.a - 8, r.y - 2, r.b - r.a + 16, 18)
              c.fillStyle = '#ffe23d99'
              for (let x = r.a + 36; x < r.b - 50; x += 90)
                for (let y = r.y + 50; y < 900; y += 80)
                  if ((Math.round((x - r.a) * 7 + y) + r.id) % 3) c.fillRect(x, y, 34, 40)
            }
            for (const p of ps) {
              const s = S(p)
              if (s.y < 1000)
                face(c, s.x, s.y - 30 + (s.on ? Math.abs(Math.sin(o.T * 14 + s.x)) * -7 : 0), 32, p, {
                  lx: 1,
                  dead: !s.live,
                  rot: s.live ? (s.on ? 0 : -0.15) : o.T * 8,
                  a: s.live ? 1 : 0.6,
                })
            }
          })
        },
      }),
    )
  },
}
