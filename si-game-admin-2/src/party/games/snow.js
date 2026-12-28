import { box, disc, face, field, txt } from '../core/draw'
import { hold } from '../core/input'
import { game, teams, won } from '../core/kit'
import { bell, clamp, pick, rnd, saw } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { INK, RED, TAU, TC, W } from '../core/theme'

export const snowGame = {
  id: 'snow',
  cat: 'team',
  team: true,
  name: 'Снежки',
  key: 'Держи: копишь силу. Отпусти: бросок',
  rule: 'Две команды по жребию. От силы зависит, до кого долетит. Вышиби всех соперников.',
  bg: '#9fd4ff',
  pic(c) {
    c.fillStyle = '#fff'
    c.fillRect(0, 140, 320, 40)
    box(c, 146, 104, 28, 44, 6, '#dff1ff', 4)
    face(c, 54, 118, 26, P[0], { lx: 1 })
    face(c, 270, 118, 26, P[7], { lx: -1 })
    for (const [x, y] of [
      [84, 76],
      [120, 48],
      [164, 38],
      [206, 50],
    ])
      disc(c, x, y, 4, INK)
    disc(c, 240, 78, 12, '#fff', 4)
  },
  make: ps => {
    const tm = teams(ps),
      big = tm[0].length,
      TH = 1.01,
      G = 1300,
      GY = 770,
      fl = [],
      bits = []
    return game(
      ps,
      p => {
        const k = tm[0].includes(p) ? 0 : 1,
          l = tm[k],
          j = l.indexOf(p),
          lv = Math.round((4 * big) / l.length)
        return {
          p,
          k,
          d: k ? -1 : 1,
          x: 800 + (k ? 1 : -1) * (l.length < 2 ? 430 : 185 + (535 * j) / (l.length - 1)),
          lives: lv,
          ph: '',
          w: 0,
          t: 0,
          cd: rnd(0, 0.6),
          inv: 0,
          hits: 0,
          goal: 0,
          q: l.length / big,
        }
      },
      (o, S) => {
        const live = k => tm[k].filter(p => S(p).lives),
          sum = k => tm[k].reduce((a, p) => a + S(p).lives, 0),
          R = w => 270 + w * 1230,
          plan = s => {
            const e = live(1 - s.k)
            s.goal = e.length ? clamp((Math.abs(S(pick(e)).x - s.x) - 270) / 1230 + bell(0.07), 0.01, 0.99) : 0.5
          },
          shoot = s => {
            const v = Math.sqrt((R(s.w) * G) / Math.sin(2 * TH))
            fl.push({ s, x: s.x, y: GY - 20, vx: s.d * v * Math.cos(TH), vy: -v * Math.sin(TH) })
            s.ph = ''
            s.cd = 1.1 * s.q
            snd(500, 0.15, 'sine', 0.06, 900)
          }
        return {
          dead: p => !S(p).lives,
          note: p => 'попаданий: ' + S(p).hits,
          press(p) {
            const s = S(p)
            if (s.lives && s.cd <= 0 && !s.ph) {
              s.ph = 'pow'
              s.t = s.w = 0
            }
          },
          release(p) {
            const s = S(p)
            if (s.ph == 'pow' && s.lives) shoot(s)
          },
          ai(p) {
            const s = S(p)
            if (!s.lives) return hold(p, false)
            if (!s.ph && s.cd < -0.15) {
              plan(s)
              hold(p, true)
            } else if (s.ph && s.w >= s.goal) hold(p, false)
          },
          update(dt) {
            o.T += dt
            for (let k = bits.length; k--;) {
              const b = bits[k]
              b.vy += 900 * dt
              b.x += b.vx * dt
              b.y += b.vy * dt
              if ((b.t -= dt) < 0) bits.splice(k, 1)
            }
            if (o.over) return
            for (const p of ps) {
              const s = S(p)
              s.cd -= dt
              s.inv -= dt
              if (s.ph == 'pow') s.w = saw((s.t += dt) / 2)
            }
            for (let k = fl.length; k--;) {
              const b = fl[k]
              b.vy += G * dt
              b.x += b.vx * dt
              b.y += b.vy * dt
              let hit = b.y > GY + 40 || (Math.abs(b.x - 800) < 26 && b.y > GY - 105)
              if (b.vy > 0)
                for (const p of live(1 - b.s.k)) {
                  const s = S(p)
                  if (!hit && Math.hypot(b.x - s.x, b.y - GY) < 52) {
                    hit = true
                    if (s.inv <= 0) {
                      s.lives--
                      s.inv = 1
                      b.s.hits++
                      boom()
                      if (!s.lives) s.ph = ''
                    }
                  }
                }
              if (hit) {
                for (let q = 0; q < 7; q++)
                  bits.push({ x: b.x, y: b.y, vx: rnd(-160, 160), vy: rnd(-300, -60), t: 0.5 })
                fl.splice(k, 1)
              }
            }
            if (!live(0).length || !live(1).length || o.T > 75) o.over = won(tm, sum(0) / (4 * big), sum(1) / (4 * big))
          },
          draw(c) {
            field(c, '#a9dbff', () => {
              c.fillStyle = '#fff'
              c.beginPath()
              c.ellipse(300, 840, 900, 120, 0, 0, TAU)
              c.ellipse(1300, 840, 900, 120, 0, 0, TAU)
              c.fill()
              c.fillRect(0, 820, W, 90)
              box(c, 774, GY - 105, 52, 170, 12, '#dff1ff', 6)
              ;[0, 1].forEach(k =>
                txt(c, (k ? 'Синие ' : 'Красные ') + sum(k), k ? 1540 : 60, 60, 46, {
                  al: k ? 'right' : 'left',
                  col: TC[k],
                  st: '#fff',
                }),
              )
              for (const p of ps) {
                const s = S(p)
                if (!s.lives) {
                  face(c, s.x, GY + 14, 30, p, { dead: 1, a: 0.3 })
                  continue
                }
                disc(c, s.x, GY + 26, 44, TC[s.k], 5)
                face(c, s.x, GY, 40, p, {
                  lx: s.d,
                  ly: -1,
                  down: p.down,
                  dead: s.inv > 0.5,
                  a: s.inv > 0 && Math.sin(o.T * 40) > 0 ? 0.5 : 1,
                })
                for (let k = 0; k < s.lives; k++) disc(c, s.x + (k - (s.lives - 1) / 2) * 18, GY + 82, 7, RED, 2)
                if (s.ph == 'pow') {
                  box(c, s.x - 44, GY - 92, 88, 20, 10, '#fff', 4)
                  box(c, s.x - 44, GY - 92, Math.max(20, 88 * s.w), 20, 10, RED)
                }
              }
              for (const b of fl) disc(c, b.x, b.y, 15, '#fff', 5)
              for (const b of bits) disc(c, b.x, b.y, 6, '#fff', 2)
            })
          },
        }
      },
    )
  },
}
