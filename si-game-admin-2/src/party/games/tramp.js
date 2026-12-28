import { face, field, line, size1, spread, star, txt } from '../core/draw'
import { tap } from '../core/input'
import { game } from '../core/kit'
import { bell, clamp, num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { snd } from '../core/sound'
import { INK } from '../core/theme'

export const trampGame = {
  id: 'tramp',
  cat: 'aim',
  name: 'Батут',
  key: 'Нажми точно в момент приземления',
  rule: 'Попал в момент: взлетишь выше. Промазал или забыл: ниже. Побеждает тот, кто первым достанет звезду.',
  bg: '#5cc8ff',
  pic(c) {
    ;[
      [60, 86, 3],
      [160, 44, 8],
      [260, 104, 0],
    ].forEach(([x, y, i]) => {
      line(c, x - 34, 150, x + 34, 150, 8, INK)
      line(c, x - 28, 150, x - 34, 172, 6, INK)
      line(c, x + 28, 150, x + 34, 172, 6, INK)
      face(c, x, y, 24, P[i])
    })
    star(c, 160, -2 + 16, 14)
  },
  make: ps => {
    const MAX = 15,
      D = h => 0.56 * Math.sqrt(h),
      K = 42,
      END = 50
    return game(
      ps,
      () => ({ h: 2, t: rnd(0, 0.5), q: null, late: 0, best: 2, msg: '', mt: 0, e: 0.03 }),
      (o, S, n) => {
        const say = (s, m, col) => {
            s.msg = m
            s.mt = 0.6
            s.col = col
          },
          plan = s => {
            s.e = Math.random() < 0.08 ? rnd(0.18, 0.3) : Math.abs(bell(0.075))
          }
        ps.forEach(p => plan(S(p)))
        return {
          note: p => (S(p).best >= MAX ? 'достал звезду' : 'высота: ' + num(S(p).best, 1) + ' м'),
          press(p) {
            const s = S(p),
              l = D(s.h) - s.t
            if (s.q != null) return
            if (s.late > 0) {
              s.late = 0
              s.h += 1.4
              say(s, 'поздно', '#fff')
              return
            }
            if (l < 0.06) {
              s.q = 1.25
              say(s, 'супер!', '#ffe23d')
            } else if (l < 0.15) {
              s.q = 0.7
              say(s, 'хорошо', '#fff')
            } else {
              s.q = -1
              say(s, 'рано', '#ff9b94')
            }
          },
          ai(p) {
            const s = S(p)
            if (s.q == null && !s.late && D(s.h) - s.t < s.e) tap(p)
          },
          update(dt) {
            o.T += dt
            for (const p of ps) {
              const s = S(p)
              s.mt -= dt
              if (s.late > 0 && (s.late -= dt) <= 0) s.late = 0
              s.t += dt
              if (s.t < D(s.h)) continue
              s.t -= D(s.h)
              if (s.q == null) {
                s.late = 0.09
                s.h = Math.max(1.4, s.h - 1.2)
              } else s.h = clamp(s.h + s.q, 1.4, MAX)
              s.q = null
              s.best = Math.max(s.best, s.h)
              plan(s)
              snd(160 + s.h * 28, 0.12, 'sine', 0.05, 300 + s.h * 40)
            }
            if (!o.over) {
              const f = ps.filter(p => S(p).h >= MAX && S(p).t > D(MAX) * 0.45)
              if (f.length || o.T > END) o.over = rank(ps, p => (f.includes(p) ? 99 : Math.min(MAX - 0.01, S(p).best)))
            }
          },
          draw(c) {
            field(c, '#5cc8ff', () => {
              c.fillStyle = '#ffffff55'
              for (let m = 3; m < 15; m += 3) {
                c.fillStyle = '#ffffff66'
                c.fillRect(60, 800 - m * K - 30, 1480, 3)
                txt(c, m + ' м', 30, 800 - m * K - 28, 24, { al: 'left', thin: 1 })
              }
              ps.forEach((p, k) => {
                const s = S(p),
                  x = spread(n, k),
                  r = size1(n, 46),
                  u = s.t / D(s.h),
                  y = 800 - s.h * K * 4 * u * (1 - u),
                  b = Math.max(0, 1 - Math.min(u, 1 - u) * 14)
                star(c, x, 800 - MAX * K - 30, 20)
                line(c, x - r * 0.9, 846, x - r * 1.15, 880, 7, INK)
                line(c, x + r * 0.9, 846, x + r * 1.15, 880, 7, INK)
                c.lineWidth = 9
                c.strokeStyle = INK
                c.beginPath()
                c.moveTo(x - r * 1.2, 840)
                c.quadraticCurveTo(x, 840 + b * 34, x + r * 1.2, 840)
                c.stroke()
                face(c, x, y + b * 10, r, p, { down: p.down, ly: s.t > D(s.h) / 2 ? 1 : -1 })
                if (s.mt > 0)
                  txt(c, s.msg, x, Math.max(60, y - r * 1.5), Math.min(30, r * 0.85), { thin: 1, col: s.col, st: INK })
              })
            })
          },
        }
      },
    )
  },
}
