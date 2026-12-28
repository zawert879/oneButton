import { disc, field, txt } from '../core/draw'
import { tap } from '../core/input'
import { clash, game } from '../core/kit'
import { clamp, num, rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { tank } from '../core/props'
import { boom, snd } from '../core/sound'
import { COL, INK, PI, RED, TAU } from '../core/theme'

export const tanksGame = {
  id: 'tanks',
  cat: 'war',
  name: 'Танки',
  key: 'Нажми, чтобы выстрелить',
  rule: 'Башня крутится сама, а отдача толкает назад, только так и можно ездить. Три попадания, и ты выбыл.',
  bg: '#d9b36c',
  pic(c) {
    tank(c, 80, 110, 28, P[4], -0.35)
    tank(c, 250, 70, 28, P[0], 2.6)
    disc(c, 160, 84, 8, INK)
    disc(c, 186, 150, 18, '#8c7a5a', 5)
  },
  make: ps => {
    const n = ps.length,
      off = rnd(0, TAU),
      bul = [],
      pil = [
        [430, 280, 44],
        [1170, 620, 44],
        [430, 640, 44],
        [1170, 260, 44],
      ]
    return game(
      ps,
      (p, k) => {
        const a = off + (k / n) * TAU
        return {
          p,
          x: 800 + Math.cos(a) * 620,
          y: 450 + Math.sin(a) * 330,
          vx: 0,
          vy: 0,
          r: 36,
          a: a + PI,
          w: k % 2 ? 2.1 : -2.1,
          cd: rnd(0.3, 1),
          lives: 3,
          inv: 0,
          k: 0,
        }
      },
      (o, S) => {
        const live = () => ps.filter(p => S(p).lives)
        return {
          dead: p => !S(p).lives,
          note: p => (S(p).lives ? 'уцелел' : 'продержался ' + num(S(p).t, 1) + ' с') + ', попаданий: ' + S(p).k,
          press(p) {
            const s = S(p)
            if (!s.lives || s.cd > 0 || o.over) return
            s.cd = 0.55
            const x = Math.cos(s.a),
              y = Math.sin(s.a)
            bul.push({ p, x: s.x + x * 62, y: s.y + y * 62, vx: x * 760, vy: y * 760, t: 0 })
            s.vx -= x * 330
            s.vy -= y * 330
            s.w = -s.w
            snd(200, 0.16, 'square', 0.08, 60)
          },
          ai(p) {
            const s = S(p)
            if (!s.lives || s.cd > 0) return
            for (const q of live())
              if (q != p) {
                const e = S(q),
                  d = Math.hypot(e.x - s.x, e.y - s.y),
                  t = d / 760,
                  g = turn(s.a, Math.atan2(e.y + e.vy * t * 0.4 - s.y, e.x + e.vx * t * 0.4 - s.x))
                if (
                  (Math.abs(g) < 40 / d && Math.random() < 0.16) ||
                  (d > 420 && Math.abs(turn(g, PI)) < 0.25 && Math.random() < 0.02)
                )
                  return tap(p)
              }
          },
          update(dt) {
            o.T += dt
            const l = live().map(S)
            for (const s of l) {
              const k = Math.exp(-2.2 * dt)
              s.vx *= k
              s.vy *= k
              s.x += s.vx * dt
              s.y += s.vy * dt
              s.a += s.w * dt
              s.cd -= dt
              s.inv -= dt
              if (s.x < 66 || s.x > 1534) {
                s.vx *= -0.7
                s.x = clamp(s.x, 66, 1534)
              }
              if (s.y < 62 || s.y > 838) {
                s.vy *= -0.7
                s.y = clamp(s.y, 62, 838)
              }
              for (const [x, y, r] of pil) {
                const d = Math.hypot(s.x - x, s.y - y)
                if (d < r + 36) {
                  const a = (s.x - x) / d,
                    b = (s.y - y) / d,
                    v = s.vx * a + s.vy * b
                  s.x = x + a * (r + 36)
                  s.y = y + b * (r + 36)
                  if (v < 0) {
                    s.vx -= 1.6 * v * a
                    s.vy -= 1.6 * v * b
                  }
                }
              }
            }
            clash(l, 0.6)
            for (let k = bul.length; k--;) {
              const b = bul[k]
              b.x += b.vx * dt
              b.y += b.vy * dt
              let hit =
                b.x < 20 ||
                b.x > 1580 ||
                b.y < 16 ||
                b.y > 884 ||
                pil.some(([x, y, r]) => Math.hypot(b.x - x, b.y - y) < r + 8)
              for (const s of l)
                if (!hit && s.p != b.p && s.lives && Math.hypot(b.x - s.x, b.y - s.y) < 46) {
                  hit = true
                  if (s.inv <= 0 && !o.over) {
                    s.lives--
                    s.inv = 1.1
                    S(b.p).k++
                    s.vx += b.vx * 0.5
                    s.vy += b.vy * 0.5
                    boom()
                    if (!s.lives) s.t = o.T
                  }
                }
              if (hit) bul.splice(k, 1)
            }
            if (!o.over && (live().length <= (n > 1 ? 1 : 0) || o.T > 60))
              o.over = rank(ps, p => (S(p).lives ? 1000 + S(p).lives * 20 + S(p).k : S(p).t + S(p).k / 1000))
          },
          draw(c) {
            field(c, '#e3c483', () => {
              for (const [x, y, r] of pil) {
                disc(c, x, y + 8, r, '#7a684a')
                disc(c, x, y, r, '#a8936c', 7)
              }
              for (const b of bul) disc(c, b.x, b.y, 11, COL[b.p.i], 4)
              for (const p of ps) {
                const s = S(p)
                if (!s.lives) continue
                tank(c, s.x, s.y, 32, p, s.a, {
                  dead: s.inv > 0.7,
                  a: s.inv > 0 && Math.sin(o.T * 40) > 0 ? 0.45 : 1,
                  down: p.down,
                })
                for (let k = 0; k < s.lives; k++) disc(c, s.x + (k - (s.lives - 1) / 2) * 20, s.y + 44, 7, RED, 2)
              }
              if (o.T > 45) txt(c, String(Math.max(0, Math.ceil(60 - o.T))), 800, 62, 54, { col: RED, st: '#fff' })
            })
          },
        }
      },
    )
  },
}
