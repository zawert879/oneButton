import { box, disc, field, line, ring, txt } from '../../core/draw'
import { clamp, rnd, turn } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { INK, PAPER, PI, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 90
const HP = 9
const LOAD = 0.75
const REACH = 540

const hull = (c, x, y, a, turret, draw) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  for (const k of [-1, 1]) box(c, -62, k * 46 - 17, 124, 34, 12, '#3a3548', 5)
  box(c, -54, -36, 108, 72, 18, '#5b8c3a', 5)
  c.restore()
  c.save()
  c.translate(x, y)
  c.rotate(turret)
  box(c, 0, -12, 92, 24, 6, '#4b7430', 5)
  c.restore()
  disc(c, x, y, 34, '#6fa548', 5)
  draw?.()
}

const post = (c, x, y, a, hurt) => {
  box(c, x - 38, y - 38, 76, 76, 18, '#a33a34', 5)
  c.save()
  c.translate(x, y)
  c.rotate(a)
  box(c, 0, -9, 62, 18, 5, '#4b465c', 4)
  c.restore()
  disc(c, x, y, 24, hurt > 0 ? '#fff' : '#e8372f', 5)
  disc(c, x - 8, y - 4, 4, INK)
  disc(c, x + 8, y - 4, 4, INK)
  line(c, x - 8, y + 9, x + 8, y + 9, 4, INK)
}

export const panzerGame = crew({
  id: 'panzer',
  cat: 'ride',
  name: 'Танк',
  key: 'Каждому своя гусеница, башня или пушка',
  rule: 'Обе гусеницы вперёд, и танк едет прямо. Одна вперёд, другая назад, и он крутится. Зарядите, наведите и снесите все башни.',
  bg: '#d8c08a',
  swap: 34,
  roles: () => [
    { id: 'left', name: 'Левая гусеница', keys: ['Левая вперёд', 'Левая назад'] },
    { id: 'right', name: 'Правая гусеница', keys: ['Правая вперёд', 'Правая назад'] },
    { id: 'gun', name: 'Пушка', keys: ['Заряжай', 'Огонь!'] },
    { id: 'tower', name: 'Башня', keys: ['↺ Башня', 'Башня ↻'] },
  ],
  pic(c) {
    c.save()
    c.scale(0.85, 0.85)
    hull(c, 120, 130, -0.2, -0.5)
    post(c, 310, 60, 2.6, 0)
    disc(c, 226, 78, 9, INK)
    c.restore()
  },
  make(io) {
    const tank = { x: 220, y: 720, a: -0.5, t: -0.5 }
    let spin = 0
    let roll = 0
    let crates = [
      [520, 560],
      [760, 300],
      [820, 720],
      [1100, 500],
      [420, 260],
    ].map(([x, y]) => ({ x: x + rnd(-40, 40), y: y + rnd(-40, 40), r: 54 }))
    const spots = [
      [700, 180],
      [1420, 200],
      [1420, 760],
      [1120, 240],
      [620, 790],
      [1000, 790],
      [240, 200],
      [1300, 480],
    ].slice(0, io.n > 4 ? 8 : 6)
    const posts = spots.map(([x, y], k) => ({ x, y, a: PI, wait: 3 + k * 0.5, hurt: 0, hp: 2, alive: true }))
    const total = posts.length
    let shots = []
    let hp = HP
    let load = 0
    let hurt = 0
    const alive = () => posts.filter(q => q.alive)
    const target = () => alive().sort((a, b) => Math.hypot(a.x - tank.x, a.y - tank.y) - Math.hypot(b.x - tank.x, b.y - tank.y))[0]
    const down = () => total - alive().length
    const finish = isAll => {
      if (isAll) io.win(hp >= 6 ? 3 : hp >= 3 ? 2 : 1, `Все башни снесены, броня ${hp} из ${HP}`)
      else io.win(down() >= total * 0.6 ? 1 : 0, `Снесли ${down()} из ${total}`)
    }
    return {
      press(id, key) {
        if (id !== 'gun' || key !== 1) return
        if (load < 1) {
          snd(160, 0.08, 'square', 0.05)
          return
        }
        load = 0
        shots.push({ x: tank.x + Math.cos(tank.t) * 90, y: tank.y + Math.sin(tank.t) * 90, a: tank.t, own: true, v: 820 })
        snd(130, 0.25, 'sawtooth', 0.14, 50)
      },
      auto(id) {
        const goal = target()
        if (!goal) return 0
        const a = Math.atan2(goal.y - tank.y, goal.x - tank.x)
        const far = Math.hypot(goal.x - tank.x, goal.y - tank.y)
        if (id === 'tower') {
          const d = turn(tank.t, a) - spin * 0.2 - (spin * Math.abs(spin)) / 8.4
          return Math.abs(d) < 0.07 ? 0 : d
        }
        if (id === 'gun') {
          const isAimed = Math.abs(turn(tank.t, a)) < 0.11 && Math.abs(spin) < 0.35 && far < REACH + 40
          return [load < 1, load >= 1 && isAimed]
        }
        const d = turn(tank.a, a) - roll * 0.25
        if (far < REACH - 60 && Math.abs(d) < 0.5) return 0
        const isLeft = id === 'left'
        if (Math.abs(d) > 0.3) return isLeft === d > 0 ? [true, false] : [false, true]
        return far > REACH - 60 ? [true, false] : 0
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: HP, text: `Башни: ${down()} из ${total}`, stars: hp >= 6 ? 3 : hp >= 3 ? 2 : 1 }),
      update(dt) {
        hurt -= dt
        const l = -io.axis('left')
        const r = -io.axis('right')
        roll = near(roll, (l - r) * 1.05, 6 * dt)
        tank.a += roll * dt
        spin = near(spin, io.axis('tower') * 1.5, (io.axis('tower') ? 3 : 9) * dt)
        tank.t += spin * dt
        const v = ((l + r) / 2) * 190
        tank.x = clamp(tank.x + Math.cos(tank.a) * v * dt, 100, 1500)
        tank.y = clamp(tank.y + Math.sin(tank.a) * v * dt, 170, 820)
        for (const q of [...crates, ...alive().map(p => ({ ...p, r: 44 }))]) {
          const d = Math.hypot(tank.x - q.x, tank.y - q.y) || 1
          const gap = q.r + 58 - d
          if (gap > 0) {
            tank.x += ((tank.x - q.x) / d) * gap
            tank.y += ((tank.y - q.y) / d) * gap
          }
        }
        if (io.held('gun', 0) && load < 1) {
          load = Math.min(1, load + dt / LOAD)
          if (load === 1) snd(520, 0.08, 'square', 0.06)
        }
        for (const q of alive()) {
          q.hurt -= dt
          const a = Math.atan2(tank.y - q.y, tank.x - q.x)
          q.a += clamp(turn(q.a, a), -1.5 * dt, 1.5 * dt)
          q.wait -= dt
          const far = Math.hypot(tank.x - q.x, tank.y - q.y)
          if (q.wait <= 0 && far < 450) {
            q.wait = rnd(5.5, 8)
            shots.push({ x: q.x + Math.cos(q.a) * 66, y: q.y + Math.sin(q.a) * 66, a: q.a, own: false, v: 215 })
            snd(240, 0.1, 'square', 0.04, 120)
          }
        }
        shots = shots.filter(s => {
          s.x += Math.cos(s.a) * s.v * dt
          s.y += Math.sin(s.a) * s.v * dt
          if (s.x < 30 || s.x > 1570 || s.y < 100 || s.y > 880) return false
          const crate = crates.find(q => Math.hypot(q.x - s.x, q.y - s.y) < q.r)
          if (crate) {
            io.fx.burst(crate.x, crate.y, '#b98a4a', s.own ? 18 : 6)
            if (s.own) crates = crates.filter(q => q !== crate)
            return false
          }
          if (!s.own) {
            if (Math.hypot(tank.x - s.x, tank.y - s.y) > 54) return true
            hp--
            hurt = 0.3
            io.fx.burst(s.x, s.y, RED, 14)
            boom()
            return false
          }
          const q = alive().find(p => Math.hypot(p.x - s.x, p.y - s.y) < 50)
          if (!q) return true
          q.hp--
          q.hurt = 0.2
          if (q.hp > 0) {
            io.fx.burst(s.x, s.y, '#ff8c1a', 10)
            snd(260, 0.12, 'square', 0.08, 120)
            return false
          }
          q.alive = false
          io.fx.burst(q.x, q.y, '#ff8c1a', 26, 420)
          io.fx.pop(q.x, q.y - 50, 'Бум!', RED, 54)
          boom()
          return false
        })
        if (alive().length === 0) finish(true)
        else if (hp <= 0) io.win(0, `Танк подбили. Снесли ${down()} из ${total}`)
        else if (io.T >= LIMIT) finish(false)
      },
      draw(c) {
        field(c, '#d8c08a', () => {
          for (let k = 0; k < 9; k++) disc(c, 90 + k * 190, 180 + ((k * 263) % 640), 26 + (k % 3) * 12, '#cdb378')
          for (const q of crates) {
            box(c, q.x - 48, q.y - 48, 96, 96, 10, '#b98a4a', 6)
            line(c, q.x - 40, q.y - 40, q.x + 40, q.y + 40, 6, '#8b5a2b')
            line(c, q.x + 40, q.y - 40, q.x - 40, q.y + 40, 6, '#8b5a2b')
          }
          for (const q of posts) {
            if (q.alive) post(c, q.x, q.y, q.a, q.hurt)
            else disc(c, q.x, q.y, 34, '#0003')
          }
          if (hurt > 0) disc(c, tank.x, tank.y, 86, '#e8291c55')
          hull(c, tank.x, tank.y, tank.a, tank.t, () => io.seat(c, 'tower', tank.x, tank.y - 2, 24))
          ring(c, tank.x, tank.y - 92, 20, load, load >= 1 ? '#1fa34d' : '#ff8c1a')
          if (load >= 1) txt(c, 'Готово', tank.x, tank.y - 132, 26, { st: '#fff' })
          for (const s of shots) disc(c, s.x, s.y, s.own ? 12 : 11, s.own ? INK : RED, 4)
          c.strokeStyle = '#1d1a2655'
          c.lineWidth = 4
          c.setLineDash([10, 14])
          c.beginPath()
          c.moveTo(tank.x + Math.cos(tank.t) * 100, tank.y + Math.sin(tank.t) * 100)
          c.lineTo(tank.x + Math.cos(tank.t) * 460, tank.y + Math.sin(tank.t) * 460)
          c.stroke()
          c.setLineDash([])
          box(c, 40, 760, 250, 100, 24, PAPER, 5)
          ;['left', 'right', 'gun'].forEach((id, k) => io.seat(c, id, 90 + k * 75, 808, 30))
        })
      },
    }
  },
})
