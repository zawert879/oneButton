import { box, disc, field, line, txt } from '../../core/draw'
import { clamp } from '../../core/math'
import { snd } from '../../core/sound'
import { INK, PAPER, PI, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 100
const GOAL = 6
const SIZE = 88
const RAIL = 130
const DOCK = 770
const SPOTS = [170, 300, 430]
const COLORS = ['#ff8c1a', '#3b6cff', '#1f9d4d', '#9b5cff', '#ff7ac2', '#17b8a6']

const crate = (c, x, y, a, col) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  box(c, -SIZE / 2, -SIZE / 2, SIZE, SIZE, 10, col, 6)
  line(c, -SIZE * 0.32, -SIZE * 0.32, SIZE * 0.32, SIZE * 0.32, 6, '#0003')
  line(c, SIZE * 0.32, -SIZE * 0.32, -SIZE * 0.32, SIZE * 0.32, 6, '#0003')
  c.restore()
}

const boat = (c, x, y) => {
  c.fillStyle = RED
  c.strokeStyle = INK
  c.lineWidth = 7
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(x - 330, y)
  c.lineTo(x + 330, y)
  c.lineTo(x + 270, y + 130)
  c.lineTo(x - 250, y + 130)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#fff'
  c.fillRect(x - 305, y + 26, 610, 18)
}

export const craneGame = crew({
  id: 'crane',
  cat: 'ride',
  name: 'Кран',
  key: 'Один водит стрелу, другой поднимает трос',
  rule: 'Переставьте шесть ящиков на корабль. Груз качается, корабль тоже. Бросите с высоты, ящик разобьётся.',
  bg: '#a8dcf5',
  swap: 34,
  roles: () => [
    { id: 'boom', name: 'Стрела', keys: ['← Влево', 'Вправо →'] },
    { id: 'rope', name: 'Трос', keys: ['↑ Поднять', '↓ Опустить'] },
    { id: 'hook', name: 'Крюк', keys: ['Взять', 'Отпустить'], extra: true },
  ],
  pic(c) {
    c.fillStyle = '#3f8fd0'
    c.fillRect(0, 140, 320, 40)
    box(c, 0, 20, 320, 14, 0, '#ffc81a', 4)
    line(c, 200, 34, 188, 80, 4, INK)
    c.save()
    c.scale(0.5, 0.5)
    crate(c, 372, 200, 0.12, COLORS[0])
    boat(c, 420, 260)
    c.restore()
  },
  make(io) {
    let x = 700
    let v = 0
    let rope = 220
    let a = 0
    let w = 0
    let cargo = null
    let falling = []
    const ship = { x: 1120, y: 640, stack: [] }
    const docks = SPOTS.map((spot, k) => ({ x: spot, col: COLORS[k], wait: 0 }))
    let done = 0
    let lost = 0
    let next = 3
    const tip = () => ({ x: x + Math.sin(a) * rope, y: RAIL + Math.cos(a) * rope })
    const topAt = px => {
      const below = ship.stack.filter(q => Math.abs(q.dx + ship.x - px) < SIZE * 0.8)
      return ship.y - SIZE * below.length
    }
    const isDeck = px => Math.abs(px - ship.x) < 290
    const starsNow = () => (done >= GOAL ? 3 : done >= 4 ? 2 : done >= 2 ? 1 : 0)
    const spare = () => docks.find(q => q.wait <= 0)
    const place = () => {
      const free = [-220, -110, 0, 110, 220].map(dx => ({ dx, high: ship.stack.filter(q => Math.abs(q.dx - dx) < SIZE * 0.8).length }))
      return ship.x + free.sort((p, q) => p.high - q.high || Math.abs(p.dx) - Math.abs(q.dx))[0].dx
    }
    return {
      press(id, key) {
        if (id !== 'hook') return
        const t = tip()
        if (key === 0 && !cargo) {
          const q = docks.find(d => d.wait <= 0 && Math.abs(d.x - t.x) < 56 && Math.abs(DOCK - SIZE - t.y) < 60)
          if (!q) {
            snd(180, 0.08, 'square', 0.04)
            return
          }
          cargo = { col: q.col }
          q.wait = 2.2
          q.col = COLORS[next++ % COLORS.length]
          snd(520, 0.12, 'triangle', 0.1)
        } else if (key === 1 && cargo) {
          falling.push({ x: t.x, y: t.y + SIZE / 2 + 12, vx: v + Math.cos(a) * w * rope, vy: 0, col: cargo.col, from: t.y })
          cargo = null
          snd(300, 0.1, 'triangle', 0.08, 200)
        }
      },
      auto(id) {
        const t = tip()
        const aim = cargo ? place() : (spare() ?? docks[0]).x
        const off = aim - x
        const isCalm = Math.abs(t.x - aim) < 26 && Math.abs(w) < 0.35
        if (id === 'boom') {
          const need = off - v * 0.42
          return Math.abs(need) < 9 ? 0 : need
        }
        if (id === 'rope') {
          const low = cargo ? topAt(aim) - SIZE - 34 - RAIL : DOCK - SIZE - RAIL - 8
          const goal = Math.abs(off) < 60 && Math.abs(t.x - aim) < 60 ? low : cargo ? 170 : 420
          return Math.abs(goal - rope) < 8 ? 0 : goal - rope
        }
        return cargo ? [false, isCalm && isDeck(t.x) && topAt(t.x) - (t.y + SIZE + 12) < 48] : [Math.abs(t.x - aim) < 44 && Math.abs(DOCK - SIZE - t.y) < 46, false]
      },
      hud: () => ({ left: LIMIT - io.T, text: `На борту ${done} из ${GOAL}`, stars: starsNow() }),
      update(dt) {
        ship.x = 1120 + Math.sin(io.T * 0.33) * 46
        ship.y = 640 + Math.sin(io.T * 1.15) * 15
        const was = v
        v = near(v, io.axis('boom') * 390, 620 * dt)
        x += v * dt
        if (x < 130 || x > 1470) {
          x = clamp(x, 130, 1470)
          v = 0
        }
        const push = (v - was) / dt
        rope = clamp(rope + io.axis('rope') * 330 * dt, 110, 600)
        w += (-(1000 / rope) * Math.sin(a) - (push / rope) * Math.cos(a) * 0.55) * dt
        w *= Math.exp(-1.1 * dt)
        a = clamp(a + w * dt, -1.1, 1.1)
        for (const q of docks) q.wait -= dt
        falling = falling.filter(q => {
          q.vy += 1500 * dt
          q.x += q.vx * dt
          q.y += q.vy * dt
          const top = topAt(q.x)
          if (isDeck(q.x) && q.y + SIZE / 2 >= top) {
            if (q.vy > 620) {
              lost++
              io.fx.burst(q.x, top, q.col, 22, 380)
              io.fx.pop(q.x, top - 60, 'Хрусь!', RED, 50)
              snd(110, 0.3, 'sawtooth', 0.14, 40)
            } else {
              const level = Math.round((ship.y - top) / SIZE)
              ship.stack.push({ dx: q.x - ship.x, level, col: q.col })
              done++
              io.fx.pop(q.x, top - 80, `${done}`, '#1fa34d', 60)
              snd(500 + done * 50, 0.15, 'triangle', 0.12)
            }
            return false
          }
          if (q.y > (q.x < 560 ? DOCK - 30 : 830)) {
            lost++
            io.fx.burst(q.x, q.x < 560 ? DOCK : 820, q.x < 560 ? q.col : '#fff', 20, 380)
            io.fx.pop(q.x, 720, q.x < 560 ? 'Хрусь!' : 'Бултых!', RED, 50)
            snd(140, 0.35, 'sine', 0.14, 60)
            return false
          }
          return true
        })
        if (done >= GOAL) io.win(3, `Погрузка за ${Math.round(io.T)} с, потеряно ${lost}`)
        else if (io.T >= LIMIT) io.win(starsNow(), `Погрузили ${done} из ${GOAL}`)
      },
      draw(c) {
        field(c, '#a8dcf5', () => {
          disc(c, 1380, 220, 60, '#ffe88a')
          boat(c, ship.x, ship.y)
          for (const q of ship.stack) crate(c, ship.x + q.dx, ship.y - SIZE * (q.level + 0.5), 0, q.col)
          c.fillStyle = '#3f8fd0'
          c.beginPath()
          c.moveTo(540, 900)
          for (let k = 540; k <= 1600; k += 40) c.lineTo(k, 755 + Math.sin(k / 60 + io.T * 2) * 10)
          c.lineTo(1600, 900)
          c.fill()
          box(c, 0, DOCK, 560, 160, 0, '#8d879c', 6)
          for (const q of docks) if (q.wait <= 0) crate(c, q.x, DOCK - SIZE / 2, 0, q.col)
          box(c, 40, RAIL - 34, 1520, 26, 8, '#ffc81a', 5)
          const t = tip()
          line(c, x, RAIL, t.x, t.y, 6, INK)
          box(c, x - 72, RAIL - 50, 144, 62, 18, PAPER, 6)
          io.seat(c, 'boom', x - 32, RAIL - 20, 23)
          io.seat(c, 'rope', x + 32, RAIL - 20, 23)
          if (cargo) crate(c, t.x + Math.sin(a) * (SIZE / 2 + 12), t.y + Math.cos(a) * (SIZE / 2 + 12), -a, cargo.col)
          c.strokeStyle = INK
          c.lineWidth = 8
          c.beginPath()
          c.arc(t.x, t.y + 8, 14, -PI / 2, PI * 0.8)
          c.stroke()
          for (const q of falling) crate(c, q.x, q.y, 0, q.col)
          if (cargo && isDeck(t.x)) {
            c.fillStyle = '#1d1a2633'
            c.fillRect(t.x - SIZE / 2, topAt(t.x) - 8, SIZE, 8)
          }
          io.seat(c, 'hook', 110, 200, 36)
          txt(c, cargo ? 'Отпустить' : 'Взять', 110, 262, 26, { st: '#fff' })
        })
      },
    }
  },
})
