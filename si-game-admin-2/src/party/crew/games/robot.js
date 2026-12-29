import { box, disc, field, line, ring, txt } from '../../core/draw'
import { clamp, pick, rnd } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 100
const HP = 8
const FLOOR = 800
const WARN = 1.7
const HITS = 0.35
const FIST = 0.46
const CHARGE = 2.6
const FINAL = 1.2
const WAVES = {
  high: { text: 'Щит вверх!', key: 0 },
  low: { text: 'Щит вниз!', key: 1 },
  rock: { text: 'Отойди!' },
}

const monster = (c, x, y, o) => {
  const { t = 0, hurt = 0, mad = 0, arm = 0, tail = 0, down = false } = o
  const col = hurt > 0 ? '#fff' : '#8a4fc9'
  c.save()
  c.translate(x, y)
  if (down) c.rotate(0.12 + Math.sin(t * 20) * 0.02)
  line(c, 60, -120, 250 - tail * 620, -46 + tail * 20, 74, INK)
  line(c, 60, -120, 250 - tail * 620, -46 + tail * 20, 56, col)
  for (const k of [-70, 70]) box(c, k - 48, -90, 96, 92, 26, col, 9)
  box(c, -150, -430 + Math.sin(t * 2) * 6, 300, 370, 110, col, 10)
  c.fillStyle = '#d9b8f5'
  c.beginPath()
  c.ellipse(-20, -210, 92, 110, 0, 0, Math.PI * 2)
  c.fill()
  for (const k of [-1, 1]) {
    c.fillStyle = '#ffd21f'
    c.strokeStyle = INK
    c.lineWidth = 8
    c.beginPath()
    c.moveTo(k * 66 - 26, -420)
    c.lineTo(k * 100, -510)
    c.lineTo(k * 66 + 30, -414)
    c.closePath()
    c.fill()
    c.stroke()
  }
  for (const k of [-82, 14]) {
    disc(c, k, -346, 34, '#fff', 7)
    disc(c, k - 9, -342, 14, mad ? RED : INK)
    line(c, k - 34, -388 + (k < 0 ? 0 : 18), k + 34, -388 + (k < 0 ? 18 : 0), 13, INK)
  }
  box(c, -104, -286, 156, 42, 20, INK)
  for (let k = 0; k < 5; k++) {
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(-96 + k * 30, -284)
    c.lineTo(-82 + k * 30, -258)
    c.lineTo(-68 + k * 30, -284)
    c.fill()
  }
  line(c, -110, -270, -210 - arm * 330, -330 - (1 - arm) * 170, 66, INK)
  line(c, -110, -270, -210 - arm * 330, -330 - (1 - arm) * 170, 48, col)
  disc(c, -210 - arm * 330, -330 - (1 - arm) * 170, 46, col, 9)
  c.restore()
}

const mech = (c, x, o) => {
  const { step = 0, left = 0, right = 0, shield = -1, charge = 0, hurt = 0, draw } = o
  c.save()
  c.translate(x + (hurt > 0 ? Math.sin(hurt * 60) * 8 : 0), FLOOR)
  for (const k of [-1, 1]) {
    const lift = Math.max(0, Math.sin(step + (k > 0 ? Math.PI : 0))) * 20
    box(c, k * 56 - 30, -128 - lift, 60, 100, 16, '#77738a', 7)
    box(c, k * 56 - 40, -38 - lift, 88, 38, 14, INK)
  }
  line(c, 40, -330, 130 + right * 170, -300 - right * 24, 44, INK)
  line(c, 40, -330, 130 + right * 170, -300 - right * 24, 28, '#b9c2cf')
  disc(c, 140 + right * 175, -300 - right * 24, 42, RED, 8)
  box(c, -112, -400, 224, 282, 40, '#ffc81a', 9)
  box(c, -78, -372, 156, 92, 22, '#bfe8ff', 7)
  disc(c, 0, -190, 36, '#fff', 7)
  if (charge > 0) disc(c, 0, -190, 30 * charge, '#5cf2ff')
  line(c, -50, -330, 60 + left * 230, -262 + left * 10, 44, INK)
  line(c, -50, -330, 60 + left * 230, -262 + left * 10, 28, '#d9d5e4')
  disc(c, 70 + left * 235, -262 + left * 10, 42, RED, 8)
  if (shield >= 0) {
    const y = shield ? -170 : -430
    c.save()
    c.translate(170, y)
    c.rotate(shield ? 0.12 : -0.5)
    box(c, -18, -110, 36, 220, 18, '#3b6cff', 8)
    line(c, 0, -80, 0, 80, 7, '#fff')
    c.restore()
  }
  draw?.()
  c.restore()
}

export const robotGame = crew({
  id: 'robot',
  cat: 'ride',
  name: 'Робот против чудища',
  key: 'Финал: все внутри одного робота',
  rule: 'Щит, кулаки, ноги, лазер: у каждого своя часть робота. Смотрите, чем замахнулось чудище. В конце все вместе зажмут кнопки.',
  bg: '#ffc2a1',
  swap: 36,
  roles: (n, b) => [
    { id: 'fists', name: 'Кулаки', keys: ['Левый кулак', 'Правый кулак'] },
    { id: 'shield', name: 'Щит', keys: ['Щит вверх', 'Щит вниз'] },
    { id: 'legs', name: 'Ноги', keys: ['← Назад', 'Вперёд →'] },
    { id: 'laser', name: 'Лазер', keys: ['Заряжай', 'Лазер!'] },
    ...(b >= 10 ? [{ id: 'rocket', name: 'Ракеты', keys: ['Левая ракета', 'Правая ракета'] }] : []),
    ...(b >= 12 ? [{ id: 'fix', name: 'Ремонт', keys: ['Чини левый', 'Чини правый'] }] : []),
  ],
  pic(c) {
    c.save()
    c.translate(0, -146)
    c.scale(0.4, 0.4)
    mech(c, 190, { right: 0.6, shield: 0 })
    monster(c, 620, FLOOR, { arm: 0.1 })
    c.restore()
  },
  make(io) {
    const beastMax = 430 + io.roles.length * 45
    const me = { x: 380, step: 0, left: 0, right: 0, cool: [0, 0], rockets: [0, 0], hurt: 0 }
    const foe = { x: 1240, hp: beastMax, hurt: 0 }
    let hp = HP
    let charge = 0
    let beam = 0
    let attack = null
    let rest = 2.2
    let flying = []
    let final = null
    let together = 0
    let finals = 0
    const isClose = () => foe.x - me.x < 560
    const stars = () => (hp >= 5.5 ? 3 : hp >= 2.5 ? 2 : 1)
    const shieldAt = () => (io.held('shield', 0) ? 0 : io.held('shield', 1) ? 1 : -1)
    const strike = (value, x, y) => {
      if (final) return
      foe.hp = Math.max(0, foe.hp - value)
      foe.hurt = 0.09
      io.fx.burst(x, y, '#ffd21f', 4 + value * 2)
      if (foe.hp > 0) return
      final = { left: 11 }
      attack = null
      snd(200, 0.6, 'square', 0.12, 800)
    }
    const hurt = text => {
      hp = Math.max(0, hp - 1)
      me.hurt = 0.4
      io.fx.pop(me.x, 330, text, RED, 60)
      boom()
    }
    const beat = Math.random()
    return {
      press(id, key) {
        if (final) return
        if (id === 'fists' && me.cool[key] <= 0) {
          me.cool[key] = FIST
          me[key ? 'right' : 'left'] = 1
          if (!isClose()) {
            snd(180, 0.06, 'triangle', 0.05)
            return
          }
          strike(2, foe.x - 150, key ? 470 : 540)
          snd(key ? 150 : 130, 0.12, 'square', 0.1, 70)
        }
        if (id === 'laser' && key === 1 && charge > 0.25) {
          beam = 0.45
          strike(Math.round(24 * charge * charge), foe.x - 120, 600)
          snd(1200, 0.4, 'sawtooth', 0.1, 200)
          charge = 0
        }
        if (id === 'rocket' && me.rockets[key] <= 0) {
          me.rockets[key] = 1.9
          flying.push({ x: me.x + (key ? 60 : -60), y: 400, v: 200 })
          snd(300, 0.3, 'sawtooth', 0.06, 900)
        }
        if (id === 'fix' && hp < HP) {
          hp = Math.min(HP, hp + 0.05)
          snd(520, 0.04, 'square', 0.04)
        }
      },
      auto(id) {
        if (final) return [true, true]
        const tick = Math.floor((io.T + beat) / 0.2) % 2 === 0
        if (id === 'fists') return isClose() ? [tick, !tick] : 0
        if (id === 'shield') return [attack?.kind === 'high' && attack.t > 0.5, attack?.kind === 'low' && attack.t > 0.5]
        if (id === 'laser') return [charge < 1, charge >= 1]
        if (id === 'rocket') return [me.rockets[0] <= 0 && tick, me.rockets[1] <= 0 && tick]
        if (id === 'fix') return [tick, !tick]
        if (attack?.kind === 'rock' && Math.abs(me.x - attack.x) < 190) return attack.x < 330 ? 1 : -1
        if (attack?.kind === 'rock') return 0
        return foe.x - me.x > 540 ? 1 : 0
      },
      hud: () => ({ left: final ? null : LIMIT - io.T, hp: Math.ceil(hp - 0.01), max: HP, text: final ? 'Добивайте!' : 'Чудище', stars: stars() }),
      update(dt) {
        me.hurt -= dt
        foe.hurt -= dt
        beam -= dt
        for (const key of [0, 1]) {
          me.cool[key] -= dt
          me.rockets[key] -= dt
        }
        me.left = near(me.left, 0, 4.5 * dt)
        me.right = near(me.right, 0, 4.5 * dt)
        const walk = io.axis('legs')
        me.x = clamp(me.x + walk * 330 * dt, 180, foe.x - 500)
        me.step += Math.abs(walk) * dt * 11
        if (io.held('laser', 0) && !final) charge = Math.min(1, charge + dt / CHARGE)
        flying = flying.filter(q => {
          q.v += 900 * dt
          q.x += q.v * dt
          q.y += Math.sin(q.x / 60) * 2
          if (q.x < foe.x - 130) return true
          strike(5, q.x, q.y)
          snd(120, 0.2, 'sawtooth', 0.1, 50)
          return false
        })
        if (final) {
          final.left -= dt
          const isAll = io.roles.every(role => role.keys.every((_, key) => io.held(role.id, key)))
          together = isAll ? together + dt : Math.max(0, together - dt)
          if (together >= FINAL) {
            for (let k = 0; k < 4; k++) io.fx.burst(foe.x - 60 + k * 40, 420 + k * 60, ['#ffd21f', '#ff8c1a', '#8a4fc9', '#fff'][k], 30, 620)
            io.win(stars(), `Чудище повержено за ${Math.round(io.T)} с`)
          } else if (final.left <= 0) {
            finals++
            if (finals > 1) {
              io.win(1, 'Чудище уползло само')
              return
            }
            final = null
            together = 0
            foe.hp = beastMax * 0.14
            io.fx.pop(foe.x, 300, 'Оно встаёт!', RED, 60)
          }
          return
        }
        foe.x = near(foe.x, 1240 + Math.sin(io.T * 0.4) * 70, 40 * dt)
        if (attack) {
          attack.t += dt
          if (attack.t >= WARN && !attack.isDone) {
            attack.isDone = true
            if (attack.kind === 'rock') {
              io.fx.burst(attack.x, FLOOR - 20, '#8d879c', 20, 420)
              if (Math.abs(me.x - attack.x) < 165) hurt('Камнем!')
              else snd(120, 0.25, 'square', 0.1, 60)
            } else if (shieldAt() === WAVES[attack.kind].key) {
              io.fx.pop(me.x + 170, attack.kind === 'high' ? 320 : 560, 'Отбили!', '#3b6cff', 50)
              snd(700, 0.2, 'triangle', 0.13, 400)
            } else hurt('Ай!')
          }
          if (attack.t > WARN + HITS) {
            attack = null
            rest = Math.max(0.7, rnd(1.6, 2.4) - io.T * 0.014)
          }
        } else {
          rest -= dt
          if (rest <= 0) {
            const kind = pick(['high', 'low', 'rock'])
            attack = { kind, t: 0, x: me.x }
            snd(kind === 'high' ? 420 : kind === 'low' ? 200 : 300, 0.25, 'sawtooth', 0.07, kind === 'high' ? 640 : 130)
          }
        }
        if (hp <= 0) io.win(0, 'Робот сломался')
        else if (io.T >= LIMIT) io.win(foe.hp < beastMax * 0.35 ? 1 : 0, 'Чудище ушло')
      },
      draw(c) {
        field(c, '#ffc2a1', () => {
          for (let k = 0; k < 12; k++) {
            const h = 120 + ((k * 97) % 190)
            box(c, k * 140 - 20, FLOOR - h, 116, h + 10, 6, k % 2 ? '#e89f82' : '#dd9076')
            for (let r = 0; r < 3; r++) box(c, k * 140 + 6, FLOOR - h + 18 + r * 40, 20, 22, 3, '#ffd9b8')
          }
          c.fillStyle = '#7a5566'
          c.fillRect(0, FLOOR - 4, 1600, 110)
          const kind = attack?.kind
          const swing = attack ? clamp((attack.t - WARN + 0.12) / 0.18, 0, 1) : 0
          if (kind === 'rock') {
            const isOn = attack.t < WARN
            c.fillStyle = isOn ? '#e8291c55' : '#0002'
            c.beginPath()
            c.ellipse(attack.x, FLOOR + 6, 150, 24, 0, 0, Math.PI * 2)
            c.fill()
          }
          monster(c, foe.x, FLOOR, { t: io.T, hurt: foe.hurt, mad: attack ? 1 : 0, arm: kind === 'high' ? swing : 0, tail: kind === 'low' ? swing : 0, down: Boolean(final) })
          mech(c, me.x, {
            step: me.step,
            left: me.left,
            right: me.right,
            shield: shieldAt(),
            charge,
            hurt: me.hurt,
            draw() {
              const crewmen = io.roles.map(role => role.id)
              const gap = Math.min(58, 176 / crewmen.length)
              crewmen.forEach((id, k) => io.seat(c, id, (k - (crewmen.length - 1) / 2) * gap, -326 + (k % 2) * 14, crewmen.length > 4 ? 21 : 25))
            },
          })
          if (beam > 0) {
            line(c, me.x + 34, FLOOR - 190, foe.x - 130, FLOOR - 200, 40 * beam * 2.2, '#5cf2ff')
            line(c, me.x + 34, FLOOR - 190, foe.x - 130, FLOOR - 200, 18 * beam * 2.2, '#fff')
          }
          for (const q of flying) {
            line(c, q.x - 46, q.y, q.x - 12, q.y, 14, '#ff8c1a')
            box(c, q.x - 14, q.y - 10, 44, 20, 10, PAPER, 5)
          }
          if (kind === 'rock' && attack.t < WARN + 0.1) disc(c, attack.x, 130 + (FLOOR - 230) * clamp((attack.t - WARN + 0.5) / 0.5, 0, 1), 66, '#8d879c', 9)
          if (attack && !attack.isDone) {
            const { text } = WAVES[kind]
            box(c, 470, 118, 660, 96, 40, kind === 'rock' ? '#ff8c1a' : '#3b6cff', 7)
            txt(c, text, 800, 168, 56, { col: '#fff' })
            box(c, 510, 222, 580 * (1 - attack.t / WARN) + 20, 14, 7, RED)
          }
          if (charge > 0) ring(c, me.x, FLOOR - 190, 48, charge, charge >= 1 ? GRN : '#5cf2ff')
          if (charge >= 1) txt(c, 'Лазер готов!', me.x, 300, 36, { col: '#1f8fb8', st: '#fff' })
          if (final) {
            txt(c, 'ВСЕ ВМЕСТЕ!', 800, 210, 110, { col: RED, st: '#fff' })
            txt(c, `Зажмите все кнопки разом! ${Math.ceil(final.left)}`, 800, 300, 42, { st: '#fff' })
            ring(c, 800, 420, 60, together / FINAL, GRN)
          } else {
            box(c, 1000, 850, 560, 34, 17, PAPER, 5)
            box(c, 1006, 856, Math.max(22, (548 * foe.hp) / beastMax), 22, 11, '#8a4fc9')
          }
        })
      },
    }
  },
})
