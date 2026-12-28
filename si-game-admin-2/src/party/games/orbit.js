import { disc, face, field, star, txt } from '../core/draw'
import { tap } from '../core/input'
import { game } from '../core/kit'
import { clamp, pm, rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { bomb } from '../core/props'
import { boom, snd } from '../core/sound'
import { INK, TAU } from '../core/theme'

export const orbitGame = {
  id: 'orbit',
  cat: 'aim',
  name: 'Орбита',
  key: 'Нажми, чтобы сменить орбиту',
  rule: 'Летишь по кругу и собираешь звёзды: белая 1 очко, золотая 3. Бомба отнимает 2. Игра идёт 40 секунд.',
  bg: '#2b2140',
  pic(c) {
    for (const r of [46, 78]) {
      c.lineWidth = 3
      c.strokeStyle = '#ffffff55'
      c.beginPath()
      c.arc(160, 90, r, 0, TAU)
      c.stroke()
    }
    disc(c, 160, 90, 20, '#9b5cff', 4)
    star(c, 218, 38, 16)
    star(c, 120, 68, 13, '#fff')
    bomb(c, 206, 102, 10, 0.4)
    face(c, 82, 82, 22, P[6])
  },
  make: ps =>
    game(
      ps,
      (p, k) => ({ b: 0, u: k % 2, side: k % 2, s: 0, pop: 0, add: 0, id: 0 }),
      (o, S, n) => {
        const R = [215, 365],
          off = rnd(0, TAU),
          END = 40,
          w = 0.95
        let I = [],
          a = 0
        ps.forEach((p, k) => (S(p).b = off + (k / n) * TAU))
        let id = 0
        const add = () => {
            const q = Math.random(),
              v = q < 0.26 ? -2 : q < 0.36 ? 3 : 1
            for (let k = 0; k < 20; k++) {
              const b = rnd(0, TAU),
                r = Math.random() < 0.5 ? 0 : 1
              if (I.every(i => Math.abs(turn(i.b, b)) > (i.r == r ? 0.2 : 0.07))) {
                I.push({ b, r, v, t: 0, L: rnd(5, 9), id: ++id })
                return
              }
            }
          },
          M = Math.min(20, 8 + n)
        return {
          note: p => 'очков: ' + pm(S(p).s),
          press(p) {
            const s = S(p)
            s.side = 1 - s.side
            snd(s.side ? 520 : 380, 0.07, 'triangle', 0.05, s.side ? 760 : 260)
          },
          ai(p) {
            const s = S(p),
              g = i => (((i.b - s.b - a) % TAU) + TAU) % TAU,
              l = I.filter(i => g(i) < 0.62 && g(i) > 0.1).sort((x, y) => g(x) - g(y))[0]
            if (!l || l.id == s.id) return
            s.id = l.id
            const good = l.v > 0,
              here = l.r == s.side
            if ((good != here && Math.random() < 0.86) || (good == here && Math.random() < 0.05)) tap(p)
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            a += w * dt * (1 + o.T / 80)
            for (const i of I) i.t += dt
            I = I.filter(i => i.t < i.L)
            while (I.length < M) {
              const c = I.length
              add()
              if (I.length == c) break
            }
            for (const p of ps) {
              const s = S(p)
              s.pop -= dt
              s.u = clamp(s.u + ((s.side ? 1 : -1) * dt) / 0.16, 0, 1)
              const q = I.find(i => i.t > 0.5 && Math.abs(turn(i.b, s.b + a)) < 0.075 && Math.abs(i.r - s.u) < 0.35)
              if (q) {
                I.splice(I.indexOf(q), 1)
                s.s += s.add = q.v
                s.pop = 0.7
                q.v > 0 ? snd(600 + q.v * 90, 0.08, 'triangle', 0.07, 900) : boom()
              }
            }
            if (o.T >= END) o.over = rank(ps, p => S(p).s)
          },
          draw(c) {
            field(c, '#2b2140', () => {
              c.fillStyle = '#ffffff55'
              for (let k = 0; k < 60; k++) c.fillRect(((k * 397) % 1560) + 20, ((k * 233) % 860) + 20, 4, 4)
              for (const r of R) {
                c.lineWidth = 4
                c.strokeStyle = '#ffffff33'
                c.beginPath()
                c.arc(800, 450, r, 0, TAU)
                c.stroke()
              }
              disc(c, 800, 450, 96, '#9b5cff', 8)
              txt(c, String(Math.max(0, Math.ceil(END - o.T))), 800, 456, 70, { col: '#fff' })
              for (const i of I) {
                const x = 800 + Math.cos(i.b) * R[i.r],
                  y = 450 + Math.sin(i.b) * R[i.r],
                  q = clamp(Math.min(i.t / 0.5, (i.L - i.t) / 0.4), 0, 1)
                i.v < 0
                  ? bomb(c, x, y, 17 * q, 0.5 + 0.5 * Math.sin(o.T * 8))
                  : star(c, x, y, (i.v > 1 ? 30 : 22) * q, i.v > 1 ? '#ffd21f' : '#fff')
              }
              for (const p of ps) {
                const s = S(p),
                  r = R[0] + (R[1] - R[0]) * s.u,
                  b = s.b + a,
                  x = 800 + Math.cos(b) * r,
                  y = 450 + Math.sin(b) * r
                face(c, x, y, 33, p, { down: p.down, lx: -Math.sin(b), ly: Math.cos(b), dead: s.pop > 0 && s.add < 0 })
                if (s.pop > 0) txt(c, pm(s.add), x, y - 52, 38, { col: s.add > 0 ? '#7dffa5' : '#ff9b94', st: INK })
              }
              ps.forEach((p, k) => {
                const L = k < 6,
                  x = L ? 70 : 1530,
                  y = 130 + (k % 6) * 122
                face(c, x, y, 30, p)
                txt(c, pm(S(p).s), L ? x + 44 : x - 44, y, 40, { col: '#fff', al: L ? 'left' : 'right' })
              })
            })
          },
        }
      },
    ),
}
