import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 90
const DECK = 520
const LEFT = 170
const RIGHT = 1430

const hedgehog = (c, x, y, t, isFalling) => {
  c.save()
  c.translate(x, y)
  if (isFalling) c.rotate(t * 6)
  c.fillStyle = '#6b4a2b'
  c.strokeStyle = INK
  c.lineWidth = 5
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-34, 0)
  for (let k = 0; k <= 7; k++) {
    const a = Math.PI + (k / 7) * Math.PI * 0.86
    c.lineTo(Math.cos(a) * 46, Math.sin(a) * 46)
    c.lineTo(Math.cos(a + 0.2) * 32, Math.sin(a + 0.2) * 32)
  }
  c.lineTo(30, 0)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#ffe0b8'
  c.beginPath()
  c.moveTo(16, -26)
  c.quadraticCurveTo(48, -18, 52, -6)
  c.lineTo(20, 0)
  c.closePath()
  c.fill()
  c.stroke()
  disc(c, 52, -7, 5, INK)
  disc(c, 30, -15, 3.5, INK)
  for (const k of [-14, 12]) line(c, k, 0, k + Math.sin(t * 14 + k) * 6, 10, 6, INK)
  c.restore()
}

export const bridgeGame = crew({
  id: 'bridge',
  cat: 'crowd',
  inOrder: true,
  name: 'Живой мост',
  key: 'Каждый держит свою доску',
  rule: 'Держи кнопку, и твоя доска поднята. Подставляйте доски под ежей и сразу отпускайте: силы быстро кончаются.',
  bg: '#bfe6d2',
  roles: (n, b) => Array.from({ length: clamp(b, 4, 12) }, (_, k) => ({ id: `plank${k}`, name: `Доска ${k + 1}`, keys: ['Держи доску'] })),
  pic(c) {
    c.fillStyle = '#8b5a2b'
    c.fillRect(0, 100, 56, 80)
    c.fillRect(264, 100, 56, 80)
    for (let k = 0; k < 4; k++) box(c, 60 + k * 51, k === 2 ? 138 : 98, 47, 13, 5, '#e0b27a', 4)
    hedgehog(c, 112, 90, 0)
    hedgehog(c, 30, 92, 1)
  },
  make(io) {
    const count = io.roles.length
    const w = (RIGHT - LEFT) / count
    const planks = Array.from({ length: count }, (_, k) => ({ k, id: `plank${k}`, y: 0, power: 1, tired: 0 }))
    const stamina = 2 + w / 110
    const total = 16
    let walkers = []
    let made = 0
    let wait = 1.2
    let saved = 0
    let lost = 0
    const speed = () => clamp(135 + io.T * 1.1, 135, 210) * (count < 6 ? 0.85 : 1)
    const isUp = q => q.y > 0.7
    const grade = () => {
      const share = (total - lost) / total
      return share >= 0.87 ? 3 : share >= 0.68 ? 2 : share >= 0.4 ? 1 : 0
    }
    return {
      auto(id) {
        const q = planks.find(item => item.id === id)
        const from = LEFT + q.k * w
        return [q.tired <= 0 && walkers.some(p => !p.fall && p.x > from - speed() * 0.42 && p.x < from + w + 16)]
      },
      hud: () => ({ left: LIMIT - io.T, text: `Перешли: ${saved} из ${total}`, stars: grade() }),
      update(dt) {
        wait -= dt
        if (wait <= 0 && made < total) {
          made++
          wait = (rnd(2.2, 4.4) - Math.min(1.2, io.T * 0.02)) * (count < 6 ? 1.35 : 1)
          walkers.push({ x: 40, y: 0, v: 0, fall: false, pace: rnd(0.9, 1.12) })
          if (count > 5 && Math.random() < 0.3 && made < total) {
            made++
            walkers.push({ x: -40, y: 0, v: 0, fall: false, pace: walkers.at(-1).pace })
          }
        }
        for (const q of planks) {
          const isHeld = io.held(q.id, 0) && q.tired <= 0
          q.tired -= dt
          q.power = clamp(q.power + (isHeld ? -dt / stamina : dt / 1.6), 0, 1)
          if (q.power <= 0) {
            q.tired = 1.1
            q.power = 0.05
            io.fx.pop(LEFT + (q.k + 0.5) * w, DECK + 90, 'Устал!', RED, 34)
            snd(180, 0.2, 'sawtooth', 0.07, 90)
          }
          q.y = near(q.y, isHeld ? 1 : 0, 7 * dt)
        }
        for (const q of walkers) {
          if (q.fall) {
            q.v += 1500 * dt
            q.y += q.v * dt
            if (q.y > 330 && !q.isGone) {
              q.isGone = true
              lost++
              io.fx.pop(q.x, 800, 'Плюх!', RED, 46)
              io.fx.burst(q.x, 850, '#5cc8ff', 16, 380)
              snd(420, 0.3, 'sine', 0.12, 90)
            }
            continue
          }
          q.x += speed() * q.pace * dt
          if (q.x > LEFT + 6 && q.x < RIGHT - 6) {
            const plank = planks[clamp(Math.floor((q.x - LEFT) / w), 0, count - 1)]
            if (!isUp(plank)) q.fall = true
          }
          if (q.x > 1520) {
            q.isGone = true
            saved++
            io.fx.pop(1500, DECK - 90, '+1', GRN, 44)
            snd(620 + saved * 24, 0.14, 'triangle', 0.11)
          }
        }
        walkers = walkers.filter(q => !q.isGone)
        if (saved + lost >= total || io.T >= LIMIT) io.win(grade(), `Перешли ${saved} из ${total} ежей`)
      },
      draw(c) {
        field(c, '#bfe6d2', () => {
          c.fillStyle = '#5cb8e0'
          c.fillRect(0, 790, 1600, 110)
          for (let k = 0; k < 14; k++) line(c, k * 120 + Math.sin(io.T * 2 + k) * 16, 820 + (k % 3) * 22, k * 120 + 56 + Math.sin(io.T * 2 + k) * 16, 820 + (k % 3) * 22, 6, '#a6e0f5')
          for (const [x, width] of [
            [-10, LEFT + 10],
            [RIGHT, 1610 - RIGHT],
          ]) {
            box(c, x, DECK, width, 420, 12, '#a9713a', 7)
            box(c, x, DECK, width, 32, 10, '#6fbf4a', 7)
          }
          for (const q of planks) {
            const x = LEFT + q.k * w
            const y = DECK + (1 - q.y) * 112
            line(c, x + w / 2, y + 60, x + w / 2, 800, 16, '#8b5a2b')
            box(c, x + 4, y, w - 8, 28, 8, isUp(q) ? '#ffc81a' : '#e0b27a', 6)
            io.seat(c, q.id, x + w / 2, y + 74, Math.min(42, w * 0.34), { sleep: q.tired > 0 })
            box(c, x + w * 0.2, 764, w * 0.6, 14, 7, '#0003')
            box(c, x + w * 0.2, 764, Math.max(10, w * 0.6 * q.power), 14, 7, q.power < 0.35 ? RED : GRN)
          }
          for (const q of walkers) hedgehog(c, q.x, DECK - 6 + q.y, io.T, q.fall)
          txt(c, 'Дом', 1515, DECK - 130, 34)
          box(c, 1470, DECK - 100, 90, 100, 10, '#ff8c1a', 6)
          disc(c, 1515, DECK - 34, 24, INK)
        })
      },
    }
  },
})
