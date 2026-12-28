import { disc, face, field, txt } from '../core/draw'
import { hold } from '../core/input'
import { far, game, lineup } from '../core/kit'
import { clamp, rnd } from '../core/math'
import { P } from '../core/players'
import { boom } from '../core/sound'
import { INK } from '../core/theme'

export const caveGame = {
  id: 'cave',
  cat: 'live',
  name: 'Пещера',
  key: 'Держи: летишь вверх. Отпусти: падаешь',
  rule: 'Не задень стены. Пещера сужается, полёт ускоряется. Побеждает тот, кто залетит глубже.',
  bg: '#7a5cff',
  pic(c) {
    c.fillStyle = '#2b2140'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(320, 0)
    c.lineTo(320, 40)
    c.quadraticCurveTo(230, 20, 160, 62)
    c.quadraticCurveTo(80, 96, 0, 40)
    c.fill()
    c.beginPath()
    c.moveTo(0, 180)
    c.lineTo(320, 180)
    c.lineTo(320, 120)
    c.quadraticCurveTo(230, 104, 160, 144)
    c.quadraticCurveTo(80, 170, 0, 130)
    c.fill()
    face(c, 74, 104, 23, P[1], { down: 1 })
    face(c, 236, 72, 23, P[6])
  },
  make: ps => {
    const a = rnd(0, 9),
      b = rnd(0, 9),
      X = lineup(ps.length, 440, 380)
    let D = 0,
      v = 330
    const mid = x => 450 + Math.min(1, x / 1500) * (150 * Math.sin(x * 0.0021 + a) + 85 * Math.sin(x * 0.0052 + b)),
      hf = x => Math.max(96, 300 - x * 0.0145)
    return game(
      ps,
      (p, k) => ({ x: X(k), y: 450, vy: 0, live: true, g: 0, e: 0, cd: 0 }),
      (o, S) => ({
        dead: p => !S(p).live,
        note: p => 'глубина ' + S(p).g * 20 + ' м',
        ai(p, dt) {
          const s = S(p)
          if (!s.live) return hold(p, false)
          if ((s.cd -= dt) < 0) {
            s.cd = 0.8
            s.e = (Math.random() < 0.08 ? rnd(-1.1, 1.1) : rnd(-0.35, 0.35)) * hf(D + s.x)
          }
          hold(p, s.y + s.vy * 0.13 > mid(D + s.x + v * 0.2) + s.e)
        },
        update(dt) {
          o.T += dt
          if (o.over) return
          v = Math.min(800, 330 + o.T * 10)
          D += v * dt
          for (const p of ps) {
            const s = S(p)
            if (!s.live) {
              s.vy += 1500 * dt
              s.y += s.vy * dt
              s.x -= v * dt
              continue
            }
            if (o.T > 0.8 || p.down) s.vy = clamp(s.vy + (p.down ? -1500 : 1350) * dt, -430, 430)
            s.y += s.vy * dt
            const x = D + s.x,
              m = mid(x),
              h = hf(x)
            s.g = Math.floor(x / 200)
            if (s.y - 22 < m - h || s.y + 22 > m + h) {
              s.live = false
              s.vy = -300
              boom()
            }
          }
          o.over = far(ps, S)
        },
        draw(c) {
          field(c, '#7a5cff', () => {
            for (const p of ps) {
              const s = S(p)
              if (s.live && p.down) disc(c, s.x - 36, s.y + 16, 11 + Math.sin(o.T * 50) * 4, '#ffd21f')
            }
            for (const p of ps) {
              const s = S(p)
              if (s.y < 1000)
                face(c, s.x, s.y, 28, p, {
                  down: p.down && s.live,
                  dead: !s.live,
                  lx: 1,
                  rot: clamp(s.vy / 1500, -0.3, 0.3),
                })
            }
            c.fillStyle = '#2b2140'
            c.strokeStyle = INK
            c.lineWidth = 8
            for (const k of [-1, 1]) {
              c.beginPath()
              c.moveTo(-20, k < 0 ? -20 : 920)
              for (let x = -20; x <= 1640; x += 30) c.lineTo(x, mid(D + x) + k * hf(D + x))
              c.lineTo(1640, k < 0 ? -20 : 920)
              c.closePath()
              c.fill()
              c.stroke()
            }
            txt(c, Math.floor((D + 440) / 200) * 20 + ' м', 800, 64, 44, { col: '#fff' })
          })
        },
      }),
    )
  },
}
