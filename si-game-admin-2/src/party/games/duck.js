import { rr, size1, txt } from '../core/draw'
import { tap } from '../core/input'
import { rank, rnd } from '../core/math'
import { P } from '../core/players'
import { duck, gun } from '../core/props'
import { snd } from '../core/sound'
import { COL, INK, PAPER, RED, TAU, W } from '../core/theme'

export const duckGame = {
  id: 'duck',
  cat: 'aim',
  name: 'Тир',
  key: 'Нажми, чтобы выстрелить',
  rule: 'Пушки качаются и едут по кругу, поймай момент. Утка даёт очко, быстрая золотая даёт три. На всё 40 секунд.',
  bg: '#9be7c4',
  pic(c) {
    duck(c, 110, 50, 24, 1, '#fffdf5')
    duck(c, 226, 84, 18, -1, '#ffd21f')
    c.fillStyle = INK
    c.beginPath()
    c.arc(150, 92, 6, 0, TAU)
    c.fill()
    gun(c, 130, 150, 28, P[7], -1.25)
    gun(c, 250, 150, 28, P[1], -1.8)
  },
  make(ps) {
    const n = ps.length,
      L = 40,
      st = new Map(
        ps.map((p, k) => {
          return [p, { s: 0, x: 0, b: 0, o: k / n, ph: rnd(0, TAU), cd: 0 }]
        }),
      ),
      shots = [],
      ducks = [],
      pops = []
    let T = 0,
      sp = 0,
      over = null
    const ang = s => s.b + Math.sin(s.ph) * 0.62,
      ride = () => {
        for (const s of st.values()) {
          s.x = -60 + ((s.o + T / 20) % 1) * 1720
          s.b = Math.atan2(250 - 790, (800 - s.x) * 0.75)
        }
      }
    ride()
    return {
      get over() {
        return over
      },
      note: p => 'очков: ' + st.get(p).s,
      press(p) {
        const s = st.get(p)
        if (over || s.cd > 0 || s.x < 30 || s.x > 1570) return
        s.cd = 0.42
        const a = ang(s)
        shots.push({
          p,
          x: s.x + Math.cos(a) * 80,
          y: 760 + Math.sin(a) * 80,
          vx: Math.cos(a) * 1250,
          vy: Math.sin(a) * 1250,
        })
        snd(300, 0.09, 'square', 0.06, 90)
      },
      ai(p) {
        const s = st.get(p)
        if (s.cd > 0 || T < 0.3) return
        const a = ang(s)
        if (Math.random() < 0.004) return tap(p)
        for (const d of ducks) {
          const t = Math.hypot(d.x - s.x, d.y - 760) / 1250,
            e = Math.atan2(d.y - 760, d.x + d.v * t - s.x) - a
          if (Math.abs(e) < 0.03 && Math.random() < 0.22) return tap(p)
        }
      },
      update(dt) {
        T += dt
        if (!over) ride()
        for (const s of st.values()) {
          s.ph += dt * 1.75
          s.cd -= dt
        }
        for (const q of pops) q.t += dt
        while (pops[0]?.t > 1) pops.shift()
        for (const d of ducks) d.x += d.v * dt
        for (let k = ducks.length; k--;) if (Math.abs(ducks[k].x - 800) > 900) ducks.splice(k, 1)
        if (over) return
        if ((sp -= dt) < 0 && ducks.length < 6 + n * 0.6) {
          sp = rnd(0.2, 0.6) * (n > 6 ? 0.55 : 1)
          const g = Math.random() < 0.16,
            q = Math.random() < 0.5 ? 1 : -1
          ducks.push({
            x: 800 - q * 880,
            y: rnd(90, 520),
            v: q * (g ? rnd(340, 430) : rnd(130, 270)),
            g,
            r: g ? 30 : 44,
          })
        }
        for (let k = shots.length; k--;) {
          const b = shots[k]
          b.x += b.vx * dt
          b.y += b.vy * dt
          const j = ducks.findIndex(d => Math.hypot(d.x - b.x, d.y - b.y) < d.r + 14)
          if (j >= 0) {
            const d = ducks[j],
              v = d.g ? 3 : 1
            st.get(b.p).s += v
            pops.push({ x: d.x, y: d.y, t: 0, v, p: b.p })
            ducks.splice(j, 1)
            shots.splice(k, 1)
            snd(d.g ? 1200 : 820, 0.14, 'square', 0.08, 300)
          } else if (b.y < -30 || b.x < -30 || b.x > W + 30) shots.splice(k, 1)
        }
        if (T >= L) over = rank(ps, p => st.get(p).s)
      },
      draw(c) {
        rr(c, 20, 16, 1560, 700, 34)
        c.fillStyle = '#9be7c4'
        c.fill()
        c.fillStyle = '#5fbf8f'
        c.beginPath()
        c.moveTo(20, 716)
        c.lineTo(20, 640)
        c.quadraticCurveTo(400, 560, 800, 640)
        c.quadraticCurveTo(1200, 710, 1580, 610)
        c.lineTo(1580, 716)
        c.fill()
        txt(c, String(Math.max(0, Math.ceil(L - T))), 800, 66, 60, { col: L - T < 6 ? RED : INK })
        for (const d of ducks)
          if (d.x > 40 && d.x < 1560)
            duck(c, d.x, d.y + Math.sin(T * 5 + d.v) * 6, d.r, Math.sign(d.v), d.g ? '#ffd21f' : PAPER, T * 12)
        c.fillStyle = INK
        for (const b of shots) {
          c.fillStyle = COL[b.p.i]
          c.strokeStyle = INK
          c.lineWidth = 4
          c.beginPath()
          c.arc(b.x, b.y, 13, 0, TAU)
          c.fill()
          c.stroke()
        }
        for (const q of pops) txt(c, '+' + q.v, q.x, q.y - q.t * 70, 58, { col: COL[q.p.i], st: INK })
        c.fillStyle = '#4b465c'
        rr(c, -60, 800, 1720, 26, 12)
        c.fill()
        c.fillStyle = '#fff6'
        for (let k = 0; k < 22; k++) c.fillRect(-60 + ((k / 22 + T / 20) % 1) * 1720, 808, 34, 9)
        ps.forEach(p => {
          const s = st.get(p)
          gun(c, s.x, 770, size1(n, 54), p, ang(s), { down: p.down })
          txt(c, String(s.s), s.x, 862, 40)
        })
      },
    }
  },
}
