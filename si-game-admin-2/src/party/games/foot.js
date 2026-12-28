import { arrow, box, disc, face, field, txt } from '../core/draw'
import { tap } from '../core/input'
import { clash, game, teams, won } from '../core/kit'
import { clamp, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { snd, tune } from '../core/sound'
import { H, INK, PAPER, TAU, TC } from '../core/theme'

export const footGame = {
  id: 'foot',
  cat: 'team',
  team: true,
  name: 'Футбол',
  key: 'Нажми: рывок по стрелке',
  rule: 'Две команды по жребию. Толкай мяч в чужие ворота. Играем до трёх голов.',
  bg: '#3fa45b',
  pic(c) {
    c.lineWidth = 4
    c.strokeStyle = '#fff8'
    c.beginPath()
    c.moveTo(160, 0)
    c.lineTo(160, 180)
    c.moveTo(200, 90)
    c.arc(160, 90, 40, 0, TAU)
    c.stroke()
    disc(c, 174, 84, 15, '#fff', 5)
    disc(c, 96, 104, 30, TC[0])
    face(c, 96, 100, 24, P[2], { lx: 1 })
    arrow(c, 96, 100, -0.2, '#fff', 32)
    disc(c, 256, 66, 30, TC[1])
    face(c, 256, 62, 24, P[9], { lx: -1 })
  },
  make: ps => {
    const tm = teams(ps),
      big = tm[0].length,
      g = [0, 0],
      B = { x: 800, y: 450, vx: 0, vy: 0, r: 27, m: 0.4 }
    let wait = 0,
      say = ''
    return game(
      ps,
      p => {
        const k = tm[0].includes(p) ? 0 : 1
        return { p, k, d: k ? -1 : 1, r: 37, vx: 0, vy: 0, a: 0, w: 3, cd: 0, goals: 0 }
      },
      (o, S, n) => {
        const reset = () => {
          Object.assign(B, { x: 800, y: 450, vx: 0, vy: rnd(-60, 60) })
          tm.forEach((l, k) =>
            l.forEach((p, j) =>
              Object.assign(S(p), {
                x: 800 + (k ? 1 : -1) * (j % 2 ? 540 : 280),
                y: l.length < 2 ? 450 : 150 + (600 * (j + 0.5)) / l.length,
                vx: 0,
                vy: 0,
                a: rnd(0, TAU),
                w: (j % 2 ? -1 : 1) * 3.1,
                cd: rnd(0.1, 0.5),
              }),
            ),
          )
        }
        reset()
        return {
          note: p => (S(p).k ? 'синие' : 'красные') + ` ${g[S(p).k]}:${g[1 - S(p).k]}`,
          press(p) {
            const s = S(p)
            if (s.cd > 0 || wait > 0 || o.over) return
            s.cd = (0.5 * tm[s.k].length) / big
            s.vx += Math.cos(s.a) * 720
            s.vy += Math.sin(s.a) * 720
            s.w = -s.w
            snd(240 + p.i * 15, 0.1, 'triangle', 0.05, 480)
          },
          ai(p) {
            const s = S(p)
            if (s.cd > 0 || wait > 0) return
            const bx = B.x + B.vx * 0.2,
              by = B.y + B.vy * 0.2,
              gx = s.d > 0 ? 1580 : 20,
              ga = Math.atan2(450 - by, gx - bx),
              ba = Math.atan2(by - s.y, bx - s.x),
              d = Math.hypot(bx - s.x, by - s.y)
            if (Math.cos(ba - ga) > 0.25 && d < 430) {
              if (Math.abs(turn(s.a, ba)) < 34 / d + 0.05 && Math.random() < 0.45) tap(p)
            } else {
              const tx = bx - Math.cos(ga) * 150,
                ty = clamp(by - Math.sin(ga) * 150, 80, 820)
              if (
                Math.hypot(tx - s.x, ty - s.y) > 120 &&
                Math.abs(turn(s.a, Math.atan2(ty - s.y, tx - s.x))) < 0.2 &&
                Math.random() < 0.12
              )
                tap(p)
            }
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            if (wait > 0) {
              if ((wait -= dt) <= 0) {
                wait = 0
                if (Math.max(...g) >= 3) o.over = won(tm, ...g)
                else reset()
              }
              return
            }
            const l = ps.map(S)
            for (const s of l) {
              const k = Math.exp(-2 * dt)
              s.vx *= k
              s.vy *= k
              s.x += s.vx * dt
              s.y += s.vy * dt
              s.a += s.w * dt
              s.cd -= dt
              if (s.x < 62 || s.x > 1538) {
                s.vx *= -0.6
                s.x = clamp(s.x, 62, 1538)
              }
              if (s.y < 56 || s.y > 844) {
                s.vy *= -0.6
                s.y = clamp(s.y, 56, 844)
              }
            }
            const f = Math.exp(-0.75 * dt)
            B.vx *= f
            B.vy *= f
            B.x += B.vx * dt
            B.y += B.vy * dt
            clash([...l, B], 0.75, (a, b, v) => (a == B || b == B) && v > 60 && snd(180, 0.07, 'square', 0.06, 90))
            const V = Math.hypot(B.vx, B.vy)
            if (V > 1100) {
              B.vx *= 1100 / V
              B.vy *= 1100 / V
            }
            if (B.y < 45 || B.y > 855) {
              B.vy *= -0.8
              B.y = clamp(B.y, 45, 855)
            }
            const inn = Math.abs(B.y - 450) < 185
            if (!inn && (B.x < 49 || B.x > 1551)) {
              B.vx *= -0.8
              B.x = clamp(B.x, 49, 1551)
            }
            if (inn && (B.x < 16 || B.x > 1584)) {
              const k = B.x < 800 ? 1 : 0
              g[k]++
              wait = 1.6
              say = k ? 'Гол синих!' : 'Гол красных!'
              tune()
            }
            if (o.T > 80 && !wait && (g[0] != g[1] || o.T > 110)) o.over = won(tm, ...g)
          },
          draw(c) {
            field(c, '#3fa45b', () => {
              c.fillStyle = '#ffffff14'
              for (let k = 0; k < 8; k += 2) c.fillRect(k * 200, 0, 200, H)
              c.lineWidth = 6
              c.strokeStyle = '#ffffffaa'
              c.beginPath()
              c.moveTo(800, 0)
              c.lineTo(800, H)
              c.moveTo(920, 450)
              c.arc(800, 450, 120, 0, TAU)
              c.stroke()
              ;[0, 1].forEach(k => box(c, k ? 1536 : 18, 245, 46, 410, 10, TC[k], 6))
              disc(c, B.x, B.y, 27, '#fff', 6)
              for (let k = 0; k < 5; k++) {
                const q = B.x / 40 + (k / 5) * TAU
                disc(c, B.x + Math.cos(q) * 15, B.y + Math.sin(q) * 15, 5, INK)
              }
              for (const p of ps) {
                const s = S(p)
                arrow(c, s.x, s.y, s.a, s.cd > 0 ? '#ffffff88' : '#fff', 48)
                disc(c, s.x, s.y + 4, 43, TC[s.k], 5)
                face(c, s.x, s.y, 33, p, { down: p.down, lx: Math.cos(s.a), ly: Math.sin(s.a) })
              }
              txt(c, String(g[0]), 720, 70, 70, { col: TC[0], st: '#fff' })
              txt(c, ':', 800, 64, 60, { st: '#fff' })
              txt(c, String(g[1]), 880, 70, 70, { col: TC[1], st: '#fff' })
              if (wait > 0) {
                box(c, 430, 370, 740, 150, 40, PAPER, 8)
                txt(c, say, 800, 450, 76)
              }
            })
          },
        }
      },
    )
  },
}
