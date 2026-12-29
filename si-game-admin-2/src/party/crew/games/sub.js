import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { INK, PAPER, RED, TAU } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 95
const GOAL = 9400
const STEP = 40
const SEE = 185

const roof = x => 190 + 80 * Math.sin(x / 260) + 45 * Math.sin(x / 130 + 1)
const bottom = x => 770 + 65 * Math.sin(x / 310 + 2) + 40 * Math.sin(x / 150)

const boat = (c, x, y, a, spin, draw) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  box(c, -88, -5 - 22 * Math.abs(Math.cos(spin)), 12, 10 + 44 * Math.abs(Math.cos(spin)), 5, '#b9c2cf', 4)
  box(c, -20, -74, 50, 40, 12, '#ffc81a', 5)
  line(c, 10, -74, 10, -98, 8, INK)
  line(c, 10, -98, 32, -98, 8, INK)
  box(c, -78, -42, 156, 84, 42, '#ffc81a', 6)
  for (const k of [-40, 0, 40]) disc(c, k, 0, 21, '#bfe8ff', 5)
  draw?.()
  c.restore()
}

const mine = (c, x, y, r) => {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU
    line(c, x, y, x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4, r * 0.24, '#5b566e')
  }
  disc(c, x, y, r, '#3d394d', 4)
  disc(c, x - r * 0.3, y - r * 0.3, r * 0.22, RED)
}

export const subGame = crew({
  id: 'sub',
  cat: 'ride',
  name: 'Подлодка',
  key: 'Глубина, мотор, сонар с торпедами и насос',
  rule: 'В пещере темно, дорогу показывает только сонар. Мины взрывайте торпедами, стены не задевайте, воду откачивайте.',
  bg: '#0f2a4a',
  swap: 36,
  roles: () => [
    { id: 'depth', name: 'Глубина', keys: ['↑ Вверх', '↓ Вниз'] },
    { id: 'arms', name: 'Сонар и торпеды', keys: ['Сонар', 'Торпеда'] },
    { id: 'engine', name: 'Мотор', keys: ['Назад', 'Вперёд'] },
    { id: 'pump', name: 'Насос', keys: ['Качай!'] },
  ],
  pic(c) {
    c.fillStyle = '#0a1c33'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0, 40)
    c.quadraticCurveTo(90, 70, 170, 26)
    c.quadraticCurveTo(250, 10, 320, 44)
    c.lineTo(320, 0)
    c.fill()
    c.save()
    c.scale(0.8, 0.8)
    boat(c, 150, 130, 0, 0)
    mine(c, 330, 130, 26)
    c.restore()
  },
  make(io) {
    const sub = { x: 260, y: 480, vx: 0, vy: 0 }
    const mines = Array.from({ length: 24 }, (_, k) => {
      const x = 1250 + k * 335 + rnd(-60, 60)
      return { x, y: rnd(roof(x) + 70, bottom(x) - 70), lit: 0, alive: true }
    })
    const count = Math.ceil((GOAL + 1300) / STEP)
    const lit = Array.from({ length: count }, () => [0, 0])
    let waves = []
    let fish = []
    let water = 0
    let leaks = []
    let hits = 0
    let grace = 0
    let cool = 0
    let reload = 0
    let spin = 0
    const stars = () => (hits <= 2 ? 3 : hits <= 5 ? 2 : 1)
    const hit = text => {
      if (grace > 0) return
      grace = 1.1
      hits++
      leaks.push(9)
      io.fx.burst(560, sub.y, '#bfe8ff', 16)
      io.fx.pop(560, sub.y - 100, text, '#fff', 44)
      boom()
    }
    const ahead = () => mines.filter(q => q.alive && q.x > sub.x - 40).sort((a, b) => a.x - b.x)[0]
    return {
      press(id, key) {
        if (id === 'pump') {
          water = Math.max(0, water - 4.5)
          snd(200 + water * 2, 0.06, 'triangle', 0.05)
        } else if (id === 'arms' && key === 0 && cool <= 0) {
          cool = 1.4
          waves.push({ x: sub.x, y: sub.y, r: 0 })
          snd(1100, 0.5, 'sine', 0.1, 700)
        } else if (id === 'arms' && key === 1 && reload <= 0) {
          reload = 0.9
          fish.push({ x: sub.x + 90, y: sub.y })
          snd(220, 0.3, 'sawtooth', 0.07, 90)
        }
      },
      auto(id) {
        const q = ahead()
        if (id === 'depth') {
          const x = sub.x + 170
          let y = (roof(x) + bottom(x)) / 2
          if (q && q.x - sub.x < 330 && q.x - sub.x > -60) {
            const up = q.y - roof(q.x)
            const low = bottom(q.x) - q.y
            y = up > low ? Math.max(roof(q.x) + up / 2, q.y - 120) : Math.min(bottom(q.x) - low / 2, q.y + 120)
          }
          return Math.abs(y - sub.y) < 14 ? 0 : y - sub.y
        }
        if (id === 'engine') return 1
        if (id === 'pump') return [water > 4 && Math.floor(io.T * 5.5) % 2 === 0]
        return [cool <= 0, Boolean(q) && reload <= 0 && Math.abs(q.y - sub.y) < 40 && q.x - sub.x < 620]
      },
      hud: () => ({ left: LIMIT - io.T, text: `До сокровища ${Math.max(0, Math.round((GOAL - sub.x) / 20))} м`, stars: stars() }),
      update(dt) {
        grace -= dt
        cool -= dt
        reload -= dt
        const heavy = 1 - water / 180
        sub.vx = near(sub.vx, io.axis('engine') * 215 * heavy, 420 * dt)
        sub.vy = near(sub.vy, io.axis('depth') * 210 * heavy, 700 * dt)
        sub.x = Math.max(200, sub.x + sub.vx * dt)
        sub.y += sub.vy * dt
        spin += sub.vx * dt * 0.05
        const top = Math.max(roof(sub.x - 60), roof(sub.x + 60)) + 44
        const low = Math.min(bottom(sub.x - 60), bottom(sub.x + 60)) - 44
        if (sub.y < top || sub.y > low) {
          sub.y = clamp(sub.y, top, low)
          sub.vy *= -0.4
          hit('Скрежет!')
        }
        leaks = leaks.map(q => q - dt).filter(q => q > 0)
        water += leaks.length * 4.2 * dt
        waves = waves.filter(w => (w.r += 900 * dt) < 1500)
        const see = (x, y) => Math.hypot(x - sub.x, y - sub.y) < SEE || waves.some(w => Math.abs(Math.hypot(x - w.x, y - w.y) - w.r) < 40)
        for (let k = Math.max(0, Math.floor((sub.x - 700) / STEP)); k < Math.min(count, (sub.x + 1300) / STEP); k++) {
          const x = k * STEP
          lit[k][0] = see(x, roof(x)) ? 3.2 : lit[k][0] - dt
          lit[k][1] = see(x, bottom(x)) ? 3.2 : lit[k][1] - dt
        }
        for (const q of mines) {
          q.lit = see(q.x, q.y) ? 3.6 : q.lit - dt
          if (q.alive && Math.hypot((q.x - sub.x) * 0.75, q.y - sub.y) < 72) {
            q.alive = false
            hit('Мина!')
          }
        }
        fish = fish.filter(f => {
          f.x += 640 * dt
          const q = mines.find(m => m.alive && Math.hypot(m.x - f.x, m.y - f.y) < 50)
          if (q) {
            q.alive = false
            io.fx.burst(q.x - sub.x + 560, q.y, '#ff8c1a', 22, 380)
            boom()
            return false
          }
          return f.x < sub.x + 1200 && f.y > roof(f.x) && f.y < bottom(f.x)
        })
        if (water >= 100) io.win(0, 'Лодку затопило')
        else if (sub.x >= GOAL) io.win(stars(), `Сокровище наше, пробоин: ${hits}`)
        else if (io.T >= LIMIT) io.win(sub.x > GOAL * 0.7 ? 1 : 0, 'Воздух закончился')
      },
      draw(c) {
        field(c, '#0a1c33', () => {
          const cam = sub.x - 560
          const at = x => x - cam
          disc(c, 560, sub.y, SEE + 30, '#123a63')
          disc(c, 560, sub.y, SEE - 30, '#1a4f80')
          for (const w of waves) {
            c.strokeStyle = `rgba(92,200,255,${Math.max(0, 0.7 - w.r / 2200)})`
            c.lineWidth = 10
            c.beginPath()
            c.arc(at(w.x), w.y, w.r, 0, TAU)
            c.stroke()
          }
          for (const [side, edge] of [
            [0, roof],
            [1, bottom],
          ])
            for (let k = Math.max(0, Math.floor(cam / STEP)); k < Math.min(count - 1, (cam + 1640) / STEP); k++) {
              const a = Math.min(1, lit[k][side] / 1.5)
              if (a <= 0) continue
              c.globalAlpha = a
              c.fillStyle = '#2d6e5a'
              c.beginPath()
              c.moveTo(at(k * STEP), edge(k * STEP))
              c.lineTo(at((k + 1) * STEP) + 1, edge((k + 1) * STEP))
              c.lineTo(at((k + 1) * STEP) + 1, side ? 900 : 0)
              c.lineTo(at(k * STEP), side ? 900 : 0)
              c.fill()
              line(c, at(k * STEP), edge(k * STEP), at((k + 1) * STEP), edge((k + 1) * STEP), 8, '#7fe0b0')
            }
          for (const q of mines) {
            if (!q.alive || q.lit <= 0) continue
            c.globalAlpha = Math.min(1, q.lit / 1.5)
            mine(c, at(q.x), q.y, 32)
          }
          c.globalAlpha = 1
          if (at(GOAL) < 1700) {
            box(c, at(GOAL) + 60, 440, 130, 90, 14, '#b9722e', 6)
            box(c, at(GOAL) + 54, 410, 142, 50, 20, '#ffd21f', 6)
          }
          for (const f of fish) {
            box(c, at(f.x) - 26, f.y - 9, 52, 18, 9, '#ff8c1a', 4)
            disc(c, at(f.x) - 36, f.y, 7, '#fff9')
          }
          boat(c, 560, sub.y, sub.vy * 0.0007, spin, () => {
            io.seat(c, 'arms', 40, 0, 16)
            io.seat(c, 'depth', 0, 0, 16)
            io.seat(c, 'engine', -40, 0, 16)
          })
          box(c, 60, 130, 56, 330, 20, '#0007', 4)
          box(c, 66, 136 + 318 * (1 - water / 100), 44, Math.max(1, 318 * (water / 100)), 14, water > 65 ? RED : '#5cc8ff')
          txt(c, 'Вода', 88, 490, 28, { col: '#fff' })
          io.seat(c, 'pump', 88, 550, 34)
          if (leaks.length) txt(c, 'Течь! Качайте', 800, 850, 40, { col: PAPER })
          if (cool <= 0 && waves.length === 0) txt(c, 'Сонар готов', 560, sub.y - 130, 26, { col: '#bfe8ff' })
        })
      },
    }
  },
})
