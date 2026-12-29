import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, pick, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew, near, pairRoles, teamsFor } from '../kit'

const LIMIT = 75
const ORDERS = 11
const TABLES = [170, 590, 1010, 1430]
const TIP = 0.62

const glass = (c, x, y, col) => {
  c.fillStyle = col
  c.strokeStyle = INK
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(x - 15, y - 44)
  c.lineTo(x + 15, y - 44)
  c.lineTo(x + 10, y)
  c.lineTo(x - 10, y)
  c.closePath()
  c.fill()
  c.stroke()
}

const tray = (c, x, y, a, isFull) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  if (isFull) ['#e8372f', '#ffc81a', '#9b5cff'].forEach((col, k) => glass(c, (k - 1) * 42, -7, col))
  box(c, -78, -7, 156, 14, 7, '#b9c2cf', 4)
  c.restore()
}

export const waiterGame = crew({
  id: 'waiter',
  cat: 'body',
  name: 'Официант',
  key: 'Один ходит, другой держит поднос',
  rule: 'Донесите напитки к столику, который зовёт. На разгоне и торможении поднос кренится: второй игрок его выравнивает.',
  bg: '#ffe3c2',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `walk${k}`, name: 'Ноги', keys: ['← Шагай', 'Шагай →'] }),
      k => ({ id: `tray${k}`, name: 'Поднос', keys: ['← Поднос', 'Поднос →'] }),
    ),
  pic(c) {
    c.fillStyle = '#d99a62'
    c.fillRect(0, 150, 320, 30)
    box(c, 220, 104, 84, 12, 6, '#8b5a2b', 4)
    line(c, 262, 116, 262, 150, 8, '#8b5a2b')
    line(c, 110, 90, 130, 62, 12, INK)
    tray(c, 134, 60, 0.2, true)
    disc(c, 104, 108, 28, '#ff8c1a', 5)
    line(c, 94, 134, 88, 152, 8, INK)
    line(c, 114, 134, 122, 152, 8, INK)
  },
  make(io) {
    const count = teamsFor(io.b)
    const height = 770 / count
    const size = count > 2 ? 0.82 : 1
    const crewmen = Array.from({ length: count }, (_, k) => ({ k, x: 800, v: 0, a: 0, w: 0, goal: k % 2 ? 0 : 3, stay: 0, done: 0, spills: 0, empty: 0, step: 0 }))
    const total = ORDERS * count
    const doneAll = () => crewmen.reduce((sum, m) => sum + Math.min(ORDERS, m.done), 0)
    const spillsAll = () => crewmen.reduce((sum, m) => sum + m.spills, 0)
    const stars = () => (spillsAll() <= count ? 3 : spillsAll() <= count * 3 ? 2 : 1)
    return {
      auto(id) {
        const m = crewmen[Number(id.at(-1))]
        if (id.startsWith('tray')) {
          const need = m.a + m.w * 0.35
          return Math.abs(need) < 0.05 ? 0 : -need
        }
        if (m.done >= ORDERS) return 0
        const d = TABLES[m.goal] - m.x - m.v * 0.34
        return Math.abs(d) < 30 ? 0 : d
      },
      hud: () => ({ left: LIMIT - io.T, text: `Заказы: ${doneAll()} из ${total}`, stars: stars() }),
      update(dt) {
        for (const m of crewmen) {
          if (m.done >= ORDERS) {
            m.v = near(m.v, 0, 700 * dt)
            continue
          }
          const was = m.v
          m.v = near(m.v, io.axis(`walk${m.k}`) * 330, 720 * dt)
          m.x += m.v * dt
          if (m.x < 90 || m.x > 1510) {
            m.x = clamp(m.x, 90, 1510)
            m.v = 0
          }
          m.step += Math.abs(m.v) * dt * 0.05
          if (m.empty > 0) {
            m.empty -= dt
            m.a = near(m.a, 0, 2 * dt)
            m.w = 0
            continue
          }
          const push = (m.v - was) / dt
          m.w += (m.a * 4.6 - push * 0.0036 + io.axis(`tray${m.k}`) * 4.4 + rnd(-2.6, 2.6)) * dt
          m.w *= Math.exp(-1.1 * dt)
          m.a += m.w * dt
          const y = 118 + height * (m.k + 0.3)
          if (Math.abs(m.a) > TIP) {
            m.spills++
            m.empty = 1.8
            m.w = 0
            io.fx.burst(m.x + Math.sign(m.a) * 60, y, '#9b5cff', 14)
            io.fx.pop(m.x, y - 20, 'Дзынь!', RED, 44)
            snd(1300, 0.25, 'square', 0.06, 400)
            continue
          }
          m.stay = Math.abs(m.x - TABLES[m.goal]) < 64 && Math.abs(m.v) < 90 ? m.stay + dt : 0
          if (m.stay > 0.45) {
            m.stay = 0
            m.done++
            io.fx.pop(TABLES[m.goal], y, 'Спасибо!', GRN, 38)
            snd(700 + m.done * 50, 0.16, 'triangle', 0.11)
            m.goal = pick([0, 1, 2, 3].filter(k => k !== m.goal && Math.abs(k - m.goal) < 3))
          }
        }
        if (doneAll() >= total) io.win(stars(), `Все довольны, разбито подносов: ${spillsAll()}`)
        else if (io.T >= LIMIT) io.win(doneAll() >= total * 0.85 ? 2 : doneAll() >= total * 0.55 ? 1 : 0, `Разнесли ${doneAll()} из ${total}`)
      },
      draw(c) {
        field(c, '#ffe3c2', () => {
          for (const m of crewmen) {
            const top = 110 + height * m.k
            const floor = top + height - 24
            c.fillStyle = ['#ffe3c2', '#ffd6a8', '#ffe3c2'][m.k]
            c.fillRect(0, top, 1600, height)
            c.fillStyle = '#c9824c'
            c.fillRect(0, floor, 1600, 24)
            TABLES.forEach((x, k) => {
              const isGoal = k === m.goal && m.done < ORDERS
              line(c, x + 0, floor - 56, x, floor, 12, '#8b5a2b')
              box(c, x - 74, floor - 72, 148, 18, 9, isGoal ? '#ffc81a' : '#a9713a', 5)
              if (isGoal) {
                txt(c, 'Сюда!', x, top + 34 + Math.sin(io.T * 6) * 5, 34, { col: RED, st: '#fff' })
                if (m.stay > 0) box(c, x - 60, floor - 50, 120 * Math.min(1, m.stay / 0.45), 10, 5, GRN)
              }
            })
            const y = floor - 62 * size
            for (const k of [0, 1]) line(c, m.x + k * 18 - 9, y + 20 * size, m.x + k * 18 - 9 + Math.sin(m.step + k * 3.14) * 22, floor - 4, 11, INK)
            line(c, m.x + 20, y, m.x + 34, y - 74 * size, 14, INK)
            io.seat(c, `walk${m.k}`, m.x, y, 44 * size)
            c.save()
            c.translate(m.x + 34, y - 82 * size)
            c.scale(size, size)
            if (m.empty > 0) txt(c, 'Новый поднос…', 0, -22, 24, { st: '#fff' })
            tray(c, 0, 0, m.a, m.empty <= 0)
            c.restore()
            io.seat(c, `tray${m.k}`, m.x + 78, y - 34 * size, 24 * size)
            if (Math.abs(m.a) > 0.34 && m.empty <= 0) txt(c, 'Крен!', m.x + 150, y - 90 * size, 30, { col: RED, st: '#fff' })
            box(c, 725, top + 14, 150, 44, 16, PAPER, 4)
            txt(c, `${Math.min(ORDERS, m.done)} из ${ORDERS}`, 800, top + 38, 26)
          }
        })
      },
    }
  },
})
