import { box, disc, field, line, star, txt } from '../../core/draw'
import { clamp, mixed, pick } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 100
const COLS = 9
const ROWS = 4
const CELL = 158
const LEFT = 89
const TOP = 160
const BALL = 26
const WALL = 9
const HOLE = 40
const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

const makeMaze = () => {
  const at = (x, y) => y * COLS + x
  const open = Array.from({ length: COLS * ROWS }, () => new Set())
  const seen = new Set([0])
  const stack = [{ x: 0, y: 0 }]
  while (stack.length) {
    const q = stack.at(-1)
    const next = mixed(DIRS)
      .map(dir => ({ x: q.x + dir.x, y: q.y + dir.y }))
      .find(p => p.x >= 0 && p.y >= 0 && p.x < COLS && p.y < ROWS && !seen.has(at(p.x, p.y)))
    if (!next) {
      stack.pop()
      continue
    }
    seen.add(at(next.x, next.y))
    open[at(q.x, q.y)].add(at(next.x, next.y))
    open[at(next.x, next.y)].add(at(q.x, q.y))
    stack.push(next)
  }
  const goal = at(COLS - 1, ROWS - 1)
  const from = new Map([[goal, goal]])
  const queue = [goal]
  while (queue.length) {
    const q = queue.shift()
    for (const p of open[q]) {
      if (from.has(p)) continue
      from.set(p, q)
      queue.push(p)
    }
  }
  const path = [0]
  while (path.at(-1) !== goal) path.push(from.get(path.at(-1)))
  const ends = open.map((set, k) => k).filter(k => open[k].size === 1 && k !== 0 && k !== goal && !path.includes(k))
  return { open, goal, next: from, holes: mixed(ends).slice(0, 5), coins: mixed(path.slice(2, -1)).slice(0, 4).map(k => ({ k, got: false })) }
}

const centre = k => ({ x: LEFT + (k % COLS) * CELL + CELL / 2, y: TOP + Math.floor(k / COLS) * CELL + CELL / 2 })

const wallsOf = open => {
  const walls = []
  for (let k = 0; k < COLS * ROWS; k++) {
    const x = LEFT + (k % COLS) * CELL
    const y = TOP + Math.floor(k / COLS) * CELL
    if (k % COLS < COLS - 1 && !open[k].has(k + 1)) walls.push([x + CELL, y, x + CELL, y + CELL])
    if (k + COLS < COLS * ROWS && !open[k].has(k + COLS)) walls.push([x, y + CELL, x + CELL, y + CELL])
  }
  const r = LEFT + COLS * CELL
  const b = TOP + ROWS * CELL
  walls.push([LEFT, TOP, r, TOP], [LEFT, b, r, b], [LEFT, TOP, LEFT, b], [r, TOP, r, b])
  return walls
}

export const mazeGame = crew({
  id: 'maze',
  cat: 'thing',
  name: 'Лабиринт',
  key: 'Один наклоняет вбок, другой вперёд и назад',
  rule: 'Наклоняйте стол и катите шарик к флажку. Один отвечает за наклон влево и вправо, другой за верх и низ. В тупиках дыры.',
  bg: '#c9e3f2',
  swap: 45,
  roles: () => [
    { id: 'tiltX', name: 'Наклон вбок', keys: ['← Влево', 'Вправо →'] },
    { id: 'tiltY', name: 'Наклон вверх-вниз', keys: ['↑ Вверх', '↓ Вниз'] },
  ],
  pic(c) {
    box(c, 40, 24, 240, 132, 12, '#f2dcb4', 8)
    for (const q of [
      [120, 28, 120, 90],
      [200, 90, 200, 152],
      [120, 90, 160, 90],
    ])
      line(c, ...q, 9, '#8b5a2b')
    disc(c, 82, 60, 17, '#b9c2cf', 5)
    disc(c, 240, 60, 15, INK)
    line(c, 240, 146, 240, 104, 6, INK)
    box(c, 240, 102, 34, 20, 3, RED, 4)
  },
  make(io) {
    let maze = makeMaze()
    let walls = wallsOf(maze.open)
    let level = 1
    let coins = 0
    let falls = 0
    let sink = 0
    let tx = 0
    let ty = 0
    const start = () => ({ ...centre(0), vx: 0, vy: 0, a: 0 })
    let ball = start()
    const cellOf = q => clamp(Math.floor((q.y - TOP) / CELL), 0, ROWS - 1) * COLS + clamp(Math.floor((q.x - LEFT) / CELL), 0, COLS - 1)
    const stars = () => (io.T < 58 ? 3 : io.T < 78 ? 2 : 1)
    const wish = () => {
      const k = cellOf(ball)
      const here = centre(k)
      const next = centre(maze.next.get(k))
      const isX = next.x !== here.x
      const off = isX ? ball.y - here.y : ball.x - here.x
      const goal = k === maze.goal ? here : Math.abs(off) > 26 ? { x: isX ? ball.x : here.x, y: isX ? here.y : ball.y } : next
      return { x: (goal.x - ball.x) * 1.7 - ball.vx * 0.95, y: (goal.y - ball.y) * 1.7 - ball.vy * 0.95 }
    }
    return {
      auto(id) {
        const v = id === 'tiltX' ? wish().x - tx * 40 : wish().y - ty * 40
        return Math.abs(v) < 26 ? 0 : v
      },
      hud: () => ({ left: LIMIT - io.T, text: `Лабиринт ${level} из 2, звёздочек ${coins}`, stars: stars() }),
      update(dt) {
        tx = near(tx, io.axis('tiltX'), 5 * dt)
        ty = near(ty, io.axis('tiltY'), 5 * dt)
        if (sink > 0) {
          sink -= dt
          if (sink <= 0) ball = start()
          return
        }
        const steps = 3
        for (let n = 0; n < steps; n++) {
          const h = dt / steps
          ball.vx = (ball.vx + tx * 620 * h) * Math.exp(-0.75 * h)
          ball.vy = (ball.vy + ty * 620 * h) * Math.exp(-0.75 * h)
          ball.x += ball.vx * h
          ball.y += ball.vy * h
          for (const [x1, y1, x2, y2] of walls) {
            const px = clamp(ball.x, x1, x2)
            const py = clamp(ball.y, y1, y2)
            const d = Math.hypot(ball.x - px, ball.y - py) || 0.01
            const gap = BALL + WALL - d
            if (gap <= 0) continue
            const nx = (ball.x - px) / d
            const ny = (ball.y - py) / d
            ball.x += nx * gap
            ball.y += ny * gap
            const v = ball.vx * nx + ball.vy * ny
            if (v < 0) {
              if (v < -170) snd(240, 0.05, 'triangle', 0.05)
              ball.vx -= nx * v * 1.3
              ball.vy -= ny * v * 1.3
            }
          }
        }
        for (const q of maze.coins) {
          const p = centre(q.k)
          if (q.got || Math.hypot(p.x - ball.x, p.y - ball.y) > 54) continue
          q.got = true
          coins++
          io.fx.burst(p.x, p.y, '#ffd21f', 10)
          snd(900, 0.12, 'triangle', 0.1, 1300)
        }
        if (maze.holes.some(k => Math.hypot(centre(k).x - ball.x, centre(k).y - ball.y) < HOLE - 4)) {
          sink = 1
          falls++
          tx = 0
          ty = 0
          io.fx.pop(ball.x, ball.y - 50, 'Провалился!', RED, 44)
          snd(400, 0.5, 'sine', 0.12, 70)
          return
        }
        const goal = centre(maze.goal)
        if (Math.hypot(goal.x - ball.x, goal.y - ball.y) < 44) {
          io.fx.burst(goal.x, goal.y, '#ffd21f', 26)
          if (level === 2) {
            io.win(stars(), `Два лабиринта за ${Math.round(io.T)} с, звёздочек ${coins}`)
            return
          }
          level = 2
          maze = makeMaze()
          walls = wallsOf(maze.open)
          ball = start()
          tx = 0
          ty = 0
          snd(700, 0.3, 'triangle', 0.13, 1050)
        }
        if (io.T >= LIMIT) io.win(level === 2 ? 1 : 0, level === 2 ? 'Один прошли, второй не успели' : 'Заблудились')
      },
      draw(c) {
        field(c, '#c9e3f2', () => {
          c.save()
          c.translate(800, TOP + (ROWS * CELL) / 2)
          c.transform(1 - Math.abs(tx) * 0.012, 0, 0, 1 - Math.abs(ty) * 0.02, tx * 9, ty * 9)
          c.translate(-800, -(TOP + (ROWS * CELL) / 2))
          box(c, LEFT - 22, TOP - 22, COLS * CELL + 44, ROWS * CELL + 44, 24, '#a9713a', 8)
          box(c, LEFT, TOP, COLS * CELL, ROWS * CELL, 4, '#f2dcb4')
          const goal = centre(maze.goal)
          box(c, goal.x - 60, goal.y - 60, 120, 120, 20, '#9ad42a66')
          for (const k of maze.holes) {
            const q = centre(k)
            disc(c, q.x, q.y, HOLE + 5, '#c9a56b')
            disc(c, q.x, q.y, HOLE, INK)
          }
          for (const q of maze.coins) if (!q.got) star(c, centre(q.k).x, centre(q.k).y, 21)
          c.lineCap = 'round'
          for (const w of walls) line(c, w[0], w[1] + 7, w[2], w[3] + 7, WALL * 2, '#0002')
          for (const w of walls) line(c, ...w, WALL * 2, '#8b5a2b')
          line(c, goal.x, goal.y + 34, goal.x, goal.y - 46, 8, INK)
          box(c, goal.x, goal.y - 48, 54, 34, 4, RED, 5)
          const r = BALL * (sink > 0 ? Math.max(0.05, sink) : 1)
          disc(c, ball.x + tx * 8, ball.y + 8 + ty * 6, r, '#0003')
          disc(c, ball.x, ball.y, r, '#b9c2cf', 5)
          disc(c, ball.x - r * 0.3, ball.y - r * 0.35, r * 0.25, '#fff')
          c.restore()
          box(c, 300, 818, 1000, 66, 33, PAPER, 5)
          io.seat(c, 'tiltX', 350, 850, 25)
          txt(c, `Вбок ${tx < -0.2 ? '←' : tx > 0.2 ? '→' : '·'}`, 490, 852, 32, { col: Math.abs(tx) > 0.2 ? GRN : INK })
          io.seat(c, 'tiltY', 1040, 850, 25)
          txt(c, `Вперёд ${ty < -0.2 ? '↑' : ty > 0.2 ? '↓' : '·'}`, 1190, 852, 32, { col: Math.abs(ty) > 0.2 ? GRN : INK })
          txt(c, `Падений: ${falls}`, 800, 852, 30, { thin: 1 })
        })
      },
    }
  },
})
