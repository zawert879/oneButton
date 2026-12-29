import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, mixed } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew } from '../kit'

const LIMIT = 75
const FOODS = [
  { name: 'Булка', col: '#e0a04a', h: 30 },
  { name: 'Котлета', col: '#7a4a2b', h: 26 },
  { name: 'Сыр', col: '#ffd21f', h: 14 },
  { name: 'Салат', col: '#7ac943', h: 18 },
  { name: 'Помидор', col: '#e8372f', h: 18 },
  { name: 'Лук', col: '#d9a8e8', h: 14 },
  { name: 'Огурец', col: '#3f9d57', h: 16 },
  { name: 'Яйцо', col: '#fff6d8', h: 18 },
  { name: 'Бекон', col: '#ff7a6a', h: 14 },
  { name: 'Соус', col: '#c22a4a', h: 12 },
  { name: 'Грибы', col: '#c9b08a', h: 18 },
  { name: 'Перец', col: '#ff8c1a', h: 16 },
]
const SHIRTS = ['#3b6cff', '#9b5cff', '#1f9d4d', '#e8372f']
const SKINS = ['#ffe0b8', '#e0a878', '#b98a5e', '#9ad42a', '#5cc8ff']

const slice = (c, x, y, w, kind, isTop) => {
  const { col, h } = FOODS[kind]
  if (kind === 0) {
    c.fillStyle = col
    c.strokeStyle = INK
    c.lineWidth = 5
    c.beginPath()
    c.roundRect(x - w / 2, y - h, w, h, isTop ? [h, h, 6, 6] : [6, 6, h * 0.6, h * 0.6])
    c.fill()
    c.stroke()
    if (isTop) for (const k of [-0.25, 0, 0.25]) disc(c, x + k * w, y - h * 0.62, 3, PAPER)
  } else box(c, x - w / 2 - (kind === 3 ? 8 : 0), y - h, w + (kind === 3 ? 16 : 0), h, h / 2, col, 4)
  return h
}

const stack = (c, x, y, w, items, isClosed) => {
  let to = y
  items.forEach((kind, k) => {
    to -= slice(c, x, to, w, kind, isClosed && k === items.length - 1 && k > 0) - 3
  })
  return to
}

export const burgerGame = crew({
  id: 'burger',
  cat: 'thing',
  name: 'Бургерная',
  key: 'У каждого свои продукты',
  rule: 'Собирайте бургер по заказу снизу вверх. Твой продукт следующий: жми. Влез не вовремя, и всё на пол.',
  bg: '#ffd9b0',
  roles(n, b) {
    const kinds = clamp(b, 4, 12)
    return Array.from({ length: Math.ceil(kinds / 2) }, (_, k) => {
      const pair = [k, k + Math.ceil(kinds / 2)].filter(q => q < kinds)
      return { id: `cook${k}`, name: pair.map(q => FOODS[q].name).join(' и '), keys: pair.map(q => FOODS[q].name), kinds: pair }
    })
  },
  pic(c) {
    stack(c, 160, 160, 150, [0, 1, 2, 3, 4, 0], true)
    disc(c, 272, 66, 26, '#ff8c1a', 5)
    disc(c, 48, 66, 26, '#5cc8ff', 5)
  },
  make(io) {
    const kinds = io.roles.flatMap(role => role.kinds)
    const inner = kinds.filter(k => k !== 0)
    const goal = 16
    let done = 0
    let angry = 0
    let wrong = 0
    let pile = []
    let flash = 0
    let leaving = null
    let last = -9
    let seen = 0
    const order = () => {
      const size = clamp(3 + Math.floor(done / 4), 3, 6)
      return [0, ...mixed([...inner, ...inner]).slice(0, size), 0]
    }
    const guest = () => {
      const items = order()
      const time = 5 + items.length * 1.5
      seen++
      return { items, time, left: time, skin: SKINS[seen % 5], shirt: SHIRTS[seen % 4], x: 1700 }
    }
    let guests = [guest(), guest(), guest()]
    const need = () => guests[0].items[pile.length]
    const roleOf = kind => io.roles.find(role => role.kinds.includes(kind))
    const grade = () => (done >= goal ? 3 : done >= 11 ? 2 : done >= 6 ? 1 : 0)
    const nextGuest = isHappy => {
      leaving = { ...guests[0], isHappy, age: 0, pile }
      guests = [...guests.slice(1), guest()]
      pile = []
    }
    return {
      press(id, key) {
        const kind = io.roles.find(role => role.id === id).kinds[key]
        if (flash > 0 || kind == null) return
        if (kind === need()) {
          pile.push(kind)
          last = io.T
          snd(360 + pile.length * 70, 0.08, 'triangle', 0.1)
          if (pile.length < guests[0].items.length) return
          done++
          io.fx.pop(800, 560, 'Готово!', GRN, 60)
          io.fx.burst(800, 520, '#ffd21f', 18)
          snd(880, 0.25, 'triangle', 0.13, 1250)
          nextGuest(true)
          return
        }
        if (io.T - last < 0.25) return
        wrong++
        flash = 0.7
        io.fx.pop(800, 380, `Не ${FOODS[kind].name.toLowerCase()}!`, RED, 54)
        pile.forEach(item => io.fx.burst(800, 620, FOODS[item].col, 5))
        snd(180, 0.3, 'sawtooth', 0.1, 70)
        pile = []
      },
      auto(id) {
        const role = io.roles.find(item => item.id === id)
        return role.kinds.map(kind => kind === need() && io.T - last > 0.3 && flash <= 0)
      },
      hud: () => ({ left: LIMIT - io.T, text: `Бургеров: ${done} из ${goal}`, stars: grade() }),
      update(dt) {
        flash -= dt
        guests[0].left -= dt
        guests.forEach((q, k) => {
          q.x += (430 - k * 160 - q.x) * Math.min(1, dt * 6)
        })
        if (leaving) leaving.age += dt
        if (guests[0].left <= 0) {
          angry++
          io.fx.pop(430, 300, 'Надоело ждать!', RED, 44)
          snd(220, 0.35, 'sawtooth', 0.09, 110)
          nextGuest(false)
        }
        if (done >= goal) io.win(3, `Все бургеры готовы за ${Math.round(io.T)} с, ошибок ${wrong}`)
        else if (io.T >= LIMIT) io.win(grade(), `Бургеров ${done}, не дождались ${angry}`)
      },
      draw(c) {
        field(c, '#ffd9b0', () => {
          for (let k = 0; k < 16; k++) {
            c.fillStyle = k % 2 ? '#fff' : RED
            c.beginPath()
            c.roundRect(k * 100, 92, 100, 54, [0, 0, 26, 26])
            c.fill()
          }
          ;[...guests].reverse().forEach(q => {
            const isFirst = q === guests[0]
            const r = isFirst ? 82 : 62
            box(c, q.x - r * 0.9, 520, r * 1.8, 220, 40, q.shirt, 6)
            disc(c, q.x, 470, r, q.skin, 6)
            const mood = q.left / q.time
            for (const k of [-1, 1]) disc(c, q.x + k * r * 0.34, 456, 8, INK)
            c.strokeStyle = INK
            c.lineWidth = 6
            c.beginPath()
            if (mood > 0.4) c.arc(q.x, 484, r * 0.34, 0.2, Math.PI - 0.2)
            else c.arc(q.x, 524, r * 0.34, Math.PI + 0.3, -0.3)
            c.stroke()
          })
          const first = guests[0]
          box(c, 60, 166, 600, 36, 18, PAPER, 5)
          box(c, 66, 172, Math.max(24, 588 * clamp(first.left / first.time, 0, 1)), 24, 12, first.left < 4 ? RED : GRN)
          if (leaving && leaving.age < 0.7 && leaving.isHappy) stack(c, 800 - leaving.age * 900, 690 - leaving.age * 260, 220, leaving.items, true)
          box(c, 1120, 150, 440, 540, 30, PAPER, 7)
          txt(c, 'Заказ', 1340, 192, 44)
          first.items.forEach((kind, k) => {
            const y = 650 - k * 56
            const isNow = k === pile.length
            const isDone = k < pile.length
            if (isNow) box(c, 1138, y - 33, 404, 52, 18, '#ffe9a8', 4)
            c.globalAlpha = isDone ? 0.35 : 1
            slice(c, 1206, y + 6, 100, kind, k > 0 && k === first.items.length - 1)
            txt(c, FOODS[kind].name, 1282, y - 6, 34, { al: 'left' })
            c.globalAlpha = 1
            if (isDone) txt(c, '✓', 1512, y - 6, 40, { col: GRN })
          })
          c.fillStyle = '#a9713a'
          c.fillRect(0, 700, 1600, 200)
          c.fillStyle = '#8b5a2b'
          c.fillRect(0, 700, 1600, 14)
          box(c, 660, 690, 280, 18, 9, '#fff', 5)
          stack(c, 800, 692, 220, pile, false)
          const list = io.roles.flatMap(role => role.kinds.map((kind, key) => ({ role, kind, key }))).sort((a, b) => a.kind - b.kind)
          const w = Math.min(190, 1560 / list.length)
          list.forEach(({ role, kind, key }, k) => {
            const x = 800 + (k - (list.length - 1) / 2) * w
            const isNow = kind === need()
            box(c, x - w * 0.46, 738, w * 0.92, 146, 18, io.held(role.id, key) ? '#ffe9a8' : PAPER, isNow ? 8 : 4)
            slice(c, x, 790, w * 0.62, kind, false)
            txt(c, FOODS[kind].name, x, 818, Math.min(26, w * 0.17), { max: w * 0.84 })
            io.seat(c, role.id, x, 852, 18)
          })
          line(c, 0, 898, 1600, 898, 4, INK)
          const who = io.whoIs(roleOf(need()).id)
          if (who && flash <= 0) txt(c, `${FOODS[need()].name}!`, 800, 250, 54, { st: '#fff' })
        })
      },
    }
  },
})
