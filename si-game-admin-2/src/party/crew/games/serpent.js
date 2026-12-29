import { box, disc, field, txt } from '../../core/draw'
import { pick } from '../../core/math'
import { snd } from '../../core/sound'
import { INK, RED } from '../../core/theme'
import { crew, pairRoles, teamsFor } from '../kit'

const LIMIT = 85
const COLS = 25
const ROWS = 12
const CELL = 60
const LEFT = 50
const TOP = 130
const GOAL = 12
const SKINS = [
  ['#6fbf4a', '#8fd96a'],
  ['#9b5cff', '#b98aff'],
]
const DIRS = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
]

const apple = (c, x, y, r) => {
  disc(c, x, y + r * 0.1, r, RED, r * 0.18)
  c.fillStyle = '#1f9d4d'
  c.beginPath()
  c.ellipse(x + r * 0.35, y - r * 0.95, r * 0.45, r * 0.22, -0.5, 0, Math.PI * 2)
  c.fill()
}

export const serpentGame = crew({
  id: 'serpent',
  cat: 'body',
  name: 'Змейка на двоих',
  key: 'Один влево-вправо, другой вверх-вниз',
  rule: 'Одна змейка, два поворотных: первый водит по горизонтали, второй по вертикали. Договаривайтесь, где кто сворачивает.',
  bg: '#d9edb0',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `side${k}`, name: 'Влево-вправо', keys: ['← Влево', 'Вправо →'] }),
      k => ({ id: `lift${k}`, name: 'Вверх-вниз', keys: ['↑ Вверх', '↓ Вниз'] }),
      2,
    ),
  pic(c) {
    const cells = [
      [60, 130],
      [96, 130],
      [132, 130],
      [132, 94],
      [132, 58],
      [168, 58],
      [204, 58],
    ]
    cells.forEach(([x, y], k) => box(c, x - 17, y - 17, 34, 34, 10, SKINS[0][k % 2], 4))
    disc(c, 200, 52, 5, INK)
    disc(c, 210, 52, 5, INK)
    apple(c, 268, 58, 17)
  },
  make(io) {
    const count = teamsFor(io.b, 2)
    const total = GOAL * count
    const spawn = k => {
      const y = count > 1 ? (k ? 8 : 3) : 6
      return Array.from({ length: 4 }, (_, q) => ({ x: 6 - q, y }))
    }
    const snakes = Array.from({ length: count }, (_, k) => ({ k, body: spawn(k), dir: DIRS[1], turns: [], tick: 0, safe: 1.5, grow: 0 }))
    const apples = []
    let eaten = 0
    const lives = count > 1 ? 5 : 3
    let hp = lives
    const isWall = q => q.x < 0 || q.y < 0 || q.x >= COLS || q.y >= ROWS
    const isTaken = q => snakes.some(s => s.body.some(p => p.x === q.x && p.y === q.y))
    const plant = () => {
      const free = []
      for (let x = 1; x < COLS - 1; x++) for (let y = 1; y < ROWS - 1; y++) if (!isTaken({ x, y }) && !apples.some(q => q.x === x && q.y === y)) free.push({ x, y })
      if (free.length) apples.push(pick(free))
    }
    while (apples.length < count + 1) plant()
    const step = (q, dir) => ({ x: q.x + dir.x, y: q.y + dir.y })
    const isBack = (a, b) => a.x === -b.x && a.y === -b.y
    const room = (from, most = 60) => {
      const seen = new Set([`${from.x},${from.y}`])
      const queue = [from]
      while (queue.length && seen.size < most) {
        const q = queue.shift()
        for (const dir of DIRS) {
          const next = step(q, dir)
          const key = `${next.x},${next.y}`
          if (seen.has(key) || isWall(next) || isTaken(next)) continue
          seen.add(key)
          queue.push(next)
        }
      }
      return seen.size
    }
    const wish = s => {
      const head = s.body[0]
      const goal = [...apples].sort((a, b) => Math.abs(a.x - head.x) + Math.abs(a.y - head.y) - Math.abs(b.x - head.x) - Math.abs(b.y - head.y))[0]
      const options = DIRS.filter(dir => !isBack(dir, s.dir))
        .map(dir => ({ dir, to: step(head, dir) }))
        .filter(({ to }) => !isWall(to) && !isTaken(to))
        .map(q => ({ ...q, cost: Math.abs(goal.x - q.to.x) + Math.abs(goal.y - q.to.y) + (room(q.to) < Math.min(60, s.body.length + 4) ? 100 : 0) - (q.dir === s.dir ? 0.5 : 0) }))
      return options.sort((a, b) => a.cost - b.cost)[0]?.dir ?? s.dir
    }
    const stars = () => (hp > lives * 0.7 ? 3 : hp > lives * 0.4 ? 2 : 1)
    const crash = s => {
      hp--
      const head = s.body[0]
      io.fx.pop(LEFT + head.x * CELL + 30, TOP + head.y * CELL, 'Бум!', RED, 60)
      snd(150, 0.4, 'sawtooth', 0.12, 50)
      Object.assign(s, { body: spawn(s.k), dir: DIRS[1], turns: [], safe: 1.5, grow: Math.max(0, s.body.length - 4) })
    }
    return {
      press(id, key) {
        const s = snakes[Number(id.at(-1))]
        const dir = DIRS[(id.startsWith('lift') ? 2 : 0) + key]
        const last = s.turns.at(-1) ?? s.dir
        if (s.turns.length > 2 || isBack(dir, last) || dir === last) return
        s.turns.push(dir)
        snd(key ? 380 : 320, 0.05, 'square', 0.04)
      },
      auto(id) {
        const s = snakes[Number(id.at(-1))]
        if (s.turns.length) return 0
        const dir = wish(s)
        if (dir === s.dir) return 0
        const at = DIRS.indexOf(dir)
        if (id.startsWith('side') !== at < 2) return 0
        return at % 2 ? 1 : -1
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: lives, text: `Яблоки: ${eaten} из ${total}`, stars: stars() }),
      update(dt) {
        const pace = Math.max(0.2, 0.3 - eaten * (0.005 / count))
        for (const s of snakes) {
          s.safe -= dt
          if (s.safe > 0.6) continue
          s.tick += dt
          if (s.tick < pace) continue
          s.tick -= pace
          s.dir = s.turns.shift() ?? s.dir
          const head = step(s.body[0], s.dir)
          const isHit = isWall(head) || snakes.some(q => q.body.some((p, k) => !(q === s && k === q.body.length - 1) && p.x === head.x && p.y === head.y && !(q !== s && s.safe > 0)))
          if (isHit) {
            crash(s)
            continue
          }
          s.body.unshift(head)
          const at = apples.findIndex(q => q.x === head.x && q.y === head.y)
          if (at >= 0) {
            apples.splice(at, 1)
            eaten++
            s.grow++
            plant()
            io.fx.burst(LEFT + head.x * CELL + 30, TOP + head.y * CELL + 30, RED, 10)
            snd(560 + eaten * 22, 0.12, 'triangle', 0.11)
          }
          if (s.grow > 0) s.grow--
          else s.body.pop()
        }
        if (eaten >= total) io.win(stars(), `Съели все яблоки за ${Math.round(io.T)} с`)
        else if (hp <= 0) io.win(eaten >= total * 0.7 ? 1 : 0, `Змейка врезалась, яблок ${eaten}`)
        else if (io.T >= LIMIT) io.win(eaten >= total * 0.8 ? 2 : eaten >= total * 0.5 ? 1 : 0, `Съели ${eaten} из ${total}`)
      },
      draw(c) {
        field(c, '#d9edb0', () => {
          box(c, LEFT - 8, TOP - 8, COLS * CELL + 16, ROWS * CELL + 16, 18, '#e8f5cc', 8)
          c.fillStyle = '#ddeebb'
          for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if ((x + y) % 2) c.fillRect(LEFT + x * CELL, TOP + y * CELL, CELL, CELL)
          for (const q of apples) apple(c, LEFT + q.x * CELL + 30, TOP + q.y * CELL + 32 + Math.sin(io.T * 4 + q.x) * 3, 20)
          for (const s of snakes) {
            c.globalAlpha = s.safe > 0 && Math.floor(s.safe * 8) % 2 ? 0.5 : 1
            s.body.forEach((q, k) => {
              if (k) box(c, LEFT + q.x * CELL + 4, TOP + q.y * CELL + 4, CELL - 8, CELL - 8, 18, SKINS[s.k][k % 2], 5)
            })
            const x = LEFT + s.body[0].x * CELL + 30
            const y = TOP + s.body[0].y * CELL + 30
            box(c, x - 32, y - 32, 64, 64, 22, SKINS[s.k][0], 6)
            io.seat(c, `side${s.k}`, x - 13, y + 1, 18)
            io.seat(c, `lift${s.k}`, x + 15, y + 1, 18)
            c.globalAlpha = 1
            if (s.safe > 0.6) txt(c, 'Готовы?', x + 60, y - 56, 34, { st: '#fff' })
          }
        })
      },
    }
  },
})
