import { face, txt } from '../core/draw'
import { tap } from '../core/input'
import { num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd, tune } from '../core/sound'
import { COL, GRN, INK, RED, TAU } from '../core/theme'

export const towerGame = {
  id: 'tower',
  cat: 'aim',
  name: 'Башня',
  key: 'Нажми, чтобы сбросить блок',
  rule: 'Блок ездит туда-сюда. Всё, что свисает, отвалится, и башня станет тоньше. Собери 16 этажей или хотя бы выше всех.',
  bg: '#ffd9a0',
  pic(c) {
    ;[
      [3, 90, [0, 3, -4, 2]],
      [0, 230, [0, -5]],
    ].forEach(([i, x, b]) => {
      c.strokeStyle = INK
      c.lineWidth = 4
      c.fillStyle = COL[i]
      b.forEach((d, k) => {
        c.beginPath()
        c.rect(x - 34 + d, 112 - k * 22, 68 - k * 3, 22)
        c.fill()
        c.stroke()
      })
      face(c, x, 152, 24, P[i], { ly: -1 })
    })
    c.fillStyle = COL[0]
    c.strokeStyle = INK
    c.lineWidth = 4
    c.beginPath()
    c.rect(228, 44, 62, 22)
    c.fill()
    c.stroke()
  },
  make(ps) {
    const n = ps.length,
      cw = Math.min(170, 1540 / n),
      bh = 38,
      N = 16,
      st = new Map(
        ps.map((p, k) => [
          p,
          {
            cx: 800 + (k - (n - 1) / 2) * cw,
            b: [{ x: 0, w: cw * 0.52 }],
            t: rnd(0, TAU),
            cd: 0.4,
            e: rnd(0.02, 0.1),
            dead: false,
            fin: 0,
            cut: null,
          },
        ]),
      )
    let T = 0,
      over = null
    const lvl = s => s.b.length - 1,
      pos = s => Math.sin(s.t) * cw * 0.33
    return {
      get over() {
        return over
      },
      dead: p => st.get(p).dead,
      note: p => {
        const s = st.get(p)
        return s.fin ? 'достроил за ' + num(s.fin, 1) + ' с' : 'этажей: ' + lvl(s)
      },
      press(p) {
        const s = st.get(p)
        if (s.dead || s.fin || s.cd > 0 || over) return
        const a = s.b.at(-1),
          dx = pos(s) - a.x,
          w = a.w - Math.abs(dx)
        if (Math.abs(dx) < cw * 0.03) {
          s.b.push({ x: a.x, w: Math.min(cw * 0.52, a.w + cw * 0.03), ok: 1 })
          snd(700 + lvl(s) * 30, 0.16, 'triangle', 0.12, 1100)
        } else if (w < cw * 0.045) {
          s.dead = true
          s.cut = { x: a.x + dx, w: a.w, l: lvl(s) + 1, t: 0 }
          boom()
        } else {
          s.b.push({ x: a.x + dx / 2, w })
          s.cut = { x: a.x + dx / 2 + (Math.sign(dx) * a.w) / 2, w: Math.abs(dx), l: lvl(s), t: 0 }
          snd(260 + lvl(s) * 22, 0.08, 'square', 0.06)
        }
        s.cd = 0.2
        s.e = rnd(0.012, 0.1)
        if (lvl(s) >= N) {
          s.fin = T
          tune()
        }
      },
      ai(p) {
        const s = st.get(p)
        if (!s.dead && !s.fin && s.cd <= 0 && Math.abs(pos(s) - s.b.at(-1).x) < cw * s.e && Math.random() < 0.5) tap(p)
      },
      update(dt) {
        T += dt
        for (const s of st.values()) {
          s.t += dt * (2.5 + lvl(s) * 0.13)
          s.cd -= dt
          if (s.cut) s.cut.t += dt
        }
        if (!over && (T > 45 || ps.every(p => st.get(p).dead || st.get(p).fin)))
          over = rank(ps, p => {
            const s = st.get(p)
            return lvl(s) + (s.fin ? 0.9 - s.fin / 100 : s.b.at(-1).w / 1000)
          })
      },
      draw(c) {
        const y0 = 768,
          Y = l => y0 - l * bh
        c.fillStyle = '#1d1a2622'
        c.fillRect(30, Y(N) - 2, 1540, 5)
        txt(c, '16 этажей', 800, 34, 32, { thin: 1 })
        if (T > 35 && !over) txt(c, String(Math.ceil(45 - T)), 1000, 36, 54, { col: RED })
        ps.forEach(p => {
          const s = st.get(p),
            r = Math.min(50, cw * 0.4)
          face(c, s.cx, y0 + bh + r * 0.76, r, p, { ly: -1, dead: s.dead, down: p.down })
          c.strokeStyle = INK
          c.lineWidth = 5
          c.lineJoin = 'round'
          s.b.forEach((b, l) => {
            c.fillStyle = l ? COL[p.i] : '#4b465c'
            c.beginPath()
            c.rect(s.cx + b.x - b.w / 2, Y(l), b.w, bh)
            c.fill()
            if (b.ok) {
              c.fillStyle = '#fffb'
              c.fillRect(s.cx + b.x - b.w / 2 + 4, Y(l) + 6, b.w - 8, 8)
            }
            c.stroke()
          })
          if (s.cut && s.cut.t < 0.8) {
            c.save()
            c.globalAlpha = 1 - s.cut.t
            c.translate(s.cx + s.cut.x, Y(s.cut.l) + bh / 2 + s.cut.t ** 2 * 900)
            c.rotate(s.cut.t * 3)
            c.fillStyle = COL[p.i]
            c.fillRect(-s.cut.w / 2, -bh / 2, s.cut.w, bh)
            c.restore()
          }
          if (!s.dead && !s.fin) {
            const w = s.b.at(-1).w
            c.fillStyle = COL[p.i]
            c.beginPath()
            c.rect(s.cx + pos(s) - w / 2, Y(lvl(s) + 1) - 10, w, bh)
            c.fill()
            c.stroke()
          }
          if (s.fin) {
            const m = 1 + ps.filter(q => st.get(q).fin && st.get(q).fin < s.fin).length
            txt(c, String(m), s.cx, Y(N) - 34, m == 1 ? 64 : 46, { col: m == 1 ? GRN : INK, st: '#fff' })
          }
        })
      },
    }
  },
}
