import { box, cap, face, rr, size1, spread, txt } from './draw'
import { tap } from './input'
import { mixed, mn, pm, rank, rnd } from './math'
import { snd } from './sound'
import { GRN, PAPER, RED } from './theme'

export const game = (ps, init, f) => {
  const st = new Map(ps.map((p, k) => [p, init(p, k)])),
    o = { over: null, T: 0, press() {}, ai() {} }
  return Object.assign(
    o,
    f(o, p => st.get(p), ps.length),
  )
}

export const lineup = (n, x, w) => {
  const o = mixed([...Array(n).keys()])
  return k => x + (n < 2 ? 0 : (o[k] / (n - 1) - 0.5) * w)
}

export const far = (ps, S) => {
  const l = ps.filter(p => S(p).live),
    b = Math.max(-1, ...ps.filter(p => !S(p).live).map(p => S(p).g))
  return !l.length || (ps.length > 1 && l.length == 1 && S(l[0]).g > b)
    ? rank(ps, p => S(p).g + (S(p).live ? 0.5 : 0))
    : null
}

export const Elim = ps => {
  const out = []
  return (live, gone) => {
    if (gone.length) out.push(gone)
    return live.length <= (ps.length > 1 ? 1 : 0) ? [...(live.length ? [live] : []), ...out.slice().reverse()] : null
  }
}

export const clash = (l, k = 0.9, f) => {
  for (let i = 0; i < l.length; i++)
    for (let j = i + 1; j < l.length; j++) {
      const a = l[i],
        b = l[j],
        R = a.r + b.r,
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy) || 1
      if (d < R) {
        const x = dx / d,
          y = dy / d,
          A = a.m || 1,
          B = b.m || 1,
          q = (R - d) / (A + B)
        a.x -= x * q * B
        a.y -= y * q * B
        b.x += x * q * A
        b.y += y * q * A
        const v = (a.vx - b.vx) * x + (a.vy - b.vy) * y
        if (v > 0) {
          const J = ((1 + k) * v) / (1 / A + 1 / B)
          a.vx -= (x * J) / A
          a.vy -= (y * J) / A
          b.vx += (x * J) / B
          b.vy += (y * J) / B
          f?.(a, b, v)
        }
      }
    }
}

export const teams = ps => {
  const m = mixed(ps),
    h = Math.ceil(m.length / 2)
  return [m.slice(0, h), m.slice(h)]
}

export const flash =
  ({ N = 16, dur = 1.3, gen, paint, own }) =>
  ps =>
    game(
      ps,
      () => ({ s: 0, add: null, r: 0, f: false }),
      (o, S, n) => {
        let i = 0,
          t = 0,
          on = false,
          cur = null,
          prev = null,
          ord = 0
        const len = () => dur * (1 - (0.4 * i) / N)
        return {
          note: p => 'очков: ' + mn(S(p).s),
          press(p) {
            const s = S(p)
            if (!on || s.add != null || o.over) return
            s.add = cur.ok ? [5, 4, 3, 2][ord++] || 1 : -2
            s.s += s.add
            cur.ok ? snd(620 + s.add * 70, 0.1, 'triangle', 0.08) : snd(140, 0.2, 'sawtooth', 0.07)
          },
          ai(p) {
            const s = S(p)
            if (on && s.add == null && t > s.r && (cur.ok || s.f)) tap(p)
          },
          update(dt) {
            t += dt
            if (o.over) return
            if (on && t > len()) {
              on = false
              t = 0
              i++
              prev = cur
            } else if (!on && t > 0.45) {
              if (i >= N) {
                o.over = rank(ps, p => S(p).s)
                return
              }
              cur = gen(prev, i)
              on = true
              t = 0
              ord = 0
              snd(cur.f || 440, 0.05, 'square', 0.03)
              for (const p of ps) {
                const s = S(p)
                s.add = null
                s.r = rnd(0.32, 0.68)
                s.f = Math.random() < 0.07
                if (Math.random() < 0.06) s.r = 9
              }
            }
          },
          draw(c) {
            cap(c, `${Math.min(N, i + 1)} из ${N}`)
            if (!own) {
              box(c, 440, 110, 720, 410, 60, PAPER, 12)
              if (on) paint(c, cur, t)
            }
            ps.forEach((p, k) => {
              const s = S(p),
                x = spread(n, k)
              if (own) own(c, x, on ? cur : null, Math.min(1, t * 7, (len() - t) * 7), s, n)
              face(c, x, own ? 730 : 680, size1(n, 66), p, { down: p.down, dead: s.add < 0 })
              if (s.add != null) txt(c, pm(s.add), x, own ? 630 : 585, 40, { col: s.add < 0 ? RED : GRN, st: '#fff' })
              txt(c, mn(s.s), x, own ? 835 : 785, 38)
            })
          },
        }
      },
    )

export const won = (tm, a, b) => (a == b ? [[...tm[0], ...tm[1]]] : a > b ? [tm[0], tm[1]] : [tm[1], tm[0]])

export const finish = (ps, S, fin, v) => [
  ...fin.map(p => [p]),
  ...rank(
    ps.filter(p => !S(p).done),
    v,
  ),
]

export const series = (mk, N) => ps => {
  const sc = new Map(ps.map(p => [p, 0]))
  let r = 1,
    g = mk(ps),
    t = 0,
    over = null
  return {
    get over() {
      return over
    },
    dead: p => g.dead(p),
    note: p => `${sc.get(p)} очк. за ${N} раунда`,
    press(p, a) {
      if (t >= 0 && !g.over) g.press(p, a)
    },
    release() {},
    ai(p, dt) {
      if (t >= 0 && !g.over) g.ai(p, dt)
    },
    update(dt) {
      if (over) return
      if (t < 0) {
        t = Math.min(0, t + dt)
        return
      }
      if (!g.over) {
        g.update(dt)
        if (!g.over) return
        let left = ps.length
        for (const q of g.over) {
          left -= q.length
          q.forEach(p => sc.set(p, sc.get(p) + left))
        }
        t = 0
      }
      t += dt
      if (t > 2.2) {
        if (r >= N) over = rank(ps, p => sc.get(p))
        else {
          r++
          g = mk(ps)
          t = -1.8
        }
      }
    },
    draw(c) {
      g.draw(c)
      const w = g.over?.[0]
      if (w || t < 0) {
        rr(c, 350, 375, 900, 130, 40)
        c.fillStyle = PAPER
        c.fill()
        txt(c, w ? `Раунд ${r}: ${w.map(p => p.name).join(', ')}` : `Раунд ${r} из ${N}`, 800, 442, 62, { max: 840 })
      }
    },
  }
}
