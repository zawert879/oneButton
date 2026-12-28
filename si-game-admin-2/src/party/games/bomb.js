import { face, txt } from '../core/draw'
import { tap } from '../core/input'
import { clamp, num, rnd } from '../core/math'
import { P } from '../core/players'
import { bomb } from '../core/props'
import { boom, snd } from '../core/sound'
import { INK, PAPER, PI, RED, TAU } from '../core/theme'

export const bombGame = {
  id: 'bomb',
  cat: 'sly',
  name: 'Бомба',
  key: 'Бомба у тебя? Нажми и передай',
  rule: 'Бомба летит соседу по стрелке. Нажал без бомбы: застыл почти на секунду. У кого рванёт, тот выбывает.',
  bg: '#ff8c1a',
  pic(c) {
    ;[
      [0, 54, 58],
      [4, 266, 58],
      [7, 76, 146],
      [10, 244, 146],
    ].forEach(([i, x, y]) => face(c, x, y, 26, P[i], { lx: x < 160 ? 1 : -1 }))
    bomb(c, 160, 94, 34, 0.5)
  },
  make(ps) {
    const n = ps.length,
      st = new Map(
        ps.map((p, k) => [
          p,
          {
            live: true,
            fz: 0,
            r: 0.3,
            x: 800 + Math.cos((k / n) * TAU - PI / 2) * 590,
            y: 445 + Math.sin((k / n) * TAU - PI / 2) * 315,
          },
        ]),
      ),
      out = []
    let h = null,
      from = null,
      fly = 0,
      F = 0.26,
      held = 0,
      fuse = 0,
      full = 1,
      wait = 0.8,
      dir = 1,
      tk = 0,
      bang = null,
      T = 0,
      over = null
    const live = () => ps.filter(p => st.get(p).live),
      give = (p, f, d) => {
        from = f
        h = p
        fly = F = d
        held = 0
        st.get(p).r = Math.random() < 0.1 ? rnd(0.5, 1) : rnd(0.17, 0.4)
      },
      after = p => {
        for (let k = ps.indexOf(p); ;) {
          k = (k + dir + n) % n
          if (st.get(ps[k]).live) return ps[k]
        }
      }
    return {
      get over() {
        return over
      },
      dead: p => !st.get(p).live,
      note: p => (st.get(p).t ? 'продержался ' + num(st.get(p).t, 1) + ' с' : 'остался цел'),
      press(p) {
        const s = st.get(p)
        if (over || !s.live || s.fz > 0 || wait > 0) return
        if (p == h && fly <= 0) {
          give(after(p), s, 0.24)
          snd(420, 0.1, 'triangle', 0.12, 760)
        } else if (p != h) {
          s.fz = 0.9
          snd(150, 0.18, 'sawtooth', 0.08)
        }
      },
      ai(p, dt) {
        const s = st.get(p)
        if (!s.live) return
        if (p == h && fly <= 0 && wait <= 0) {
          s.r -= dt
          if (s.r < 0 && s.fz <= 0) tap(p)
        } else if (p != h && Math.random() < dt * 0.012) tap(p)
      },
      update(dt) {
        T += dt
        for (const s of st.values()) s.fz -= dt
        if (bang) bang.t += dt
        if (over) return
        if (wait > 0) {
          if ((wait -= dt) <= 0) {
            const l = live()
            dir = -dir
            fuse = full = l.length > 5 ? rnd(1.7, 4.4) : rnd(3, 7.5)
            give(l[Math.floor(rnd(0, l.length))], { x: 800, y: 445 }, 0.5)
          }
          return
        }
        fuse -= dt
        if (fly > 0) fly -= dt
        else held += dt
        tk -= dt
        if (tk < 0) {
          tk = 0.12 + 0.4 * Math.max(0, fuse / full)
          snd(900, 0.03, 'square', 0.05)
        }
        if (fuse <= 0 && fly <= 0 && held > 0.35) {
          const s = st.get(h)
          s.live = false
          s.t = T
          out.push([h])
          bang = { x: s.x, y: s.y, t: 0 }
          boom()
          h = null
          wait = 0.9
          const l = live()
          if (l.length <= (n > 1 ? 1 : 0)) over = [...(l.length ? [l] : []), ...out.slice().reverse()]
        }
      },
      draw(c) {
        c.fillStyle = PAPER
        c.beginPath()
        c.ellipse(800, 455, 420, 205, 0, 0, TAU)
        c.fill()
        c.lineWidth = 10
        c.strokeStyle = INK
        c.stroke()
        c.lineWidth = 22
        c.lineCap = 'round'
        c.strokeStyle = RED
        const e = dir > 0 ? 1 : -1
        c.beginPath()
        c.ellipse(800, 455, 330, 140, 0, dir > 0 ? PI * 1.15 : PI * 1.85, dir > 0 ? PI * 1.8 : PI * 1.2, dir < 0)
        c.stroke()
        const a = dir > 0 ? PI * 1.83 : PI * 1.17,
          ax = 800 + Math.cos(a) * 330,
          ay = 455 + Math.sin(a) * 140
        c.save()
        c.translate(ax, ay)
        c.rotate(dir > 0 ? 0.75 : PI - 0.75)
        c.fillStyle = RED
        c.beginPath()
        c.moveTo(44, 0)
        c.lineTo(-14, -36)
        c.lineTo(-14, 36)
        c.fill()
        c.restore()
        txt(c, wait > 0 && bang ? 'БАХ!' : 'Осталось ' + live().length, 800, 475, wait > 0 && bang ? 110 : 60)
        for (const p of ps) {
          const s = st.get(p)
          face(c, s.x + (s.fz > 0 && s.live ? Math.sin(T * 50) * 4 : 0), s.y, n > 8 ? 54 : 66, p, {
            dead: !s.live,
            a: s.live ? 1 : 0.35,
            down: p.down,
            shut: s.fz > 0 && s.live,
          })
          if (s.fz > 0 && s.live) txt(c, 'застыл', s.x, s.y - 74, 28, { thin: 1, col: '#2563eb', st: '#fff' })
        }
        if (h) {
          const s = st.get(h),
            q = fly > 0 ? fly / F : 0,
            bx = (v, m) => v + (m - v) * 0.26,
            tx = bx(s.x, 800),
            ty = bx(s.y, 445),
            sx = from.x == 800 ? 800 : bx(from.x, 800),
            sy = from.x == 800 ? 445 : bx(from.y, 445)
          bomb(
            c,
            tx + (sx - tx) * q,
            ty + (sy - ty) * q - Math.sin(q * PI) * 90,
            46 * (1 + 0.12 * Math.sin(T * (fuse < 1.5 ? 34 : 14))),
            1 - clamp(fuse / full, 0, 1),
          )
        }
        if (bang && bang.t < 0.6) {
          c.globalAlpha = 1 - bang.t / 0.6
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * TAU
            c.fillStyle = k % 2 ? RED : '#ffe23d'
            c.beginPath()
            c.arc(bang.x + Math.cos(a) * bang.t * 330, bang.y + Math.sin(a) * bang.t * 330, 40 * (1 - bang.t), 0, TAU)
            c.fill()
          }
          c.globalAlpha = 1
        }
      },
    }
  },
}
