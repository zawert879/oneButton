import { arrow, cap, disc, face, field, txt } from '../core/draw'
import { hold } from '../core/input'
import { clash, game } from '../core/kit'
import { clamp, num, rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { crown } from '../core/props'
import { tune } from '../core/sound'
import { PI, TAU } from '../core/theme'

export const crownGame = {
  id: 'crown',
  cat: 'war',
  name: 'Корона',
  key: 'Держи: поворот направо. Отпусти: бежишь прямо',
  rule: 'Дотронься до короля и забери корону, остальных отбросит. Побеждает тот, кто дольше всех её носил. Игра идёт 45 секунд.',
  bg: '#b06cff',
  pic(c) {
    face(c, 214, 100, 30, P[2], { lx: 1 })
    crown(c, 214, 48, 20)
    face(c, 110, 120, 26, P[4], { lx: 1 })
    face(c, 48, 70, 26, P[0], { lx: 1 })
  },
  make: ps => {
    const n = ps.length,
      off = rnd(0, TAU),
      END = 45
    let K = null,
      cx = 800,
      cy = 450,
      wv = null
    return game(
      ps,
      (p, k) => {
        const a = off + (k / n) * TAU
        return {
          p,
          x: 800 + Math.cos(a) * 600,
          y: 450 + Math.sin(a) * 330,
          a: a + PI / 2,
          s: 0,
          cd: 0,
          st: 0,
          safe: 0,
          r: 31,
          vx: 0,
          vy: 0,
        }
      },
      (o, S) => ({
        note: p => 'с короной ' + num(S(p).s, 1) + ' с',
        ai(p, dt) {
          const s = S(p)
          if ((s.cd -= dt) > 0) return
          s.cd = rnd(0.06, 0.17)
          if (K != p) {
            const x = K ? S(K).x : cx,
              y = K ? S(K).y : cy,
              d = turn(s.a, Math.atan2(y - s.y, x - s.x))
            return hold(p, d > 0.14 || d < -1.4)
          }
          const val = t => {
              let a = s.a,
                x = s.x,
                y = s.y,
                m = 1e9
              for (let k = 0; k < 8; k++) {
                if (t) a += 0.29
                x += Math.cos(a) * 27
                y += Math.sin(a) * 27
                for (const q of ps) if (q != p) m = Math.min(m, Math.hypot(S(q).x - x, S(q).y - y))
                m = Math.min(m, 60 + Math.min(x, 1600 - x, y, 900 - y) * 2)
              }
              return m
            },
            A = val(0),
            B = val(1)
          hold(p, A < 420 && B > A + 4)
        },
        update(dt) {
          o.T += dt
          if (o.over) return
          for (const p of ps) {
            const s = S(p)
            s.st -= dt
            {
              const k = Math.exp(-4 * dt)
              s.x = clamp(s.x + s.vx * dt, 60, 1540)
              s.y = clamp(s.y + s.vy * dt, 56, 844)
              s.vx *= k
              s.vy *= k
            }
            if (p.down) s.a += 3.2 * dt
            if (s.st > 0) continue
            const v = K == p ? 300 : 310
            s.x += Math.cos(s.a) * v * dt
            s.y += Math.sin(s.a) * v * dt
            if (s.x < 60 || s.x > 1540) {
              s.a = PI - s.a
              s.x = clamp(s.x, 60, 1540)
            }
            if (s.y < 56 || s.y > 844) {
              s.a = -s.a
              s.y = clamp(s.y, 56, 844)
            }
          }
          clash(ps.filter(p => p != K).map(S))
          if (K) S(K).s += dt
          const k = K && S(K),
            x = k ? k.x : cx,
            y = k ? k.y : cy
          if (!k || o.T > k.safe) {
            const q = ps
              .filter(p => p != K && S(p).st <= 0 && Math.hypot(S(p).x - x, S(p).y - y) < 60)
              .sort((a, b) => Math.hypot(S(a).x - x, S(a).y - y) - Math.hypot(S(b).x - x, S(b).y - y))[0]
            if (q) {
              if (k) k.st = 0.6
              K = q
              S(q).safe = o.T + 1
              tune()
              for (const p of ps) {
                const s = S(p),
                  dx = s.x - S(q).x,
                  dy = s.y - S(q).y,
                  d = Math.hypot(dx, dy) || 1
                if (p != q && d < 330) {
                  s.vx = (dx / d) * 1000
                  s.vy = (dy / d) * 1000
                }
              }
              wv = { x: S(q).x, y: S(q).y, t: 0 }
            }
          }
          if (o.T >= END) o.over = rank(ps, p => Math.round(S(p).s * 10))
        },
        draw(c) {
          field(c, '#c79bff', () => {
            c.fillStyle = '#b985f7'
            for (let y = 0; y < 9; y++)
              for (let x = 0; x < 16; x++) if ((x + y) % 2) c.fillRect(x * 100, y * 100, 100, 100)
            if (!K) crown(c, cx, cy + Math.sin(o.T * 5) * 8, 40)
            if (wv && (wv.t += 1 / 60) < 0.35) {
              c.lineWidth = 16 * (1 - wv.t / 0.35)
              c.strokeStyle = '#fff'
              c.beginPath()
              c.arc(wv.x, wv.y, 60 + wv.t * 900, 0, TAU)
              c.stroke()
            }
            for (const p of [...ps].sort((a, b) => S(a).y - S(b).y)) {
              const s = S(p),
                k = K == p
              if (k) disc(c, s.x, s.y + 6, 54, o.T < s.safe ? '#fff' : '#ffe23d', 5)
              arrow(c, s.x, s.y, s.a, k ? '#ffd21f' : '#fff', 42, 0.9)
              face(c, s.x, s.y, 34, p, { down: p.down, dead: s.st > 0 })
              if (k) crown(c, s.x, s.y - 54, 26)
              if (s.s > 0) txt(c, num(s.s, 1), s.x, s.y + 54, 26, { st: '#fff' })
            }
            cap(c, String(Math.max(0, Math.ceil(END - o.T))))
          })
        },
      }),
    )
  },
}
