import { face } from '../core/draw'
import { tap } from '../core/input'
import { num, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { COL, INK, PAPER, RED, TAU } from '../core/theme'

export const sumoGame = {
  id: 'sumo',
  cat: 'war',
  name: 'Сумо',
  key: 'Нажми: рывок туда, куда смотрит стрелка',
  rule: 'Стрелка крутится сама. Вытолкни всех с площадки. Она уменьшается, так что в углу не отсидеться.',
  bg: '#5cc8ff',
  pic(c) {
    c.fillStyle = '#b98a4a'
    c.beginPath()
    c.ellipse(160, 118, 140, 54, 0, 0, TAU)
    c.fill()
    c.fillStyle = PAPER
    c.beginPath()
    c.ellipse(160, 106, 140, 54, 0, 0, TAU)
    c.fill()
    face(c, 120, 86, 30, P[0], { lx: 1 })
    face(c, 182, 92, 30, P[7], { dead: 1, rot: 0.3 })
    c.fillStyle = INK
    c.beginPath()
    c.moveTo(62, 86)
    c.lineTo(82, 74)
    c.lineTo(82, 98)
    c.fill()
  },
  make(ps) {
    const cx = 800,
      cy = 440,
      r = 46,
      out = [],
      n = ps.length,
      off = rnd(0, TAU)
    let T = 0,
      over = null,
      R = 405
    const B = ps.map((p, k) => {
        const a = off + (k / n) * TAU
        return {
          p,
          x: cx + Math.cos(a) * 280,
          y: cy + Math.sin(a) * 280,
          vx: 0,
          vy: 0,
          a: rnd(0, TAU),
          w: k % 2 ? 2.5 : -2.5,
          cd: 0,
          out: 0,
        }
      }),
      S = new Map(B.map(b => [b.p, b])),
      live = () => B.filter(b => !b.out)
    return {
      get over() {
        return over
      },
      dead: p => !!S.get(p).out,
      note: p => (S.get(p).out ? 'продержался ' + num(S.get(p).out, 1) + ' с' : 'остался на площадке'),
      press(p) {
        const b = S.get(p)
        if (over || b.out || b.cd > 0) return
        b.vx += Math.cos(b.a) * 620
        b.vy += Math.sin(b.a) * 620
        b.cd = 0.45
        b.w = -b.w
        snd(240, 0.14, 'triangle', 0.1, 520)
      },
      ai(p) {
        const b = S.get(p)
        if (b.out || b.cd > 0) return
        const d = Math.hypot(b.x - cx, b.y - cy),
          to = (x, y) =>
            Math.abs(
              Math.atan2(Math.sin(Math.atan2(y - b.y, x - b.x) - b.a), Math.cos(Math.atan2(y - b.y, x - b.x) - b.a)),
            )
        if (d > R * 0.62) {
          if (to(cx, cy) < 0.45) tap(p)
          return
        }
        const e = live()
          .filter(q => q != b)
          .sort((q, w) => Math.hypot(q.x - b.x, q.y - b.y) - Math.hypot(w.x - b.x, w.y - b.y))[0]
        if (e && Math.hypot(e.x - b.x, e.y - b.y) < 230 && to(e.x, e.y) < 0.16 && Math.random() < 0.3) tap(p)
      },
      update(dt) {
        T += dt
        for (const b of B) if (b.out) b.f = (b.f || 0) + dt
        if (over) return
        R = T < 7 ? 405 : Math.max(0, 405 - (T - 7) * 6.2 - Math.max(0, T - 52) * 14)
        for (let q = 0; q < 2; q++) {
          const h = dt / 2,
            l = live()
          for (const b of l) {
            const k = Math.exp(-3 * h)
            b.vx *= k
            b.vy *= k
            b.x += b.vx * h
            b.y += b.vy * h
            b.a += b.w * h
            b.cd -= h
          }
          for (let i = 0; i < l.length; i++)
            for (let j = i + 1; j < l.length; j++) {
              const a = l[i],
                b = l[j],
                dx = b.x - a.x,
                dy = b.y - a.y,
                d = Math.hypot(dx, dy) || 1
              if (d < r * 2) {
                const nx = dx / d,
                  ny = dy / d,
                  p = (r * 2 - d) / 2
                a.x -= nx * p
                a.y -= ny * p
                b.x += nx * p
                b.y += ny * p
                const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
                if (v > 0) {
                  const f = v * 1.05
                  a.vx -= nx * f
                  a.vy -= ny * f
                  b.vx += nx * f
                  b.vy += ny * f
                  if (v > 90) snd(150 + v * 0.3, 0.07, 'square', 0.07)
                }
              }
            }
        }
        const g = live().filter(b => Math.hypot(b.x - cx, b.y - cy) > R)
        if (g.length) {
          g.forEach(b => (b.out = T))
          out.push(g.map(b => b.p))
          boom()
        }
        const l = live()
        if (l.length <= (n > 1 ? 1 : 0)) over = [...(l.length ? [l.map(b => b.p)] : []), ...out.slice().reverse()]
      },
      draw(c) {
        const fall = B.filter(b => b.out && b.f < 0.9)
        for (const b of fall)
          if (b.y < cy)
            face(c, b.x + b.vx * b.f * 0.3, b.y + b.f * b.f * 500, r * (1 - b.f * 0.6), b.p, {
              dead: 1,
              rot: b.f * 5,
              a: 1 - b.f,
            })
        c.fillStyle = '#b98a4a'
        c.beginPath()
        c.arc(cx, cy + 34, R, 0, TAU)
        c.fill()
        c.fillStyle = PAPER
        c.beginPath()
        c.arc(cx, cy, R, 0, TAU)
        c.fill()
        c.lineWidth = 12
        c.strokeStyle = RED
        c.beginPath()
        c.arc(cx, cy, Math.max(0, R - 16), 0, TAU)
        c.stroke()
        for (const b of fall)
          if (b.y >= cy)
            face(c, b.x + b.vx * b.f * 0.3, b.y + b.f * b.f * 500, r * (1 - b.f * 0.6), b.p, {
              dead: 1,
              rot: b.f * 5,
              a: 1 - b.f,
            })
        for (const b of live().sort((a, b) => a.y - b.y)) {
          c.save()
          c.translate(b.x, b.y)
          c.rotate(b.a)
          c.globalAlpha = b.cd > 0 ? 0.3 : 1
          c.fillStyle = COL[b.p.i]
          c.strokeStyle = INK
          c.lineWidth = 5
          c.lineJoin = 'round'
          c.beginPath()
          c.moveTo(92, 0)
          c.lineTo(58, -22)
          c.lineTo(58, 22)
          c.closePath()
          c.fill()
          c.stroke()
          c.restore()
          face(c, b.x, b.y, r, b.p, { down: b.cd > 0.3, lx: Math.cos(b.a), ly: Math.sin(b.a) })
        }
      },
    }
  },
}
