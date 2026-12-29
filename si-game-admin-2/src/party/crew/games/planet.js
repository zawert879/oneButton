import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd, turn } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { INK, PI, RED, TAU } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 62
const HP = 8
const CX = 800
const CY = 500
const GROUND = 118
const FAR = 900

export const planetGame = crew({
  id: 'planet',
  cat: 'thing',
  name: 'Защита планеты',
  key: 'Щиты и пушки летают по кругу',
  rule: 'Метеориты летят со всех сторон. Пушки стреляют сами, их надо наводить, а щиты ловят то, что прорвалось. Продержитесь минуту.',
  bg: '#1f1b4d',
  swap: 32,
  roles: (n, b) =>
    Array.from({ length: clamp(Math.floor(b / 2), 2, 6) }, (_, k) => {
      const no = Math.floor(k / 2)
      const isGun = k % 2 === 0
      return { id: `${isGun ? 'gun' : 'shield'}${no}`, name: `${isGun ? 'Пушка' : 'Щит'}${b >= 8 ? ` ${no + 1}` : ''}`, keys: ['↺ Крути', 'Крути ↻'] }
    }),
  pic(c) {
    c.fillStyle = '#1f1b4d'
    c.fillRect(0, 0, 320, 180)
    for (let k = 0; k < 24; k++) disc(c, (k * 131) % 320, (k * 77) % 180, 2, '#fff')
    disc(c, 160, 96, 40, '#3b8fd8', 5)
    disc(c, 148, 88, 14, '#6fbf4a')
    disc(c, 176, 108, 11, '#6fbf4a')
    c.strokeStyle = '#5cf2ff'
    c.lineWidth = 9
    c.beginPath()
    c.arc(160, 96, 60, -1.2, -0.1)
    c.stroke()
    disc(c, 262, 34, 17, '#a9713a', 5)
    disc(c, 48, 140, 13, '#a9713a', 5)
  },
  make(io) {
    const guns = io.roles.filter(role => role.id.startsWith('gun')).map((role, k, all) => ({ id: role.id, no: k, a: -PI / 2 + (k * TAU) / all.length, v: 0, wait: 0 }))
    const shields = io.roles.filter(role => role.id.startsWith('shield')).map((role, k, all) => ({ id: role.id, no: k, a: PI / 2 + (k * TAU) / all.length, v: 0, hit: 0, half: 0.55 - k * 0.04, r: 172 + k * 34 }))
    const force = io.roles.length / 2
    let rocks = []
    let shots = []
    let hp = HP
    let wait = 1.2
    let downed = 0
    let shake = 0
    const byTime = () => [...rocks].sort((a, b) => a.r / a.v - b.r / b.v)
    const targetFor = item => {
      const isGun = item.id.startsWith('gun')
      const mates = isGun ? guns : shields
      const list = byTime().filter(q => (isGun ? q.r > 260 : q.r > item.r - 10))
      const free = list.filter(q => {
        const best = [...mates].sort((a, b) => Math.abs(turn(a.a, q.a)) - Math.abs(turn(b.a, q.a)))[0]
        return best === item
      })
      return free[0] ?? list[0]
    }
    const stars = () => (hp >= 6 ? 3 : hp >= 3 ? 2 : 1)
    return {
      auto(id) {
        const item = [...guns, ...shields].find(q => q.id === id)
        const goal = targetFor(item)
        if (!goal) return 0
        const d = turn(item.a, goal.a) - item.v * 0.14
        return Math.abs(d) < 0.07 ? 0 : d
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: HP, text: `Сбито метеоритов: ${downed}`, stars: stars() }),
      update(dt) {
        shake -= dt
        wait -= dt
        if (wait <= 0) {
          const heat = clamp(io.T / LIMIT, 0, 1)
          wait = (1.9 - heat * 0.85) / Math.sqrt(force)
          const isBig = Math.random() < 0.18 + heat * 0.12
          rocks.push({ a: rnd(0, TAU), r: FAR, v: (isBig ? 95 : 130) + heat * 55 + rnd(0, 30), hp: isBig ? 3 : 1, size: isBig ? 44 : 27, spin: rnd(0, 6) })
        }
        for (const q of guns) {
          q.v = near(q.v, io.axis(q.id) * 3, 14 * dt)
          q.a += q.v * dt
          q.wait -= dt
          if (q.wait <= 0) {
            q.wait = 0.34
            shots.push({ a: q.a, r: GROUND + 60 })
          }
        }
        for (const q of shields) {
          q.v = near(q.v, io.axis(q.id) * 3.3, 16 * dt)
          q.a += q.v * dt
          q.hit -= dt
        }
        shots = shots.filter(s => {
          s.r += 780 * dt
          const q = rocks.find(p => Math.abs(p.r - s.r) < p.size + 14 && Math.abs(turn(p.a, s.a)) * p.r < p.size + 16)
          if (!q) return s.r < FAR
          q.hp--
          const x = CX + Math.cos(q.a) * q.r
          const y = CY + Math.sin(q.a) * q.r
          io.fx.burst(x, y, '#ffd21f', q.hp > 0 ? 4 : 12)
          if (q.hp <= 0) {
            downed++
            snd(300, 0.14, 'square', 0.07, 120)
          }
          return false
        })
        rocks = rocks.filter(q => {
          if (q.hp <= 0) return false
          const was = q.r
          q.r -= q.v * dt
          q.spin += dt
          const guard = shields.find(p => was - q.size > p.r - 12 && q.r - q.size <= p.r + 6 && Math.abs(turn(p.a, q.a)) < p.half + q.size / p.r / 2)
          const x = CX + Math.cos(q.a) * q.r
          const y = CY + Math.sin(q.a) * q.r
          if (guard) {
            guard.hit = 0.25
            downed++
            io.fx.burst(x, y, '#5cf2ff', 14)
            snd(900, 0.12, 'triangle', 0.1, 500)
            return false
          }
          if (q.r > GROUND + q.size * 0.5) return true
          hp -= q.size > 30 ? 2 : 1
          shake = 0.35
          io.fx.burst(x, y, '#ff8c1a', 22, 380)
          boom()
          return false
        })
        if (hp <= 0) {
          hp = 0
          io.win(0, `Планета пала на ${Math.round(io.T)}-й секунде`)
        } else if (io.T >= LIMIT) io.win(stars(), `Планета цела, сбито ${downed}`)
      },
      draw(c) {
        field(c, '#1f1b4d', () => {
          for (let k = 0; k < 90; k++) disc(c, (k * 397 + k * k * 31) % 1600, 90 + ((k * 211 + k * k * 17) % 810), 1.5 + (k % 3), k % 7 ? '#fff9' : '#ffd21f')
          const sx = shake > 0 ? Math.sin(io.T * 70) * 10 * shake * 3 : 0
          c.save()
          c.translate(CX + sx, CY)
          disc(c, 0, 0, GROUND + 14, '#5cc8ff33')
          disc(c, 0, 0, GROUND, '#3b8fd8', 7)
          for (const [x, y, r] of [
            [-40, -30, 42],
            [44, 34, 34],
            [30, -58, 22],
            [-50, 48, 20],
          ])
            disc(c, x, y, r, '#6fbf4a')
          for (const k of [-1, 1]) disc(c, k * 26, -6, 9, INK)
          c.strokeStyle = INK
          c.lineWidth = 7
          c.lineCap = 'round'
          c.beginPath()
          if (hp > 3) c.arc(0, 18, 26, 0.3, PI - 0.3)
          else c.arc(0, 52, 26, PI + 0.4, -0.4)
          c.stroke()
          for (const q of shields) {
            c.strokeStyle = INK
            c.lineWidth = 26
            c.beginPath()
            c.arc(0, 0, q.r, q.a - q.half, q.a + q.half)
            c.stroke()
            c.strokeStyle = q.hit > 0 ? '#fff' : ['#5cf2ff', '#7affb0', '#ffb3f0'][q.no]
            c.lineWidth = 15
            c.beginPath()
            c.arc(0, 0, q.r, q.a - q.half, q.a + q.half)
            c.stroke()
          }
          c.lineCap = 'butt'
          for (const s of shots) line(c, Math.cos(s.a) * (s.r - 18), Math.sin(s.a) * (s.r - 18), Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, 9, '#ffd21f')
          for (const q of guns) {
            const x = Math.cos(q.a)
            const y = Math.sin(q.a)
            line(c, x * GROUND, y * GROUND, x * (GROUND + 52), y * (GROUND + 52), 30, INK)
            line(c, x * GROUND, y * GROUND, x * (GROUND + 47), y * (GROUND + 47), 18, '#b9c2cf')
            io.seat(c, q.id, x * (GROUND - 4), y * (GROUND - 4), 26)
          }
          for (const q of shields) io.seat(c, q.id, Math.cos(q.a) * (q.r + 4), Math.sin(q.a) * (q.r + 4), 25)
          for (const q of rocks) {
            const x = Math.cos(q.a) * q.r
            const y = Math.sin(q.a) * q.r
            line(c, x + Math.cos(q.a) * q.size, y + Math.sin(q.a) * q.size, x + Math.cos(q.a) * (q.size + 70), y + Math.sin(q.a) * (q.size + 70), q.size, '#ff8c1a66')
            disc(c, x, y, q.size, q.hp > 1 ? '#7a5a4a' : '#a9713a', 6)
            disc(c, x + Math.cos(q.spin) * q.size * 0.4, y + Math.sin(q.spin) * q.size * 0.4, q.size * 0.25, '#0003')
            if (Math.abs(x) > 800 || Math.abs(y) > 480) {
              const k = Math.min(760 / Math.abs(x || 1), (y > 0 ? 370 : 380) / Math.abs(y || 1))
              disc(c, x * k, y * k, 13, RED, 4)
            }
          }
          c.restore()
          if (hp <= 3 && Math.floor(io.T * 3) % 2) {
            box(c, 640, 116, 320, 50, 25, RED, 4)
            txt(c, 'Планета в опасности', 800, 142, 25, { col: '#fff' })
          }
        })
      },
    }
  },
})
