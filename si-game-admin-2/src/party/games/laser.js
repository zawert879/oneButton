import { arrow, disc, face, field, line } from '../core/draw'
import { tap } from '../core/input'
import { Elim, game } from '../core/kit'
import { num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { PI, RED, TAU } from '../core/theme'

export const laserGame = {
  id: 'laser',
  cat: 'live',
  name: 'Лазер',
  key: 'Нажми, чтобы подпрыгнуть',
  rule: 'Луч бежит по кругу, иногда разворачивается, а потом появляется второй. Подпрыгни, когда он под тобой. Три жизни.',
  bg: '#2b2140',
  pic(c) {
    c.strokeStyle = '#ff3b6b'
    c.lineWidth = 8
    c.beginPath()
    c.moveTo(160, 96)
    c.lineTo(286, 46)
    c.stroke()
    disc(c, 160, 96, 20, '#fff', 5)
    ;[
      [0, 50, 60],
      [6, 60, 140],
      [10, 170, 150],
    ].forEach(([i, x, y]) => face(c, x, y, 23, P[i]))
    face(c, 250, 34, 23, P[2], { ly: 1 })
  },
  make: ps => {
    const n = ps.length,
      D = 0.5,
      E = Elim(ps)
    let a = rnd(0, TAU),
      w = 1.15,
      dir = 1,
      rev = rnd(5, 8)
    return game(
      ps,
      (p, k) => ({ b: ((k + 0.5) / n) * TAU, j: -1, rest: 0, lives: 3, hurt: 0, e: 0 }),
      (o, S) => {
        const h = s => (s.j < 0 ? 0 : 560 * (s.j / D) * (1 - s.j / D)),
          beams = () => (o.T > 22 ? [a, a + PI] : [a]),
          gap = (s, b) => ((((s.b - b) * dir) % TAU) + TAU) % TAU
        return {
          dead: p => !S(p).lives,
          note: p => (S(p).lives ? 'жизней осталось: ' + S(p).lives : 'продержался ' + num(S(p).t, 1) + ' с'),
          press(p) {
            const s = S(p)
            if (s.lives && s.j < 0 && s.rest <= 0) {
              s.j = 0
              snd(330 + p.i * 20, 0.1, 'triangle', 0.05, 640)
            }
          },
          ai(p) {
            const s = S(p)
            if (
              s.lives &&
              s.j < 0 &&
              beams().some(b => {
                const t = gap(s, b) / w
                return t < 0.24 + s.e && t > 0.02
              })
            )
              tap(p)
          },
          update(dt) {
            o.T += dt
            for (const p of ps) {
              const s = S(p)
              s.hurt -= dt
              s.rest -= dt
              if (s.j >= 0 && (s.j += dt) > D) {
                s.j = -1
                s.rest = 0.1
              }
            }
            if (o.over) return
            w = Math.min(4.6, 1.15 + o.T * 0.075)
            if ((rev -= dt) < 0) {
              rev = rnd(3, 8)
              dir = -dir
              snd(900, 0.15, 'square', 0.05, 300)
            }
            const old = beams().map(b => ps.map(p => gap(S(p), b)))
            a += dir * w * dt
            const g = []
            beams().forEach((b, i) =>
              ps.forEach((p, k) => {
                const s = S(p)
                if (!old[i] || !s.lives || s.hurt > 0 || gap(s, b) < PI || old[i][k] > PI) return
                s.e = rnd(-0.1, 0.11) * (Math.random() < 0.12 ? 2.6 : 1)
                if (h(s) < 26) {
                  s.lives--
                  s.hurt = 0.7
                  boom()
                  if (!s.lives) {
                    s.t = o.T
                    g.push(p)
                  }
                }
              }),
            )
            if (g.length)
              o.over = E(
                ps.filter(p => S(p).lives),
                g,
              )
            if (!o.over && o.T > 75) o.over = rank(ps, p => (S(p).lives ? 1000 + S(p).lives : S(p).t))
          },
          draw(c) {
            field(c, '#2b2140', () => {
              c.strokeStyle = '#ffffff22'
              c.lineWidth = 70
              c.beginPath()
              c.ellipse(800, 470, 600, 300, 0, 0, TAU)
              c.stroke()
              for (const b of beams()) {
                const x = 800 + Math.cos(b) * 690,
                  y = 470 + Math.sin(b) * 350
                line(c, 800, 470, x, y, 26, '#ff3b6b55')
                line(c, 800, 470, x, y, 10, '#ff3b6b')
              }
              disc(c, 800, 470, 58, '#fff', 10)
              arrow(c, 800, 470, a + (dir * PI) / 2, RED, 2)
              for (const p of [...ps].sort((p, q) => Math.sin(S(p).b) - Math.sin(S(q).b))) {
                const s = S(p),
                  x = 800 + Math.cos(s.b) * 600,
                  y = 470 + Math.sin(s.b) * 300,
                  R = n > 8 ? 50 : 60
                c.fillStyle = '#0006'
                c.beginPath()
                c.ellipse(x, y + R * 0.8, R * 0.8, R * 0.22, 0, 0, TAU)
                c.fill()
                face(c, x, y - h(s), R, p, {
                  dead: !s.lives || s.hurt > 0,
                  a: s.lives ? 1 : 0.3,
                  down: s.j >= 0 && s.j < 0.07,
                })
                for (let k = 0; k < s.lives; k++) disc(c, x + (k - (s.lives - 1) / 2) * 22, y + R * 1.25, 8, '#ff3b6b')
              }
            })
          },
        }
      },
    )
  },
}
