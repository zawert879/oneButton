import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, mixed, rnd } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew, pairRoles, teamsFor } from '../kit'

const LIMIT = 88
const COUNT = 26
const START = 1500
const AT = 330
const DRAGON_HP = 5
const NEED = { log: 'jump', gate: 'dash', arrow: 'shield', goblin: 'lance' }
const HINT = { log: 'Прыжок', gate: 'Рывок', arrow: 'Щит', goblin: 'Копьё', fire: 'Щит!', open: 'Копьё!' }
const COOL = { jump: 0.62, dash: 0.55, lance: 0.5 }

const horseman = (c, o = {}) => {
  const { step = 0, shield = false, lance = 0, dash = 0, dead = false, draw } = o
  c.save()
  if (dead) c.rotate(-0.4)
  for (const k of [-34, -22, 26, 38]) line(c, k, -26, k + Math.sin(step + k) * 16, 2, 10, INK)
  box(c, -58 - dash * 14, -72, 116 + dash * 28, 48, 20, '#e9ecf2', 5)
  c.fillStyle = '#e9ecf2'
  c.strokeStyle = INK
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(36, -66)
  c.lineTo(56, -112)
  c.lineTo(98, -92)
  c.lineTo(92, -74)
  c.lineTo(62, -72)
  c.lineTo(54, -48)
  c.closePath()
  c.fill()
  c.stroke()
  disc(c, 68, -92, 4, INK)
  box(c, -20, -118, 38, 52, 12, '#9aa3b5', 5)
  line(c, 6, -86, 100 + lance * 66, -92, 9, INK)
  line(c, 6, -86, 96 + lance * 66, -92, 5, '#ffc81a')
  if (shield) {
    box(c, 34, -134, 22, 82, 10, '#3b6cff', 5)
    line(c, 45, -122, 45, -64, 5, '#fff')
  }
  draw?.()
  c.restore()
}

const thing = (c, kind, t) => {
  if (kind === 'log') {
    box(c, -34, -38, 68, 38, 18, '#a9713a', 5)
    disc(c, 24, -19, 14, '#e0b27a', 4)
  } else if (kind === 'gate') {
    for (const k of [-16, 0, 16]) box(c, k - 8, -150, 16, 150, 4, '#a9713a', 4)
    line(c, -28, -112, 28, -112, 10, INK)
    line(c, -28, -42, 28, -42, 10, INK)
  } else if (kind === 'arrow') {
    line(c, -40, -96, 40, -96, 7, INK)
    line(c, -40, -96, -20, -108, 7, RED)
    line(c, -40, -96, -20, -84, 7, RED)
  } else {
    const y = Math.abs(Math.sin(t * 7)) * -8
    box(c, -24, y - 44, 48, 44, 12, '#7a5a2b', 4)
    disc(c, 0, y - 62, 26, '#6fbf4a', 5)
    line(c, -22, y - 68, -44, y - 82, 9, '#6fbf4a')
    line(c, 22, y - 68, 44, y - 82, 9, '#6fbf4a')
    disc(c, -9, y - 64, 5, INK)
    disc(c, 9, y - 64, 5, INK)
  }
}

export const knightGame = crew({
  id: 'knight',
  cat: 'body',
  name: 'Рыцарь',
  key: 'Один конь, другой щит и копьё',
  rule: 'Конь сам скачет вперёд. Бревно: прыжок, ворота: рывок, стрела: щит, гоблин: копьё. В конце ждёт дракон.',
  bg: '#cfe39a',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `horse${k}`, name: 'Конь', keys: ['Прыжок', 'Рывок'] }),
      k => ({ id: `arm${k}`, name: 'Рыцарь', keys: ['Щит', 'Копьё'] }),
    ),
  pic(c) {
    c.fillStyle = '#8fbf5a'
    c.fillRect(0, 150, 320, 30)
    c.save()
    c.translate(110, 152)
    horseman(c, { lance: 0.4 })
    c.translate(160, 0)
    thing(c, 'goblin', 0)
    c.restore()
  },
  make(io) {
    const count = teamsFor(io.b)
    const height = 780 / count
    const hearts = 6 + count
    const kinds = []
    while (kinds.length < COUNT) kinds.push(...mixed(Object.keys(NEED)))
    let d = START
    const course = kinds.slice(0, COUNT).map((kind, k) => {
      d += Math.max(330, 520 - k * 8) + rnd(0, 90)
      return { kind, d }
    })
    const end = d + 900
    const riders = Array.from({ length: count }, (_, k) => ({ k, act: { jump: -9, dash: -9, lance: -9 }, stun: 0, hit: 0, done: new Set(), fails: 0 }))
    let pos = 0
    let hp = hearts
    let beast = DRAGON_HP * count
    let phase = null
    let phaseNo = 0
    const isOn = (q, act) => (act === 'shield' ? io.held(`arm${q.k}`, 0) : io.T - q.act[act] < COOL[act])
    const hurt = (q, text) => {
      q.stun = 0.7
      q.fails++
      hp--
      io.fx.pop(AT + 60, 110 + height * (q.k + 0.45), text, RED, 44)
      boom()
    }
    const stars = () => (hp >= hearts - 2 ? 3 : hp >= hearts / 2 ? 2 : 1)
    const nextPhase = () => {
      const kind = phaseNo % 2 ? 'open' : 'fire'
      phaseNo++
      phase = { kind, t: 0, warn: 1.1, length: kind === 'fire' ? 1.1 : 1.9, hits: new Set() }
    }
    const act = { horse: ['jump', 'dash'], arm: ['shield', 'lance'] }
    return {
      press(id, key) {
        const q = riders[Number(id.at(-1))]
        const name = act[id.slice(0, -1)][key]
        if (name === 'shield' || q.stun > 0 || io.T - q.act[name] < COOL[name] + 0.12) return
        q.act[name] = io.T
        snd({ jump: 420, dash: 260, lance: 620 }[name], 0.12, 'triangle', 0.08, { jump: 720, dash: 180, lance: 480 }[name])
        if (name === 'lance' && phase?.kind === 'open' && phase.t > phase.warn && !phase.hits.has(q.k)) {
          phase.hits.add(q.k)
          beast = Math.max(0, beast - 1.7)
          io.fx.burst(1080, 400, '#ff8c1a', 16)
          snd(300, 0.2, 'square', 0.1, 120)
        }
      },
      auto(id) {
        const q = riders[Number(id.at(-1))]
        const mine = act[id.slice(0, -1)]
        if (phase) {
          if (id.startsWith('horse')) return 0
          return [phase.kind === 'fire' && phase.t > phase.warn - 0.45, phase.kind === 'open' && phase.t > phase.warn + 0.12 && phase.t < phase.warn + 0.5]
        }
        const next = course.find(p => !q.done.has(p) && p.d - pos > -10)
        const gap = next ? next.d - pos : 9e9
        return mine.map(name => next && NEED[next.kind] === name && gap < (name === 'shield' ? 230 : 150))
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: hearts, text: phase ? 'Дракон!' : `Впереди: ${course.filter(p => p.d > pos).length}`, stars: stars() }),
      update(dt) {
        for (const q of riders) q.stun -= dt
        if (pos < end) {
          pos += (350 + Math.min(70, io.T * 1.4)) * dt
          for (const q of riders) {
            for (const p of course) {
              if (q.done.has(p) || p.d - pos > 34) continue
              q.done.add(p)
              if (isOn(q, NEED[p.kind])) {
                q.hit = io.T
                io.fx.burst(AT + 90, 110 + height * (q.k + 0.6), '#ffd21f', 8)
                snd(880, 0.07, 'triangle', 0.08)
              } else hurt(q, `Нужно: ${HINT[p.kind].toLowerCase()}`)
            }
          }
          if (pos >= end) {
            nextPhase()
            snd(120, 0.7, 'sawtooth', 0.14, 60)
          }
        } else {
          phase.t += dt
          if (phase.kind === 'fire' && phase.t >= phase.warn && !phase.burned) {
            phase.burned = true
            for (const q of riders) if (!isOn(q, 'shield')) hurt(q, 'Горячо!')
          }
          if (phase.t > phase.warn + phase.length) nextPhase()
          if (beast <= 0) {
            io.fx.burst(1200, 420, '#6fbf4a', 40, 520)
            io.win(stars(), `Дракон побеждён, сердец осталось ${hp}`)
          }
        }
        if (hp <= 0) io.win(0, phase ? 'Дракон оказался сильнее' : 'Рыцарь выбыл')
        else if (io.T >= LIMIT) io.win(1, 'Дракон улетел')
      },
      draw(c) {
        field(c, '#cfe39a', () => {
          for (const q of riders) {
            const top = 110 + height * q.k
            const floor = top + height - 30
            c.fillStyle = q.k % 2 ? '#c2d98a' : '#cfe39a'
            c.fillRect(0, top, 1600, height)
            c.fillStyle = '#8fbf5a'
            c.fillRect(0, floor - 4, 1600, 40)
            for (let k = Math.floor(pos / 260); k * 260 < pos + 1800; k++) line(c, k * 260 - pos, floor + 10, k * 260 - pos + 50, floor + 10, 7, '#78a848')
            const scale = count > 2 ? 0.95 : count > 1 ? 1.2 : 1.6
            for (const p of course) {
              const x = AT + 60 + (p.d - pos)
              if (x < -80 || x > 1700) continue
              c.save()
              c.translate(x, floor)
              c.scale(scale, scale)
              if (!(q.done.has(p) && p.kind !== 'log')) thing(c, p.kind, io.T)
              c.restore()
              if (!q.done.has(p)) txt(c, HINT[p.kind], x, floor - 178 * scale, 27, { st: '#fff', col: p.kind === 'arrow' || p.kind === 'goblin' ? '#3b6cff' : INK })
            }
            const t = clamp((io.T - q.act.jump) / COOL.jump, 0, 1)
            const dash = isOn(q, 'dash') ? 1 : 0
            c.save()
            c.translate(AT + dash * 26, floor - (t < 1 ? Math.sin(t * Math.PI) * 86 * scale : 0))
            c.scale(scale, scale)
            c.globalAlpha = q.stun > 0 && Math.floor(q.stun * 12) % 2 ? 0.4 : 1
            horseman(c, {
              step: pos * 0.05,
              shield: isOn(q, 'shield'),
              lance: isOn(q, 'lance') ? 1 : 0,
              dash,
              draw() {
                io.seat(c, `arm${q.k}`, -2, -136, 25)
                io.seat(c, `horse${q.k}`, -34, -84, 19)
              },
            })
            c.globalAlpha = 1
            c.restore()
          }
          if (pos > end - 500) {
            const x = 1240 + Math.max(0, end - pos) + Math.sin(io.T * 2) * 10
            const isMad = phase?.kind === 'fire'
            c.fillStyle = '#3f9d57'
            c.strokeStyle = INK
            c.lineWidth = 9
            c.beginPath()
            c.ellipse(x + 160, 640, 260, 210, 0, 0, Math.PI * 2)
            c.fill()
            c.stroke()
            line(c, x + 60, 560, x - 20, 390, 116, INK)
            line(c, x + 60, 560, x - 20, 390, 98, '#3f9d57')
            box(c, x - 180, 300, 250, 130, 50, '#4fb86a', 9)
            disc(c, x - 20, 316, 26, '#fff', 6)
            disc(c, x - 28, 320, 11, isMad ? RED : INK)
            for (const k of [0, 1, 2]) line(c, x + 40 + k * 40, 300 + k * 60, x + 80 + k * 40, 262 + k * 60, 20, '#ffc81a')
            if (phase && phase.t < phase.warn) txt(c, HINT[phase.kind], 760, 250, 84, { col: phase.kind === 'fire' ? '#3b6cff' : RED, st: '#fff' })
            else if (phase?.kind === 'fire') {
              for (let k = 0; k < 9; k++) disc(c, x - 200 - k * 72, 400 + k * 14 + Math.sin(io.T * 20 + k) * 16, 34 + k * 7, ['#ffe23d', '#ff8c1a', RED][k % 3])
            } else if (phase) txt(c, 'Бей копьём!', 760, 250, 84, { col: RED, st: '#fff' })
            box(c, 1000, 130, 540, 34, 17, PAPER, 5)
            if (beast > 0) box(c, 1006, 136, Math.max(22, (528 * beast) / (DRAGON_HP * count)), 22, 11, GRN)
          }
        })
      },
    }
  },
})
