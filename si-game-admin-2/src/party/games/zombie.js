import { arrow, cap, disc, face, field } from '../core/draw'
import { hold } from '../core/input'
import { Elim, game } from '../core/kit'
import { clamp, num, rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { zomb } from '../core/props'
import { boom } from '../core/sound'
import { PI, TAU } from '../core/theme'

export const zombieGame = {
  id: 'zombie',
  cat: 'war',
  name: 'Зомби',
  key: 'Держи: поворот направо. Отпусти: бежишь прямо',
  rule: 'Зелёный зомби кусает всех подряд. Укушенные тоже становятся зомби и ловят остальных. Кого укусят последним, тот победил.',
  bg: '#6b8f3a',
  pic(c) {
    zomb(c, 76, 96, 32, 0)
    face(c, 190, 70, 26, P[0], { lx: 1 })
    face(c, 262, 128, 26, P[6], { lx: 1 })
  },
  make: ps => {
    const n = ps.length,
      E = Elim(ps),
      off = rnd(0, TAU),
      Z = { x: 800, y: 450, a: rnd(0, TAU), z: true, npc: true }
    let v = 200
    return game(
      ps,
      (p, k) => {
        const a = off + (k / n) * TAU
        return { p, x: 800 + Math.cos(a) * 600, y: 450 + Math.sin(a) * 330, a: a + PI / 2, z: false, cd: 0 }
      },
      (o, S) => {
        const all = () => [Z, ...ps.map(S)],
          go = (s, dt, sp) => {
            s.x += Math.cos(s.a) * sp * dt
            s.y += Math.sin(s.a) * sp * dt
            if (s.x < 60 || s.x > 1540) {
              s.a = PI - s.a
              s.x = clamp(s.x, 60, 1540)
            }
            if (s.y < 56 || s.y > 844) {
              s.a = -s.a
              s.y = clamp(s.y, 56, 844)
            }
          },
          near = (s, f) =>
            all()
              .filter(q => q != s && f(q))
              .sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]
        return {
          dead: p => S(p).z,
          note: p => (S(p).t ? 'бегал ' + num(S(p).t, 1) + ' с' : 'не укушен'),
          ai(p, dt) {
            const s = S(p)
            if ((s.cd -= dt) > 0) return
            s.cd = rnd(0.06, 0.16)
            if (s.z) {
              const q = near(s, q => !q.z)
              if (q) {
                const d = turn(s.a, Math.atan2(q.y - s.y, q.x - s.x))
                hold(p, d > 0.12 || d < -1.4)
              }
              return
            }
            const zs = all().filter(q => q.z),
              val = t => {
                let a = s.a,
                  x = s.x,
                  y = s.y,
                  m = 1e9
                for (let k = 0; k < 8; k++) {
                  if (t) a += 3.1 * 0.09
                  x += Math.cos(a) * v * 0.09
                  y += Math.sin(a) * v * 0.09
                  for (const z of zs) m = Math.min(m, Math.hypot(z.x - x, z.y - y))
                  m = Math.min(m, 60 + Math.min(x, 1600 - x, y, 900 - y) * 2)
                }
                return m
              }
            const A = val(0),
              B = val(1)
            hold(p, (A < 420 && B > A + 4) || (A >= 420 && Math.random() < 0.2))
          },
          update(dt) {
            o.T += dt
            v = Math.min(330, 200 + o.T * 2.2)
            for (const p of ps) {
              const s = S(p)
              if (p.down) s.a += 3.1 * dt
              go(s, dt, s.z ? v * (1.05 + o.T * 0.003) : v)
            }
            const q = near(Z, q => !q.z)
            if (q)
              Z.a += clamp(
                turn(Z.a, Math.atan2(q.y - Z.y, q.x - Z.x)),
                -(1.9 + o.T * 0.03) * dt,
                (1.9 + o.T * 0.03) * dt,
              )
            go(Z, dt, v * (0.96 + o.T * 0.005))
            if (o.over || o.T < 1.5) return
            const g = []
            for (const p of ps) {
              const s = S(p)
              if (!s.z && all().some(q => q.z && !(q.fresh > o.T) && Math.hypot(q.x - s.x, q.y - s.y) < 52)) {
                g.push(p)
                s.t = o.T
                boom()
              }
            }
            for (const p of g) {
              S(p).z = true
              S(p).fresh = o.T + 1
            }
            if (g.length)
              o.over = E(
                ps.filter(p => !S(p).z),
                g,
              )
            if (!o.over && o.T > 60) o.over = rank(ps, p => (S(p).z ? S(p).t : 999))
          },
          draw(c) {
            field(c, '#8fb85a', () => {
              c.fillStyle = '#7da54a'
              for (let k = 0; k < 40; k++) c.fillRect(((k * 397) % 1560) + 20, ((k * 233) % 860) + 20, 26, 8)
              for (const s of all().sort((a, b) => a.y - b.y)) {
                arrow(c, s.x, s.y, s.a, s.z ? '#4fd12e' : '#fff', 36, 0.9)
                if (s.npc) zomb(c, s.x, s.y, 38, o.T)
                else {
                  if (s.z) disc(c, s.x, s.y + 4, 44, s.fresh > o.T ? '#fff' : '#4fd12e', 5)
                  face(c, s.x, s.y, 32, s.p, { dead: s.z, down: s.p.down })
                }
              }
              cap(c, 'Живых: ' + ps.filter(p => !S(p).z).length)
            })
          },
        }
      },
    )
  },
}
