import { box, disc, face, line, star, txt } from '../core/draw'
import { clamp, rnd } from '../core/math'
import { boom, snd, tune } from '../core/sound'
import { INK, PAPER, RED, TAU } from '../core/theme'
import { assign, assignInOrder, labelOf, membersOf, rolesOf } from './roles'

const SWAP_PAUSE = 5
const THINK = 0.09
const LOW_TIME = 10

export const mix = (a, b, t) => a + (b - a) * t

export const near = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step))

export const teamsFor = (buttons, most = 3) => clamp(Math.floor(buttons / 4), 1, most)

export const pairRoles = (buttons, first, second, most) =>
  Array.from({ length: teamsFor(buttons, most) }, (_, k) => [first(k), second(k)]).flat()

export const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const heart = (c, x, y, r, isFull) => {
  c.beginPath()
  c.moveTo(x, y + r * 0.9)
  c.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.4, x, y - r * 0.45)
  c.bezierCurveTo(x + r * 0.8, y - r * 1.4, x + r * 1.9, y - r * 0.3, x, y + r * 0.9)
  c.closePath()
  c.fillStyle = isFull ? RED : '#0003'
  c.fill()
  c.lineWidth = r * 0.22
  c.lineJoin = 'round'
  c.strokeStyle = isFull ? '#fff' : '#0000'
  c.stroke()
}

export const robo = (c, x, y, r, isDown) => {
  line(c, x, y - r * 0.6, x, y - r * 1.05, r * 0.12, INK)
  disc(c, x, y - r * 1.1, r * 0.16, isDown ? RED : '#ffd21f', r * 0.08)
  box(c, x - r * 0.8, y - r * 0.65, r * 1.6, r * 1.25, r * 0.3, '#b9c2cf', r * 0.1)
  disc(c, x - r * 0.32, y - r * 0.1, r * 0.17, INK)
  disc(c, x + r * 0.32, y - r * 0.1, r * 0.17, INK)
  line(c, x - r * 0.3, y + r * 0.32, x + r * 0.3, y + r * 0.32, r * 0.1, INK)
}

export const effects = () => {
  let items = []
  return {
    pop(x, y, text, col = INK, size = 44) {
      items.push({ x, y, text, col, size, vx: 0, vy: -70, left: 1.1 })
    },
    burst(x, y, col = '#ffd21f', count = 10, power = 260) {
      for (let k = 0; k < count; k++) {
        const a = rnd(0, TAU)
        const v = rnd(power * 0.3, power)
        items.push({ x, y, col, size: rnd(5, 13), vx: Math.cos(a) * v, vy: Math.sin(a) * v, left: rnd(0.3, 0.7) })
      }
    },
    update(dt) {
      items = items.filter(item => {
        item.left -= dt
        item.x += item.vx * dt
        item.y += item.vy * dt
        if (!item.text) item.vy += 500 * dt
        return item.left > 0
      })
    },
    draw(c) {
      for (const item of items) {
        c.globalAlpha = clamp(item.left * 2.5, 0, 1)
        if (item.text) txt(c, item.text, item.x, item.y, item.size, { col: item.col, st: '#fff' })
        else disc(c, item.x, item.y, item.size, item.col)
      }
      c.globalAlpha = 1
    },
  }
}

const drawHud = (c, { text = '', left, hp, max, stars = 0 }) => {
  if (left != null) {
    const isLow = left < LOW_TIME
    box(c, 40, 26, 150, 58, 29, isLow ? RED : INK)
    txt(c, clock(Math.max(0, Math.ceil(left))), 115, 57, 34, { col: '#fff' })
  }
  const step = Math.min(42, 250 / (max || 1))
  for (let k = 0; k < (max ?? 0); k++) heart(c, 232 + k * step, 54, Math.min(15, step * 0.42), k < hp)
  if (text) txt(c, text, 800, 56, 40, { st: '#fff', max: 640 })
  for (let k = 0; k < 3; k++) star(c, 1440 + k * 54, 54, 21, k < stars ? '#ffd21f' : '#fff6')
}

const drawEnd = (c, { stars, note }, age) => {
  box(c, 400, 290, 800, 300, 44, PAPER, 10)
  for (let k = 0; k < 3; k++) {
    const isOn = k < stars && age > 0.25 + k * 0.3
    star(c, 620 + k * 180, 400, isOn ? 72 : 58, isOn ? '#ffd21f' : '#d9d5e4')
  }
  txt(c, note, 800, 530, 46, { max: 740 })
}

const drawSwap = (c, plan, members, left) => {
  c.fillStyle = '#1d1a26d9'
  c.fillRect(0, 0, 1600, 900)
  txt(c, 'Пересадка!', 800, 110, 96, { col: '#ffd21f' })
  txt(c, `Теперь у каждого другая работа. Едем через ${Math.ceil(left)}`, 800, 190, 34, { col: '#fff', thin: 1 })
  const columns = members.length > 6 ? 2 : 1
  const rows = Math.ceil(members.length / columns)
  const height = Math.min(110, 640 / rows)
  members.forEach((member, k) => {
    const x = columns === 1 ? 420 : 60 + Math.floor(k / rows) * 760
    const y = 250 + (k % rows) * height
    box(c, x, y, columns === 1 ? 760 : 720, height - 12, 22, PAPER)
    face(c, x + 56, y + height / 2 - 10, height * 0.34, member.p)
    txt(c, rolesOf(plan, member), x + 116, y + height * 0.3, height * 0.33, { al: 'left', max: 580 })
    const keys = [...new Set(member.slots.map(p => labelOf(plan, p)))].join('  ·  ')
    txt(c, keys, x + 116, y + height * 0.64, height * 0.27, { al: 'left', max: 580, thin: 1, col: RED })
  })
}

const share = (def, roles, members, seed, shift) =>
  def.inOrder ? assignInOrder(roles, members) : assign(roles, members, seed, shift)

export const planOf = (def, slots, seed) => {
  const members = membersOf(slots)
  const roles = def.roles(members.length, slots.length)
  return { members, roles, plan: share(def, roles, members, seed) }
}

const crewRound = (def, slots, seed = 0) => {
  const members = membersOf(slots)
  const roles = def.roles(members.length, slots.length)
  let plan = share(def, roles, members, seed)
  let round = null
  let over = null
  let age = 0
  let pause = 0
  let isSwapped = false
  let thinkLeft = 0
  const auto = new Map(roles.map(role => [role.id, role.keys.map(() => false)]))

  const slotsOf = (id, key) => {
    const found = []
    for (const [p, bind] of plan.binds) {
      if (bind?.role.id === id && (key == null || bind.key === key)) found.push(p)
    }
    return found
  }
  const isHuman = (id, key) => slotsOf(id, key).some(p => !p.bot)

  const io = {
    T: 0,
    n: members.length,
    b: slots.length,
    roles,
    fx: effects(),
    held: (id, key) => (isHuman(id, key) ? slotsOf(id, key).some(p => p.down && !p.bot) : auto.get(id)[key]),
    axis: id => (io.held(id, 1) ? 1 : 0) - (io.held(id, 0) ? 1 : 0),
    slotsOf,
    whoIs: id => slotsOf(id)[0] && members.find(member => member.slots.includes(slotsOf(id)[0])).p,
    isBusy: id => auto.get(id).some((_, key) => io.held(id, key)),
    win(stars, note) {
      if (over) return
      over = { stars: clamp(Math.round(stars), 0, 3), note }
      age = 0
      if (stars > 0) tune()
      else boom()
    },
    seat(c, id, x, y, r, o = {}) {
      const found = slotsOf(id).map(p => ({ p: members.find(member => member.slots.includes(p)).p, isDown: p.down }))
      const people = [...new Set(found.map(item => item.p))].slice(0, 2)
      if (!people.length) robo(c, x, y, r, io.isBusy(id))
      people.forEach((p, k) => {
        const isPair = people.length > 1
        const isDown = found.some(item => item.p === p && item.isDown)
        face(c, isPair ? x + (k - 0.5) * r * 1.3 : x, y, isPair ? r * 0.8 : r, p, { down: isDown, ...o })
      })
    },
  }
  round = def.make(io)

  const wishOf = id => {
    const wish = round.auto(id)
    return Array.isArray(wish) ? wish.map(Boolean) : [wish < 0, wish > 0]
  }

  const think = () => {
    for (const role of roles) {
      if (role.keys.every((_, key) => isHuman(role.id, key))) continue
      const wish = wishOf(role.id)
      role.keys.forEach((_, key) => {
        if (isHuman(role.id, key)) return
        const was = auto.get(role.id)[key]
        const isOn = wish[key] ?? false
        auto.get(role.id)[key] = isOn
        slotsOf(role.id, key).forEach(p => {
          p.down = isOn
        })
        if (isOn && !was && !over) round.press?.(role.id, key, slotsOf(role.id, key)[0])
      })
    }
  }

  const swap = () => {
    isSwapped = true
    pause = SWAP_PAUSE
    plan = share(def, roles, members, seed, 1)
    for (const keys of auto.values()) keys.fill(false)
    slots.forEach(p => {
      if (p.bot) p.down = false
    })
    snd(660, 0.18, 'square', 0.08, 990)
  }

  return {
    get over() {
      return over
    },
    label: p => labelOf(plan, p),
    hint(p) {
      const bind = plan.binds.get(p)
      return pause <= 0 && !over && Boolean(bind && wishOf(bind.role.id)[bind.key])
    },
    press(p) {
      const bind = plan.binds.get(p)
      if (bind && pause <= 0 && !over) round.press?.(bind.role.id, bind.key, p)
    },
    release(p) {
      const bind = plan.binds.get(p)
      if (bind && pause <= 0 && !over) round.release?.(bind.role.id, bind.key, p)
    },
    ai() {},
    update(dt) {
      if (over) {
        age += dt
        io.fx.update(dt)
        return
      }
      if (pause > 0) {
        pause -= dt
        return
      }
      io.T += dt
      thinkLeft -= dt
      if (thinkLeft <= 0) {
        thinkLeft = THINK
        think()
      }
      round.update(dt)
      io.fx.update(dt)
      if (def.swap && !isSwapped && !over && members.length > 1 && io.T >= def.swap) swap()
    },
    draw(c) {
      round.draw(c)
      io.fx.draw(c)
      drawHud(c, round.hud())
      if (pause > 0) drawSwap(c, plan, members, pause)
      if (over) drawEnd(c, over, age)
    },
  }
}

export const crew = def => ({ ...def, crew: true, make: (slots, seed) => crewRound(def, slots, seed) })
