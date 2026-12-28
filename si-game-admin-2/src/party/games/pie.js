import { arrow, disc, face, field, line, txt } from '../core/draw'
import { tap } from '../core/input'
import { Elim, game } from '../core/kit'
import { rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { pie } from '../core/props'
import { boom, snd } from '../core/sound'
import { INK, PAPER, PI, RED, TAU } from '../core/theme'

export const pieGame = {
  id: 'pie',
  cat: 'sly',
  name: 'Торт',
  key: 'Нажми, и торт полетит в того, на кого смотрит стрелка',
  rule: 'Стрелка одна на всех, бросает самый быстрый. Смотрит на тебя? Не жми! После броска один раз пропускаешь.',
  bg: '#ff7ac2',
  pic(c) {
    ;[
      [0, 56, 60],
      [3, 56, 132],
      [7, 262, 132],
    ].forEach(([i, x, y]) => face(c, x, y, 25, P[i]))
    disc(c, 160, 96, 22, '#fff', 5)
    arrow(c, 160, 96, -0.5, RED, 30)
    face(c, 262, 46, 25, P[1], { dead: 1 })
    pie(c, 262, 32, 22)
  },
  make: ps => {
    const n = ps.length,
      E = Elim(ps),
      LV = n > 8 ? 2 : 3,
      off = rnd(0, TAU)
    let a = rnd(0, TAU),
      w = 2,
      ph = 'spin',
      t = 0,
      from = null,
      to = null,
      last = null
    return game(
      ps,
      (p, k) => ({ b: off + (k / n) * TAU, lives: LV, hurt: 0, w: rnd(0.8, 2.5), k: 0 }),
      (o, S) => {
        const live = () => ps.filter(p => S(p).lives),
          aim = () => live().sort((p, q) => Math.abs(turn(a, S(p).b)) - Math.abs(turn(a, S(q).b)))[0],
          X = s => 800 + Math.cos(s.b) * 590,
          Y = s => 450 + Math.sin(s.b) * 320
        return {
          dead: p => !S(p).lives,
          note: p => (S(p).lives ? 'уцелел' : 'выбыл') + ', бросков: ' + S(p).k,
          press(p) {
            const s = S(p)
            if (ph != 'spin' || t < 0.6 || p == last || !s.lives || o.over) return
            from = p
            to = aim()
            ph = 'fly'
            t = 0
            s.k++
            snd(300, 0.3, 'sine', 0.1, 900)
          },
          ai(p) {
            const s = S(p)
            if (ph != 'spin' || t < s.w || p == last || !s.lives) return
            const q = aim()
            if ((q != p && Math.random() < 0.02 + 0.05 * (S(q).k > 1)) || (q == p && Math.random() < 0.0015)) tap(p)
          },
          update(dt) {
            o.T += dt
            t += dt
            for (const p of ps) S(p).hurt -= dt
            if (o.over) return
            if (ph == 'spin') {
              a += w * dt
              if (t > 4) last = null
              if (o.T > 100) o.over = rank(ps, p => S(p).lives)
            } else if (t > 0.45) {
              const s = S(to)
              s.lives--
              s.hurt = 1
              boom()
              last = from
              ph = 'spin'
              t = 0
              w = rnd(1.7, 3.4) * (Math.random() < 0.5 ? 1 : -1)
              for (const p of ps) S(p).w = rnd(0.7, 2.4)
              if (!s.lives) o.over = E(live(), [to])
            }
          },
          draw(c) {
            field(c, '#ff9fd0', () => {
              c.lineWidth = 70
              c.strokeStyle = '#ffffff44'
              c.beginPath()
              c.ellipse(800, 450, 590, 320, 0, 0, TAU)
              c.stroke()
              const q = ph == 'spin' ? aim() : to,
                ok = ph == 'spin' && t > 0.6,
                g = Math.atan2(Math.sin(a) * 320, Math.cos(a) * 590)
              if (q) disc(c, X(S(q)), Y(S(q)) + 6, n > 8 ? 72 : 82, ok ? '#ffe23d' : '#fff', 6)
              line(c, 800, 450, 800 + Math.cos(g) * 170, 450 + Math.sin(g) * 170, 30, INK)
              line(c, 800, 450, 800 + Math.cos(g) * 170, 450 + Math.sin(g) * 170, 18, ok ? RED : '#fff')
              arrow(c, 800, 450, g, ok ? RED : '#fff', 178)
              disc(c, 800, 450, 56, PAPER, 7)
              pie(c, 800, 456, 32)
              for (const p of ps) {
                const s = S(p),
                  x = X(s),
                  y = Y(s),
                  r = n > 8 ? 50 : 58
                face(c, x, y, r, p, { dead: !s.lives || s.hurt > 0, a: s.lives ? 1 : 0.3, down: p.down })
                if (s.hurt > 0) pie(c, x, y - r * 0.35, r * 0.6, 0.2)
                for (let k = 0; k < s.lives; k++) disc(c, x + (k - (s.lives - 1) / 2) * 24, y + r * 1.2, 9, RED, 3)
                if (p == last && s.lives) txt(c, 'пропуск', x, y - r * 1.35, 26, { thin: 1, st: '#fff' })
              }
              if (ph == 'fly' && from) {
                const u = t / 0.45,
                  A = S(from),
                  B = S(to)
                if (from == to) pie(c, X(A), Y(A) - 60 - Math.sin(u * PI) * 150, 38, u * 6)
                else pie(c, X(A) + (X(B) - X(A)) * u, Y(A) + (Y(B) - Y(A)) * u - Math.sin(u * PI) * 130, 38, u * 6)
              }
            })
          },
        }
      },
    )
  },
}
