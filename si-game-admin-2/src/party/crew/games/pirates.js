import { arrow, box, disc, field, line, ring, txt } from '../../core/draw'
import { clamp, rnd, turn } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { INK, PI, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 100
const CHESTS = 8
const HP = 8
const RELOAD = 1.3
const RANGE = 400

const vessel = (c, x, y, a, sail, col, cloth, draw) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.fillStyle = col
  c.strokeStyle = INK
  c.lineWidth = 6
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-70, -32)
  c.lineTo(34, -34)
  c.quadraticCurveTo(76, -20, 92, 0)
  c.quadraticCurveTo(76, 20, 34, 34)
  c.lineTo(-70, 32)
  c.closePath()
  c.fill()
  c.stroke()
  for (const k of [-36, 0, 36]) for (const q of [-1, 1]) box(c, k - 6, q * 38 - 6, 12, 12, 3, INK)
  box(c, -4, -46, 10 + sail * 26, 92, 12, cloth, 5)
  draw?.()
  c.restore()
}

const chest = (c, x, y, r) => {
  box(c, x - r, y - r * 0.3, r * 2, r * 1.1, r * 0.2, '#b9722e', r * 0.14)
  box(c, x - r * 1.05, y - r * 0.8, r * 2.1, r * 0.7, r * 0.3, '#ffd21f', r * 0.14)
  disc(c, x, y, r * 0.2, INK)
}

export const piratesGame = crew({
  id: 'pirates',
  cat: 'ride',
  name: 'Пираты',
  key: 'Штурвал, паруса, пушки и ремонт',
  rule: 'Соберите восемь сундуков. Пушки бьют только вбок, у каждого борта своя кнопка. Пробоины надо латать на ходу.',
  bg: '#4aa8d8',
  swap: 38,
  roles: () => [
    { id: 'helm', name: 'Штурвал', keys: ['↺ Влево', 'Вправо ↻'] },
    { id: 'guns', name: 'Пушки', keys: ['Левый борт', 'Правый борт'] },
    { id: 'sails', name: 'Паруса', keys: ['Спустить', 'Поднять'] },
    { id: 'fix', name: 'Ремонт', keys: ['Латай!'] },
  ],
  pic(c) {
    c.save()
    c.scale(0.9, 0.9)
    vessel(c, 130, 110, -0.3, 1, '#b9722e', '#fff')
    vessel(c, 290, 54, 2.8, 0.7, '#4b465c', '#e8372f')
    chest(c, 300, 160, 20)
    c.restore()
  },
  make(io) {
    const ship = { x: 250, y: 700, a: -0.6, v: 60 }
    const isles = [
      [560, 430, 90],
      [1010, 620, 84],
      [1200, 350, 76],
    ].map(([x, y, r]) => ({ x: x + rnd(-50, 50), y: y + rnd(-20, 20), r }))
    const spots = [
      [860, 230],
      [1430, 480],
      [700, 760],
      [230, 260],
      [1380, 780],
      [800, 440],
      [1440, 180],
    ]
    let order = spots.map((_, k) => k).sort(() => Math.random() - 0.5)
    const foes = Array.from({ length: io.n > 5 ? 3 : 2 }, (_, k) => ({ x: 1100 + k * 160, y: 180 + k * 260, a: PI, hp: 2, wait: 3 + k, back: 0 }))
    let balls = []
    let sail = 0.7
    let hp = HP
    let taken = 0
    let sunk = 0
    let grace = 0
    let aground = 0
    const load = [0, 0]
    const goal = () => ({ x: spots[order[taken % order.length]][0], y: spots[order[taken % order.length]][1] })
    const stars = () => (hp >= 5 ? 3 : hp >= 2.5 ? 2 : 1)
    const hurt = (x, y, text) => {
      if (grace > 0) return
      grace = 1.4
      hp = Math.max(0, hp - 1)
      io.fx.burst(x, y, '#ff8c1a', 16)
      io.fx.pop(ship.x, ship.y - 80, text, RED, 40)
      boom()
    }
    const side = (from, to) => turn(from.a, Math.atan2(to.y - from.y, to.x - from.x))
    const fire = (from, d, isOwn) => {
      for (const q of [-36, 0, 36]) {
        const a = from.a + (d * PI) / 2
        balls.push({ x: from.x + Math.cos(from.a) * q + Math.cos(a) * 44, y: from.y + Math.sin(from.a) * q + Math.sin(a) * 44, a, far: 0, isOwn, v: isOwn ? 560 : 330 })
      }
      snd(isOwn ? 130 : 190, 0.25, 'sawtooth', isOwn ? 0.14 : 0.06, 50)
    }
    const steer = (from, to) => {
      let a = Math.atan2(to.y - from.y, to.x - from.x)
      for (const q of isles) {
        const far = Math.hypot(q.x - from.x, q.y - from.y)
        const off = turn(a, Math.atan2(q.y - from.y, q.x - from.x))
        if (far < q.r + 230 && far < Math.hypot(to.x - from.x, to.y - from.y) + q.r && Math.abs(off) < Math.asin(Math.min(1, (q.r + 85) / far))) a += (off > 0 ? -1 : 1) * (Math.asin(Math.min(1, (q.r + 95) / far)) - Math.abs(off))
      }
      return turn(from.a, a)
    }
    const aliveFoes = () => foes.filter(q => q.hp > 0)
    return {
      press(id, key) {
        if (id === 'fix' && hp < HP) {
          hp = Math.min(HP, hp + 0.16)
          snd(420, 0.05, 'square', 0.05)
        }
        if (id === 'guns' && load[key] <= 0) {
          load[key] = RELOAD
          fire(ship, key ? 1 : -1, true)
        }
      },
      auto(id) {
        if (id === 'helm') {
          const d = steer(ship, goal())
          return Math.abs(d) < 0.06 ? 0 : d
        }
        if (id === 'sails') {
          const isSharp = Math.abs(steer(ship, goal())) > 0.9
          return isSharp ? (sail > 0.25 ? -1 : 0) : sail < 1 ? 1 : 0
        }
        if (id === 'fix') return [hp < HP && Math.floor(io.T * 5.5) % 2 === 0]
        return [-1, 1].map((d, key) => load[key] <= 0 && aliveFoes().some(q => Math.hypot(q.x - ship.x, q.y - ship.y) < RANGE - 40 && Math.abs(side(ship, q) - (d * PI) / 2) < 0.3))
      },
      hud: () => ({ left: LIMIT - io.T, hp: Math.ceil(hp - 0.01), max: HP, text: `Сундуки: ${taken} из ${CHESTS}`, stars: stars() }),
      update(dt) {
        grace -= dt
        aground -= dt
        load[0] -= dt
        load[1] -= dt
        sail = clamp(sail + io.axis('sails') * 0.8 * dt, 0, 1)
        ship.v = near(ship.v, 40 + sail * 140, 160 * dt)
        ship.a += io.axis('helm') * 1.65 * dt
        for (const q of [ship, ...aliveFoes()]) {
          const v = q === ship ? ship.v : 95
          q.x = clamp(q.x + Math.cos(q.a) * v * dt, 90, 1510)
          q.y = clamp(q.y + Math.sin(q.a) * v * dt, 170, 820)
          for (const isle of isles) {
            const far = Math.hypot(q.x - isle.x, q.y - isle.y) || 1
            const gap = isle.r + 46 - far
            if (gap <= 0) continue
            q.x += ((q.x - isle.x) / far) * gap
            q.y += ((q.y - isle.y) / far) * gap
            if (q !== ship) continue
            if (aground <= 0) hurt(q.x, q.y, 'Мель!')
            aground = 1
            ship.v = Math.min(ship.v, 70)
          }
        }
        for (const q of foes) {
          if (q.hp <= 0) {
            q.back -= dt
            if (q.back <= 0) Object.assign(q, { x: ship.x > 800 ? 100 : 1500, y: rnd(200, 800), hp: 2, wait: 3 })
            continue
          }
          const far = Math.hypot(ship.x - q.x, ship.y - q.y)
          const want = far > 260 ? steer(q, ship) : turn(q.a, Math.atan2(ship.y - q.y, ship.x - q.x) + PI / 2)
          q.a += clamp(want, -0.9 * dt, 0.9 * dt)
          q.wait -= dt
          const s = side(q, ship)
          if (q.wait <= 0 && far < 330 && Math.abs(Math.abs(s) - PI / 2) < 0.4) {
            q.wait = rnd(6, 9)
            fire(q, Math.sign(s), false)
          }
        }
        balls = balls.filter(b => {
          b.x += Math.cos(b.a) * b.v * dt
          b.y += Math.sin(b.a) * b.v * dt
          b.far += b.v * dt
          if (b.far > RANGE || isles.some(q => Math.hypot(q.x - b.x, q.y - b.y) < q.r)) return false
          if (!b.isOwn) {
            if (Math.hypot(ship.x - b.x, ship.y - b.y) > 48) return true
            hurt(b.x, b.y, 'Попали!')
            return false
          }
          const q = aliveFoes().find(p => Math.hypot(p.x - b.x, p.y - b.y) < 56)
          if (!q) return true
          q.hp--
          io.fx.burst(b.x, b.y, '#ff8c1a', 10)
          if (q.hp <= 0) {
            q.back = 14
            sunk++
            io.fx.burst(q.x, q.y, '#fff', 26, 400)
            io.fx.pop(q.x, q.y - 40, 'Потопили!', '#1fa34d', 44)
            boom()
          }
          return false
        })
        const next = goal()
        if (Math.hypot(next.x - ship.x, next.y - ship.y) < 92) {
          taken++
          io.fx.burst(next.x, next.y, '#ffd21f', 20)
          snd(660 + taken * 60, 0.2, 'triangle', 0.13)
          if (taken === order.length) order = order.reverse()
        }
        if (taken >= CHESTS) io.win(stars(), `Все сундуки за ${Math.round(io.T)} с, потоплено: ${sunk}`)
        else if (hp <= 0) io.win(0, `Корабль утонул, сундуков ${taken}`)
        else if (io.T >= LIMIT) io.win(taken >= CHESTS - 3 ? 1 : 0, `Собрали ${taken} из ${CHESTS}`)
      },
      draw(c) {
        field(c, '#4aa8d8', () => {
          for (let k = 0; k < 46; k++) {
            const x = (k * 379) % 1600
            const y = 110 + ((k * 211) % 780)
            line(c, x, y + Math.sin(io.T * 2 + k) * 4, x + 34, y + Math.sin(io.T * 2 + k) * 4, 5, '#6fc0e6')
          }
          for (const q of isles) {
            disc(c, q.x, q.y, q.r + 12, '#8fd4ee')
            disc(c, q.x, q.y, q.r, '#f0d9a0', 5)
            disc(c, q.x - 8, q.y + 4, q.r * 0.62, '#6fbf4a')
            line(c, q.x, q.y + 24, q.x + 14, q.y - 34, 10, '#8b5a2b')
            for (let k = 0; k < 5; k++) line(c, q.x + 14, q.y - 34, q.x + 14 + Math.cos(k * 1.26) * 38, q.y - 34 + Math.sin(k * 1.26) * 26, 10, '#1f8a4d')
          }
          const next = goal()
          chest(c, next.x, next.y + Math.sin(io.T * 3) * 6, 30)
          ring(c, next.x, next.y, 60, (io.T * 0.6) % 1, '#ffc81a')
          for (const q of aliveFoes()) vessel(c, q.x, q.y, q.a, 0.8, '#4b465c', '#e8372f')
          for (const b of balls) disc(c, b.x, b.y, 9, b.isOwn ? INK : RED, 3)
          c.globalAlpha = grace > 0 && Math.floor(grace * 12) % 2 ? 0.5 : 1
          vessel(c, ship.x, ship.y, ship.a, sail, '#b9722e', '#fff')
          c.globalAlpha = 1
          io.seat(c, 'helm', ship.x - Math.cos(ship.a) * 34, ship.y - Math.sin(ship.a) * 34, 26)
          arrow(c, ship.x, ship.y, Math.atan2(next.y - ship.y, next.x - ship.x), '#ffc81a', 96)
          ;[-1, 1].forEach((d, key) => {
            const a = ship.a + (d * PI) / 2
            ring(c, ship.x + Math.cos(a) * 74, ship.y + Math.sin(a) * 74, 12, clamp(1 - load[key] / RELOAD, 0.01, 1), '#1fa34d')
          })
          box(c, 40, 790, 330, 86, 24, '#fffdf5', 5)
          ;['guns', 'sails', 'fix'].forEach((id, k) => {
            io.seat(c, id, 92 + k * 112, 824, 26)
            txt(c, ['Пушки', 'Паруса', 'Ремонт'][k], 92 + k * 112, 862, 17, { thin: 1 })
          })
        })
      },
    }
  },
})
