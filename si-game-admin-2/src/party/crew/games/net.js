import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew } from '../kit'

const LIMIT = 80
const FLOOR = 800
const NET = 730
const SPEED = 520
const MIN = 120
const WIDE = 400
const TEAR = 480
const LEFT = 320
const RIGHT = 1390
const SHIRTS = ['#ff7ac2', '#5cc8ff', '#9ad42a', '#ffc81a', '#9b5cff', '#ff8c1a']

const falling = (c, q) => {
  c.save()
  c.translate(q.x, q.y)
  c.rotate(q.a)
  for (const k of [-1, 1]) {
    line(c, k * 14, 4, k * 40, -20 + Math.sin(q.a * 9 + k) * 8, 12, INK)
    line(c, k * 9, 24, k * 18, 52, 12, INK)
  }
  box(c, -19, -12, 38, 42, 12, q.col, 5)
  disc(c, 0, -28, 19, '#ffe0b8', 5)
  disc(c, -7, -31, 3, INK)
  disc(c, 7, -31, 3, INK)
  disc(c, 0, -21, 5, INK)
  c.restore()
}

const cloth = (c, x1, x2, sag, torn) => {
  c.lineCap = 'round'
  for (const [w, col] of [
    [22, INK],
    [12, torn ? RED : '#fff'],
  ]) {
    c.lineWidth = w
    c.strokeStyle = col
    c.beginPath()
    c.moveTo(x1, NET)
    c.quadraticCurveTo((x1 + x2) / 2, NET + sag, x2, NET)
    c.stroke()
  }
  c.lineCap = 'butt'
}

export const netGame = crew({
  id: 'net',
  cat: 'thing',
  name: 'Спасатели',
  key: 'Держите полотно за два края',
  rule: 'Люди прыгают из окон, ловите их на полотно. Край держит один игрок: сойдётесь слишком близко, не поймаете, разбежитесь слишком далеко, порвёте.',
  bg: '#ffc9a0',
  roles: (n, b) => {
    const teams = b >= 8 ? 2 : 1
    return Array.from({ length: teams * 2 }, (_, k) => ({
      id: `edge${k}`,
      name: `${k % 2 ? 'Правый' : 'Левый'} край${teams > 1 ? (k < 2 ? ' белого' : ' жёлтого') : ''}`,
      keys: ['← Влево', 'Вправо →'],
    }))
  },
  pic(c) {
    box(c, 10, 0, 80, 180, 0, '#c98a5e', 5)
    box(c, 30, 30, 40, 44, 6, '#ffe23d', 4)
    falling(c, { x: 190, y: 66, a: 0.4, col: '#5cc8ff' })
    c.save()
    c.translate(0, -596)
    cloth(c, 126, 270, 24)
    c.restore()
    disc(c, 118, 150, 18, '#ff8c1a', 4)
    disc(c, 280, 150, 18, '#3b6cff', 4)
  },
  make(io) {
    const teams = io.roles.length / 2
    const total = 20 * teams
    const nets = Array.from({ length: teams }, (_, k) => ({ k, a: 500 + k * 460, b: 760 + k * 460, torn: 0, sag: 30 }))
    const people = []
    let spawned = 0
    let wait = 1
    let saved = 0
    let lost = 0
    let side = 1
    const jump = () => {
      spawned++
      const fromLeft = side > 0
      side = -side
      const slow = 1 - (spawned / total) * 0.25
      const y = rnd(190, 330)
      const x = fromLeft ? 190 : 1410
      const goal = rnd(LEFT + 90, RIGHT - 90)
      const g = 260 / (slow * slow)
      const t = Math.sqrt((2 * (NET - y + 40)) / g)
      people.push({ x, y, g, vx: (goal - x) / t, vy: -50, a: rnd(-1, 1), w: rnd(-2.4, 2.4), col: SHIRTS[spawned % 6], goal, bounce: 0 })
      snd(700, 0.18, 'sine', 0.06, 380)
    }
    const landing = q => {
      const t = (-q.vy + Math.sqrt(Math.max(0, q.vy * q.vy + 2 * q.g * (NET - q.y)))) / q.g
      return { x: q.x + q.vx * t, t }
    }
    const wanted = () => {
      const due = people
        .filter(q => !q.bounce)
        .map(landing)
        .sort((a, b) => a.t - b.t)
      const goals = nets.map(net => (net.a + net.b) / 2)
      const free = new Set(nets)
      for (const q of due) {
        const best = [...free].sort((a, b) => Math.abs((a.a + a.b) / 2 - q.x) - Math.abs((b.a + b.b) / 2 - q.x))[0]
        if (!best) break
        free.delete(best)
        goals[best.k] = q.x
      }
      return goals
    }
    const share = () => saved / total
    const stars = () => (lost <= total * 0.1 ? 3 : lost <= total * 0.27 ? 2 : lost <= total * 0.5 ? 1 : 0)
    return {
      auto(id) {
        const at = Number(id.slice(4))
        const net = nets[Math.floor(at / 2)]
        const goal = wanted()[net.k] + (at % 2 ? 130 : -130)
        const d = goal - (at % 2 ? net.b : net.a)
        return Math.abs(d) < 24 ? 0 : d
      },
      hud: () => ({ left: LIMIT - io.T, text: `Спасли: ${saved} из ${total}`, stars: Math.max(stars(), 0) }),
      update(dt) {
        wait -= dt
        if (wait <= 0 && spawned < total) {
          jump()
          wait = (rnd(2.1, 3) - (spawned / total) * 0.7) / (teams > 1 ? 1.75 : 1)
        }
        for (const net of nets) {
          net.torn -= dt
          net.sag = net.sag + (34 - net.sag) * Math.min(1, dt * 7)
          net.a = clamp(net.a + io.axis(`edge${net.k * 2}`) * SPEED * dt, LEFT - 60, RIGHT + 60)
          net.b = clamp(net.b + io.axis(`edge${net.k * 2 + 1}`) * SPEED * dt, LEFT - 60, RIGHT + 60)
          if (net.b - net.a < 70) {
            const mid = (net.a + net.b) / 2
            net.a = mid - 35
            net.b = mid + 35
          }
          if (net.b - net.a > TEAR && net.torn <= 0) {
            net.torn = 1.6
            io.fx.pop((net.a + net.b) / 2, NET - 50, 'Порвали!', RED, 52)
            snd(240, 0.3, 'sawtooth', 0.12, 90)
          }
        }
        for (const q of people) {
          q.vy += q.g * dt
          q.x += q.vx * dt
          q.y += q.vy * dt
          q.a += q.w * dt
          if (q.y < NET - 22 || q.vy < 0) continue
          if (q.bounce) {
            if (q.y > FLOOR - 40) q.isGone = true
            continue
          }
          const net = nets.find(p => p.torn <= 0 && q.x > p.a - 14 && q.x < p.b + 14 && p.b - p.a >= MIN)
          if (net) {
            q.bounce = 1
            q.vy = -230
            q.vx = q.x < 800 ? -150 : 150
            net.sag = 90
            saved++
            io.fx.pop(q.x, NET - 90, '+1', GRN, 44)
            snd(520, 0.16, 'sine', 0.12, 900)
          } else if (q.y > FLOOR - 30) {
            q.isGone = true
            lost++
            io.fx.pop(q.x, FLOOR - 50, 'Ай!', RED, 50)
            io.fx.burst(q.x, FLOOR - 10, '#8d879c', 10)
            snd(130, 0.25, 'sawtooth', 0.1, 60)
          }
        }
        for (let k = people.length - 1; k >= 0; k--) if (people[k].isGone) people.splice(k, 1)
        if (saved + lost >= total || io.T >= LIMIT) io.win(stars(), `Спасли ${saved} из ${total} (${Math.round(share() * 100)}%)`)
      },
      draw(c) {
        field(c, '#ffc9a0', () => {
          for (const [x, dir] of [
            [-20, 1],
            [1410, -1],
          ]) {
            box(c, x, 110, 210, 720, 0, '#c98a5e', 7)
            for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) box(c, x + 36 + k * 84, 150 + r * 150, 56, 80, 6, (r + k + Math.floor(io.T * 2)) % 3 ? '#5a2a20' : '#ff8c1a', 5)
            line(c, x + (dir > 0 ? 210 : 0), 330, x + (dir > 0 ? 240 : -30), 330, 14, INK)
          }
          c.fillStyle = '#6b6579'
          c.fillRect(0, FLOOR, 1600, 100)
          for (const q of people) if (!q.bounce) {
            const at = clamp(landing(q).x, 0, 1600)
            c.globalAlpha = 0.3
            c.fillStyle = INK
            c.beginPath()
            c.ellipse(at, FLOOR + 14, 46, 12, 0, 0, Math.PI * 2)
            c.fill()
            c.globalAlpha = 1
          }
          for (const net of nets) {
            const w = net.b - net.a
            if (net.torn > 0) {
              cloth(c, net.a, net.a + w * 0.4, 60, true)
              cloth(c, net.b - w * 0.4, net.b, 60, true)
            } else cloth(c, net.a, net.b, net.sag * clamp(1.4 - w / TEAR, 0.2, 1) * 2, w > WIDE || w < MIN)
            for (const [x, q] of [
              [net.a, 0],
              [net.b, 1],
            ]) {
              line(c, x, NET + 34, x - 9, FLOOR + 6, 11, INK)
              line(c, x, NET + 34, x + 9, FLOOR + 6, 11, INK)
              io.seat(c, `edge${net.k * 2 + q}`, x + (q ? 22 : -22), NET + 14, 40)
            }
            const mid = (net.a + net.b) / 2
            if (net.torn > 0) txt(c, 'Зашиваем…', mid, NET + 60, 30, { col: '#fff', st: INK })
            else if (w > WIDE) txt(c, 'Сейчас порвётся!', mid, NET + 60, 30, { col: '#fff', st: RED })
            else if (w < MIN) txt(c, 'Растяните!', mid, NET - 60, 30, { col: RED, st: '#fff' })
            if (teams > 1) box(c, mid - 20, FLOOR + 60, 40, 16, 8, net.k ? '#ffc81a' : PAPER, 4)
          }
          for (const q of people) falling(c, q)
        })
      },
    }
  },
})
