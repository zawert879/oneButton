import { box, cap, disc, face, field, line, txt } from '../core/draw'
import { hold } from '../core/input'
import { game } from '../core/kit'
import { bell, clamp, mixed, rank, rnd, saw } from '../core/math'
import { P } from '../core/players'
import { snd } from '../core/sound'
import { COL, GRN, INK, PI, RED, TAU, W } from '../core/theme'

export const hoopGame = {
  id: 'hoop',
  cat: 'aim',
  name: 'Баскетбол',
  key: 'Держи: копишь силу. Отпусти: бросок',
  rule: 'Попал в кольцо: 2 очка, точно в центр: 3. Кольцо каждый раз на новом месте. Шесть бросков.',
  bg: '#ff9a4d',
  pic(c) {
    line(c, 276, 20, 276, 84, 8, '#fff')
    c.lineWidth = 7
    c.strokeStyle = RED
    c.beginPath()
    c.ellipse(236, 80, 34, 9, 0, 0, TAU)
    c.stroke()
    for (const [x, y] of [
      [96, 92],
      [126, 58],
      [162, 42],
      [196, 46],
    ])
      disc(c, x, y, 4, INK)
    disc(c, 226, 60, 15, '#ff8c1a', 4)
    face(c, 64, 128, 28, P[7], { lx: 1, ly: -1 })
  },
  make: ps => {
    const n = ps.length,
      seat = mixed([...Array(n).keys()]),
      N = 6,
      TH = 1.08,
      G = 1400,
      CS = Math.cos(TH),
      SN = Math.sin(TH)
    return game(
      ps,
      (p, k) => ({ x: 110 + (seat[k] % 6) * 104, y: n > 6 ? (seat[k] < 6 ? 800 : 680) : 780, s: 0 }),
      (o, S) => {
        let r = 0,
          ph,
          t,
          X,
          Y
        const go = () => {
            r++
            ph = 'go'
            t = 0
            let q
            do q = rnd(880, 1420)
            while (X && Math.abs(q - X) < 120)
            X = q
            Y = rnd(260, 500)
            for (const p of ps) {
              const s = S(p),
                dx = X - s.x,
                dy = s.y - 40 - Y
              Object.assign(s, {
                ph: 'aim',
                w: 0,
                t: 0,
                add: null,
                at: rnd(0.3, 1.4),
                goal: clamp(
                  (Math.sqrt((G * dx * dx) / (2 * CS * CS * ((dx * SN) / CS - dy))) - 760) / 1000 + bell(0.05),
                  0.02,
                  0.98,
                ),
              })
            }
          },
          shoot = s => {
            const v = 760 + s.w * 1000
            s.ph = 'fly'
            s.bx = s.x
            s.by = s.y - 40
            s.vx = v * CS
            s.vy = -v * SN
            snd(300, 0.15, 'sine', 0.07, 600)
          }
        go()
        return {
          note: p => 'очков: ' + S(p).s,
          press(p) {
            const s = S(p)
            if (ph == 'go' && s.ph == 'aim') {
              s.ph = 'pow'
              s.t = s.w = 0
            }
          },
          release(p) {
            const s = S(p)
            if (s.ph == 'pow') shoot(s)
          },
          ai(p) {
            const s = S(p)
            if (ph != 'go') return hold(p, false)
            if (s.ph == 'aim' && t > s.at) hold(p, true)
            else if (s.ph == 'pow' && s.w >= s.goal) hold(p, false)
          },
          update(dt) {
            t += dt
            if (o.over) return
            if (ph == 'show') {
              if (t > 1.1) {
                if (r >= N) o.over = rank(ps, p => S(p).s)
                else go()
              }
              return
            }
            for (const p of ps) {
              const s = S(p)
              if (s.ph == 'pow') s.w = saw((s.t += dt) / 2.2)
              if (t > 5 && (s.ph == 'aim' || s.ph == 'pow')) shoot(s)
              if (s.ph != 'fly') continue
              const y0 = s.by,
                x0 = s.bx
              s.vy += G * dt
              s.bx += s.vx * dt
              s.by += s.vy * dt
              if (x0 < X + 92 && s.bx >= X + 92 && s.by > Y - 140 && s.by < Y + 10) {
                s.vx *= -0.45
                s.bx = X + 91
                snd(220, 0.08, 'square', 0.05)
              }
              if (s.vy > 0 && y0 < Y && s.by >= Y && s.add == null && Math.abs(s.bx - X) < 66) {
                s.add = Math.abs(s.bx - X) < 17 ? 3 : 2
                s.s += s.add
                s.vx *= 0.2
                s.vy *= 0.5
                snd(600 + s.add * 90, 0.15, 'triangle', 0.09, 1000)
              }
              if (s.by > 940) s.ph = 'done'
            }
            if (ps.every(p => S(p).ph == 'done')) {
              ph = 'show'
              t = 0
            }
          },
          draw(c) {
            field(c, '#ffb066', () => {
              c.fillStyle = '#d9803a'
              c.fillRect(0, 846, W, 60)
              cap(c, `Бросок ${r} из ${N}`)
              box(c, X + 92, Y - 140, 18, 150, 6, '#fff', 5)
              c.fillStyle = '#4b465c'
              c.fillRect(X + 110, Y - 70, 14, W)
              c.lineWidth = 9
              c.strokeStyle = '#b3231c'
              c.beginPath()
              c.ellipse(X, Y, 74, 17, 0, PI, TAU)
              c.stroke()
              for (const p of ps) {
                const s = S(p)
                if (s.ph == 'pow') {
                  const v = 760 + s.w * 1000
                  for (let k = 1; k < 9; k++) {
                    const q = k * 0.06
                    disc(c, s.x + v * CS * q, s.y - 40 - v * SN * q + (G * q * q) / 2, 7 - k * 0.4, COL[p.i], 2)
                  }
                }
              }
              for (const p of ps) {
                const s = S(p)
                if (s.ph == 'fly') disc(c, s.bx, s.by, 20, COL[p.i], 5)
              }
              c.strokeStyle = '#fff'
              c.lineWidth = 4
              c.beginPath()
              for (let k = -3; k <= 3; k++) {
                c.moveTo(X + k * 23, Y + 12)
                c.lineTo(X + k * 14, Y + 84)
              }
              c.stroke()
              c.lineWidth = 9
              c.strokeStyle = RED
              c.beginPath()
              c.ellipse(X, Y, 74, 17, 0, 0, PI)
              c.stroke()
              for (const p of [...ps].sort((a, b) => S(a).y - S(b).y)) {
                const s = S(p)
                face(c, s.x, s.y, 42, p, { lx: 1, ly: -1, down: p.down })
                if (s.ph == 'aim' || s.ph == 'pow') disc(c, s.x + 26, s.y - 46, 16, COL[p.i], 4)
                if (s.ph == 'pow') {
                  box(c, s.x - 40, s.y + 44, 80, 14, 7, '#fff', 4)
                  box(c, s.x - 40, s.y + 44, 80 * s.w, 14, 7, RED)
                } else
                  txt(c, s.add ? '+' + s.add : String(s.s), s.x, s.y - 62, s.add ? 40 : 30, {
                    col: s.add ? GRN : INK,
                    st: '#fff',
                  })
              }
            })
          },
        }
      },
    )
  },
}
