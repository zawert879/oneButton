import { arrow, disc, face, field, ring, txt } from '../core/draw'
import { hold } from '../core/input'
import { clash, game } from '../core/kit'
import { bell, clamp, rank, rnd, saw } from '../core/math'
import { P } from '../core/players'
import { snd, tune } from '../core/sound'
import { GRN, INK, PI, TAU } from '../core/theme'

export const curlGame = {
  id: 'curl',
  cat: 'aim',
  name: 'Кёрлинг',
  key: 'Держи: копишь силу. Отпусти: поехал',
  rule: 'Остановись как можно ближе к центру и вытолкни оттуда чужих. Три раунда.',
  bg: '#cfe9ff',
  pic(c) {
    disc(c, 160, 90, 76, '#e8372f', 5)
    disc(c, 160, 90, 50, '#fff')
    disc(c, 160, 90, 24, '#2f62ff')
    face(c, 150, 84, 22, P[2])
    face(c, 250, 130, 22, P[4])
    ring(c, 250, 130, 32, 0.6)
  },
  make: ps =>
    game(
      ps,
      (p, k) => ({ k, r: 33, s: 0, d: 0 }),
      (o, S, n) => {
        const A = 250,
          off = rnd(0, TAU),
          RG = [
            [60, 5],
            [120, 3],
            [190, 2],
            [265, 1],
          ]
        let r = 0,
          ph,
          t
        const go = () => {
            r++
            ph = 'go'
            t = 0
            for (const p of ps) {
              const s = S(p),
                a = off + ((s.k + r / 3) / n) * TAU
              Object.assign(s, {
                a,
                x: 800 + Math.cos(a) * 385,
                y: 450 + Math.sin(a) * 385,
                vx: 0,
                vy: 0,
                ph: 'aim',
                w: 0,
                t: 0,
                add: null,
                at: rnd(0.2, 2.4),
                goal: 0.444 + bell(0.075),
              })
            }
          },
          shoot = s => {
            const v = 190 + s.w * 560
            s.vx = -Math.cos(s.a) * v
            s.vy = -Math.sin(s.a) * v
            s.ph = 'run'
            snd(260, 0.3, 'sine', 0.09, 120)
          }
        go()
        return {
          note: p => 'очков: ' + S(p).s,
          press(p) {
            const s = S(p)
            if (ph == 'go' && s.ph == 'aim') {
              s.ph = 'pow'
              s.t = 0
              s.w = 0
            }
          },
          release(p) {
            const s = S(p)
            if (s.ph == 'pow') shoot(s)
          },
          ai(p) {
            const s = S(p)
            if (ph != 'go') return hold(p, false)
            if (s.ph == 'aim' && t > s.at) hold(p, true)
            else if (s.ph == 'pow' && s.w >= s.goal) hold(p, false)
          },
          update(dt) {
            t += dt
            if (o.over) return
            if (ph == 'show') {
              if (t > 2.2) {
                if (r >= 3) o.over = rank(ps, p => S(p).s - S(p).d / 1e6)
                else go()
              }
              return
            }
            const l = ps.map(S)
            for (const s of l) {
              if (s.ph == 'pow') s.w = saw((s.t += dt) / 1.6)
              if (t > 6.5 && (s.ph == 'aim' || s.ph == 'pow')) shoot(s)
              if (s.ph != 'run') continue
              const v = Math.hypot(s.vx, s.vy),
                k = Math.max(0, v - A * dt) / (v || 1)
              s.vx *= k
              s.vy *= k
              s.x += s.vx * dt
              s.y += s.vy * dt
              if (s.x < 55 || s.x > 1545) {
                s.vx *= -0.5
                s.x = clamp(s.x, 55, 1545)
              }
              if (s.y < 50 || s.y > 850) {
                s.vy *= -0.5
                s.y = clamp(s.y, 50, 850)
              }
            }
            const run = l.filter(s => s.ph == 'run')
            clash(run, 0.85, (a, b, v) => v > 40 && snd(500, 0.07, 'square', 0.06, 200))
            if (run.length == n && run.every(s => Math.hypot(s.vx, s.vy) < 2)) {
              ph = 'show'
              t = 0
              for (const s of l) {
                const d = Math.hypot(s.x - 800, s.y - 450)
                s.add = RG.find(q => d < q[0])?.[1] || 0
                s.s += s.add
                s.d += d
              }
              tune()
            }
          },
          draw(c) {
            field(c, '#e4f3ff', () => {
              ;[
                [265, '#bcdcf5'],
                [190, '#e8372f'],
                [120, '#fff'],
                [60, '#2f62ff'],
              ].forEach(([q, k]) => disc(c, 800, 450, q, k, 5))
              txt(c, `Раунд ${r} из 3`, 60, 64, 40, { al: 'left' })
              for (const p of ps) {
                const s = S(p)
                if (s.ph == 'aim' || s.ph == 'pow') arrow(c, s.x, s.y, s.a + PI, '#fff', 46)
                disc(c, s.x, s.y + 6, 38, '#8d93a8', 5)
                face(c, s.x, s.y - 2, 31, p, { down: p.down })
                if (s.ph == 'pow') ring(c, s.x, s.y, 50, s.w)
                if (s.add != null) txt(c, '+' + s.add, s.x, s.y - 56, 38, { col: s.add ? GRN : INK, st: '#fff' })
              }
            })
          },
        }
      },
    ),
}
