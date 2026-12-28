import { face, rr } from '../core/draw'
import { press, release } from '../core/input'
import { series } from '../core/kit'
import { num, rnd } from '../core/math'
import { P } from '../core/players'
import { boom } from '../core/sound'
import { COL, H, INK, TAU, W } from '../core/theme'

export const snakeGame = {
  id: 'snake',
  cat: 'war',
  name: 'Змейки',
  key: 'Держи: поворот направо. Отпусти: едешь прямо',
  rule: 'Не врежься в стену и в чужой след. В следах бывают просветы. Чем дольше держишься, тем больше очков. Три раунда.',
  bg: '#1d1a26',
  pic(c) {
    c.lineWidth = 10
    c.lineCap = 'round'
    ;[
      [0, 20, 150, 90, 20, 190, 60],
      [6, 300, 30, 200, 20, 230, 130],
      [2, 30, 40, 60, 140, 140, 130],
    ].forEach(([i, a, b, d, e, x, y]) => {
      c.strokeStyle = COL[i]
      c.beginPath()
      c.moveTo(a, b)
      c.quadraticCurveTo(d, e, x, y)
      c.stroke()
      face(c, x, y, 20, P[i])
    })
  },
  make: series(ps => {
    const CW = 400,
      CH = 225,
      g = new Uint8Array(CW * CH),
      cv = document.createElement('canvas'),
      X0 = 30,
      X1 = 1570,
      Y0 = 20,
      Y1 = 880
    cv.width = W
    cv.height = H
    const k = cv.getContext('2d')
    k.lineCap = 'round'
    k.lineWidth = 13
    const out = []
    let v = 135,
      T = 0,
      over = null
    const hit = (x, y) => x < X0 + 6 || x > X1 - 6 || y < Y0 + 6 || y > Y1 - 6 || g[(y >> 2) * CW + (x >> 2)],
      stamp = (x, y) => {
        for (let j = -6; j <= 6; j += 3)
          for (let i = -6; i <= 6; i += 3) if (i * i + j * j < 40) g[((y + j) >> 2) * CW + ((x + i) >> 2)] = 1
      },
      ray = (x, y, a, n) => {
        const c = Math.cos(a),
          s = Math.sin(a)
        for (let d = 10; d < n; d += 7) if (hit(x + c * d, y + s * d)) return d
        return n
      }
    const off = rnd(0, TAU),
      S = new Map(
        ps.map((p, i) => {
          const a = off + (i / ps.length) * TAU
          return [
            p,
            {
              x: 800 + Math.cos(a) * 560,
              y: 450 + Math.sin(a) * 290,
              a: Math.atan2(290 * Math.cos(a), -560 * Math.sin(a)) + rnd(-0.12, 0.3),
              q: [],
              d: 0,
              gap: rnd(1.4, 3),
              live: true,
              cd: 0,
            },
          ]
        }),
      ),
      live = () => ps.filter(p => S.get(p).live)
    return {
      get over() {
        return over
      },
      dead: p => !S.get(p).live,
      note: p => (S.get(p).live ? 'уцелел' : 'продержался ' + num(S.get(p).t, 1) + ' с'),
      press() {},
      ai(p, dt) {
        const s = S.get(p)
        s.cd -= dt
        if (!s.live || s.cd > 0) return
        s.cd = 0.07
        const f = ray(s.x, s.y, s.a, 260),
          r = ray(s.x, s.y, s.a + 1, 200),
          want = f < 105 || (p.down && f < 170 && r > 40) || (r > 150 && Math.random() < 0.03)
        if (want != p.down) want ? press(p.i) : release(p.i)
      },
      update(dt) {
        T += dt
        if (over) return
        v = Math.min(290, 135 + T * 3.2)
        const g1 = []
        for (const p of live()) {
          const s = S.get(p)
          if (p.down) s.a += (dt * v) / 46
          const x = s.x + Math.cos(s.a) * v * dt,
            y = s.y + Math.sin(s.a) * v * dt
          s.gap -= dt
          const hole = s.gap < 0
          if (s.gap < -0.3) s.gap = rnd(1.8, 3.6)
          s.d += v * dt
          if (!hole) {
            k.strokeStyle = COL[p.i]
            k.beginPath()
            k.moveTo(s.x, s.y)
            k.lineTo(x, y)
            k.stroke()
            s.q.push([x, y, s.d])
          }
          s.x = x
          s.y = y
          while (s.q.length && s.d - s.q[0][2] > 24) {
            const q = s.q.shift()
            stamp(q[0], q[1])
          }
        }
        for (const p of live()) {
          const s = S.get(p)
          if ([-0.7, 0, 0.7].some(o => hit(s.x + Math.cos(s.a + o) * 9, s.y + Math.sin(s.a + o) * 9))) g1.push(p)
        }
        for (const p of g1) {
          const s = S.get(p)
          s.live = false
          s.t = T
          s.q.forEach(q => stamp(q[0], q[1]))
          boom()
        }
        if (g1.length) out.push(g1)
        const l = live()
        if (l.length <= (ps.length > 1 ? 1 : 0)) over = [...(l.length ? [l] : []), ...out.slice().reverse()]
      },
      draw(c) {
        rr(c, X0 - 10, Y0 - 10, X1 - X0 + 20, Y1 - Y0 + 20, 26)
        c.fillStyle = INK
        c.fill()
        c.drawImage(cv, 0, 0)
        for (const p of ps) {
          const s = S.get(p)
          if (T < 0.01 || s.live) {
            c.strokeStyle = '#fff'
            c.lineWidth = 5
            c.beginPath()
            c.moveTo(s.x + Math.cos(s.a) * 30, s.y + Math.sin(s.a) * 30)
            c.lineTo(s.x + Math.cos(s.a) * (T < 2 ? 74 : 42), s.y + Math.sin(s.a) * (T < 2 ? 74 : 42))
            c.stroke()
          }
          face(c, s.x, s.y, T < 2 ? 32 : 24, p, { dead: !s.live, a: s.live ? 1 : 0.75, down: p.down && s.live })
        }
      },
    }
  }, 3),
}
