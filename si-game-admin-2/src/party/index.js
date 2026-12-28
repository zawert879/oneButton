import { keyLabel } from '@/utils/keys'
import { face, fit, rr, txt } from './core/draw'
import { bindInput, press, release, setNow } from './core/input'
import { clamp, esc, rank, rnd } from './core/math'
import { P, clearPlayer } from './core/players'
import { allowSound, getMute, setMute, snd, tune } from './core/sound'
import { COL, GRN, H, INK, NAMES, PAPER, RED, TAU, W, calm } from './core/theme'
import { loadFonts } from './fonts'
import { GAMES } from './games'
import { MARKUP, cellMarkup } from './markup'
import { assignSlots, slotCodes } from './slots'

const TITLE = 'Одна кнопка'
const CUP_LENGTH = 7
const POINTS = [10, 7, 5, 4, 3, 2]
const LABEL_LENGTH = 14
const RENAME_DELAY_MS = 450
const CONFIRM_MS = 3000
const CATEGORIES = [
  ['', 'Все'],
  ['live', 'Выжить'],
  ['war', 'Битвы'],
  ['race', 'Гонки'],
  ['aim', 'Меткость'],
  ['mind', 'Внимание'],
  ['sly', 'Хитрость'],
  ['team', 'Команды'],
]
const MODIFIER_CODE = /^(Alt|Control|Meta|Shift)/

const gameById = id => GAMES.find(game => game.id === id)

const shorten = name => (name.length > LABEL_LENGTH ? `${name.slice(0, LABEL_LENGTH - 1)}…` : name)

const setName = (p, full) => {
  p.full = full
  p.name = shorten(full.trim() || NAMES[p.i])
}

const drawPreview = (canvas, game) => {
  const c = fit(canvas, 320, 180)
  c.fillStyle = game.bg
  c.fillRect(0, 0, 320, 180)
  game.pic(c)
}

const createDealer = () => {
  let bag = []
  return () => {
    const dealt = []
    while (dealt.length < CUP_LENGTH) {
      if (bag.length === 0) {
        bag = GAMES.map(game => game.id)
          .filter(id => !dealt.includes(id))
          .sort(() => Math.random() - 0.5)
      }
      dealt.push(bag.pop())
    }
    return dealt
  }
}

export const createParty = (root, options) => {
  root.innerHTML = MARKUP
  P.forEach(clearPlayer)

  const $ = name => root.querySelector(`#party-${name}`)
  const listeners = new AbortController()
  const timers = new Set()
  const canvas = $('canvas')
  const over = $('over')
  const deal = createDealer()
  const removedIds = new Set()

  let phase = 'lobby'
  let time = 0
  let lastFrame = 0
  let frameId = 0
  let context = null
  let roster = null
  let round = null
  let game = null
  let isCup = false
  let queue = []
  let playing = new Set()
  let ready = new Set()
  let confetti = []
  let podium = []
  let countdown = 0
  let category = ''

  const later = (callback, delay) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      callback()
    }, delay)
    timers.add(timer)
    return timer
  }
  const cancel = timer => {
    clearTimeout(timer)
    timers.delete(timer)
  }

  const active = () => P.filter(p => p.on)
  const people = () => active().filter(p => !p.bot)

  const saveScores = () => {
    const scores = P.filter(p => p.id).map(p => ({ playerId: p.id, value: p.score }))
    if (scores.length > 0) options.onScores(scores)
  }

  const clearScores = () => {
    P.forEach(p => {
      p.score = 0
    })
    saveScores()
  }

  const cells = P.map((p, i) => {
    const element = document.createElement('div')
    element.className = 'pl off'
    element.innerHTML = cellMarkup(i)
    $('box').append(element)
    const button = element.querySelector('.btn')
    const input = element.querySelector('input')
    let renameTimer = null

    const saveName = () => {
      if (renameTimer === null) return
      cancel(renameTimer)
      renameTimer = null
      if (p.id) options.onRename(p.id, p.full.trim())
    }

    input.placeholder = NAMES[i]
    input.oninput = () => {
      setName(p, input.value)
      if (renameTimer !== null) cancel(renameTimer)
      renameTimer = later(saveName, RENAME_DELAY_MS)
    }
    input.onblur = () => {
      saveName()
      input.value = p.full.trim()
    }
    input.onkeydown = event => {
      if (event.key === 'Enter') input.blur()
    }

    button.onpointerdown = event => {
      allowSound()
      try {
        button.setPointerCapture(event.pointerId)
      } catch {}
      press(i, event.timeStamp)
    }
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => release(i)
    button.oncontextmenu = event => event.preventDefault()
    button.onkeydown = event => {
      if ((event.key === ' ' || event.key === 'Enter') && phase === 'lobby' && !event.repeat) {
        event.preventDefault()
        event.stopPropagation()
        press(i)
        later(() => release(i), 120)
      }
    }
    element.querySelector('.x').onclick = () => {
      const { id } = p
      clearPlayer(p)
      if (id) {
        removedIds.add(id)
        options.onRemove(id)
      }
      renderLobby()
    }

    return {
      element,
      input,
      canvas: button.firstChild,
      key: element.querySelector('kbd'),
      score: element.querySelector('.sc'),
      drawn: '',
      caption: '',
    }
  })

  const applyRoster = () => {
    if (!roster) return
    const present = roster.filter(player => !removedIds.has(player.id))
    const slots = assignSlots(
      present,
      P.map(p => p.id),
    )
    const codes = slotCodes(slots)
    slots.forEach((player, i) => {
      const p = P[i]
      if (!player) {
        if (p.id) clearPlayer(p)
        return
      }
      if (p.id !== player.id) p.saved = null
      Object.assign(p, { id: player.id, code: codes[i], on: true, bot: false })
      if (document.activeElement !== cells[i].input) setName(p, player.name)
      if (player.partyScore !== p.saved) p.score = p.saved = player.partyScore
    })
  }

  const renderLobby = () => {
    const count = active().length
    const extra = (roster?.length ?? 0) - P.length
    $('cup').disabled = count < 2
    $('bot').disabled = count >= P.length
    $('zero').disabled = P.every(p => p.score === 0)
    $('reset').disabled = count === 0
    $('need').textContent =
      count < 2
        ? 'Нужны хотя бы двое. Не хватает людей? Добавь бота.'
        : extra > 0
          ? `Места хватает на ${P.length} игроков, остальные (${extra}) пропускают`
          : ''
    $('games')
      .querySelectorAll('button')
      .forEach(button => {
        button.disabled = count < 2
      })
    P.forEach((p, i) => {
      const cell = cells[i]
      const isPerson = p.on && !p.bot
      cell.element.classList.toggle('off', !p.on)
      cell.element.classList.toggle('bot', p.bot)
      cell.key.textContent = p.bot ? 'бот' : keyLabel(p.code)
      cell.input.disabled = !isPerson
      if (document.activeElement !== cell.input) cell.input.value = isPerson ? p.full : ''
      cell.drawn = ''
    })
  }

  const resize = () => {
    const bounds = canvas.getBoundingClientRect()
    const density = Math.min(2, devicePixelRatio || 1)
    if (!bounds.width) return
    canvas.width = Math.round(bounds.width * density)
    canvas.height = Math.round(bounds.height * density)
    context = canvas.getContext('2d')
  }

  const show = name => {
    const isLobby = name === 'lobby'
    phase = name
    time = 0
    ready.clear()
    root.classList.toggle('play', !isLobby)
    root.classList.remove('live')
    $('lobby').hidden = !isLobby
    $('stage').hidden = isLobby
    $('quit').hidden = isLobby
    $('back').hidden = !isLobby
    $(isLobby ? 'slot' : 'bar').append($('box'))
    over.innerHTML = ''
    over.hidden = true
    $('title').textContent = isLobby || !game ? TITLE : game.name
    if (isLobby) {
      applyRoster()
      renderLobby()
    } else {
      resize()
    }
  }

  const showCard = (html, className = '') => {
    over.hidden = false
    over.innerHTML = `<div class="card ${className}">${html}</div>`
  }

  const showIntro = id => {
    applyRoster()
    game = gameById(id)
    const players = active()
    show('intro')
    round = game.make(players)
    playing = new Set(players)
    showCard(
      `<canvas class="pic"></canvas><div><h2>${game.name}</h2><p><b>${game.key}</b></p><p>${game.rule}</p><div class="row"><button type="button" class="go">Начать</button></div><p class="hint">Или нажмите каждый свою кнопку, когда готовы.</p></div>`,
      'in',
    )
    drawPreview(over.querySelector('canvas'), game)
    const current = game
    over.querySelector('.go').onclick = () => goNext('intro', current)
  }

  const startCountdown = () => {
    over.hidden = true
    root.classList.add('live')
    phase = 'count'
    time = 0
    countdown = 0
  }

  const startRound = () => {
    phase = 'play'
    time = 0
    P.forEach(p => {
      if (p.bot && p.down) release(p.i)
    })
  }

  const showResult = () => {
    const rows = []
    let ahead = 0
    P.forEach(p => {
      if (p.bot) release(p.i)
    })
    for (const group of round.over) {
      for (const p of group) {
        const added = POINTS[ahead] || 1
        p.score += added
        rows.push({ p, added, place: ahead + 1, note: round.note(p) })
      }
      ahead += group.length
    }
    saveScores()
    show('result')

    const [winners] = round.over
    const heading = winners.length < 2 ? 'Победа: ' : game.team && round.over.length > 1 ? 'Победили: ' : 'Ничья: '
    const names = winners
      .slice(0, 3)
      .map(p => p.name)
      .join(', ')
    const others = winners.length > 3 ? ` и ещё ${winners.length - 3}` : ''
    const nextLabel = !isCup ? 'Ещё раз' : queue.length > 0 ? `Дальше: ${gameById(queue[0]).name}` : 'Награждение'
    const items = rows.map(
      ({ p, added, place, note }) =>
        `<li><b>${place}</b><canvas data-i="${p.i}"></canvas><div>${esc(p.name)}<small>${note}</small></div><em>+${added}</em></li>`,
    )
    showCard(
      `<h2>${heading}${esc(names)}${others}</h2><ol class="res">${items.join('')}</ol><div class="row"><button type="button" class="go">${nextLabel}</button>${isCup ? '' : '<button type="button" class="other">Другая игра</button>'}</div>`,
    )
    over.querySelectorAll('.res canvas').forEach(element => {
      face(fit(element, 44, 44), 22, 20, 19, P[element.dataset.i])
    })
    const current = game
    over.querySelector('.go').onclick = () => goNext('result', current)
    if (!isCup) over.querySelector('.other').onclick = () => show('lobby')
    tune()
  }

  const showFinal = () => {
    game = null
    show('final')
    $('title').textContent = 'Награждение'
    podium = rank(active(), p => p.score).slice(0, 3)
    confetti = calm
      ? []
      : Array.from({ length: 120 }, (_, k) => ({
          x: rnd(0, W),
          y: rnd(-900, 0),
          speed: rnd(120, 320),
          size: rnd(12, 26),
          color: COL[k % COL.length],
          angle: rnd(0, 6),
        }))
    over.hidden = false
    over.innerHTML = '<div class="home"><button type="button" class="go">В начало</button></div>'
    over.querySelector('.go').onclick = () => show('lobby')
    tune()
  }

  const goNext = (from, fromGame) => {
    if (from !== phase || fromGame !== game) return
    if (phase === 'intro') {
      startCountdown()
    } else if (phase === 'result') {
      if (!isCup) showIntro(game.id)
      else if (queue.length > 0) showIntro(queue.shift())
      else showFinal()
    }
  }

  const wake = p => {
    clearPlayer(p)
    p.on = true
    setName(p, NAMES[p.i])
    options.onAdd({ name: p.full, keyboardKey: p.code })
  }

  bindInput({
    press(i, at) {
      const p = P[i]
      if (p.down) return
      if (phase === 'lobby') {
        if (!p.on || p.bot) wake(p)
        p.down = true
        snd(300 + i * 45, 0.14, 'triangle', 0.14, 420 + i * 60)
        renderLobby()
        return
      }
      p.down = true
      if (phase === 'play' && playing.has(p)) {
        if (!round.over) round.press(p, at)
      } else if (p.on && ((phase === 'intro' && time > 0.5) || (phase === 'result' && time > 1.6))) {
        ready.add(p)
        snd(420 + i * 30, 0.1)
        if (people().every(person => ready.has(person))) {
          const from = phase
          const current = game
          later(() => goNext(from, current), 250)
        }
      }
    },
    release(i) {
      const p = P[i]
      if (!p.down) return
      p.down = false
      if (phase === 'play' && playing.has(p) && !round.over) round.release?.(p)
    },
  })

  const drawFinal = c => {
    const centers = [800, 470, 1130]
    const heights = [360, 250, 180]
    const colors = ['#ffe88a', '#e9ecf2', '#f0b98a']
    txt(c, 'Победители вечера', 800, 60, 64)
    podium.forEach((group, k) => {
      const x = centers[k]
      const y = 840 - heights[k]
      rr(c, x - 155, y, 310, heights[k], [24, 24, 0, 0])
      c.fillStyle = colors[k]
      c.fill()
      c.lineWidth = 6
      c.strokeStyle = INK
      c.stroke()
      txt(c, String(k + 1), x, y + 70, 90)
      txt(c, `${group[0].score} очк.`, x, y + 140, 34, { thin: 1 })
      const shown = group.slice(0, 4)
      const r = shown.length > 1 ? 70 / Math.sqrt(shown.length) + 10 : 88
      shown.forEach((p, j) => {
        const jump = calm ? 0 : Math.abs(Math.sin(time * 3 + k + j)) * (k ? 14 : 34)
        face(c, x + (j - (shown.length - 1) / 2) * r * 1.9, y - r * 0.96 - jump, r, p)
      })
      txt(c, group.map(p => p.name).join(', '), x, y - r * 2 - (k ? 28 : 54), 36, { max: 320, st: '#fff' })
    })
    for (const piece of confetti) {
      c.save()
      c.translate(piece.x, piece.y)
      c.rotate(piece.angle)
      c.fillStyle = piece.color
      c.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2)
      c.restore()
    }
  }

  const drawCells = () => {
    P.forEach((p, i) => {
      const cell = cells[i]
      const isDead = phase === 'play' && playing.has(p) && round.dead?.(p)
      const isReady = ready.has(p)
      const width = cell.canvas.clientWidth
      const caption = `${p.name}: ${p.score}`
      if (cell.caption !== caption) {
        cell.caption = caption
        cell.score.textContent = caption
      }
      const state = [p.on, p.down, isDead, isReady, width].join()
      if (state === cell.drawn || !width) return
      cell.drawn = state
      const c = fit(cell.canvas, 100, 100)
      face(c, 50, 46, 44, p, { sleep: !p.on, down: p.down, dead: isDead })
      if (!isReady) return
      c.fillStyle = GRN
      c.beginPath()
      c.arc(82, 18, 16, 0, TAU)
      c.fill()
      c.strokeStyle = '#fff'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(74, 18)
      c.lineTo(80, 25)
      c.lineTo(91, 11)
      c.stroke()
    })
  }

  const renderCategories = () => {
    $('tabs')
      .querySelectorAll('button')
      .forEach((button, k) => button.setAttribute('aria-pressed', String(CATEGORIES[k][0] === category)))
    $('games')
      .querySelectorAll('button')
      .forEach((button, k) => {
        button.hidden = category !== '' && GAMES[k].cat !== category
      })
  }

  const drawPreviews = () => {
    $('games')
      .querySelectorAll('button')
      .forEach((button, k) => drawPreview(button.firstChild, GAMES[k]))
  }

  const redrawLobby = () => {
    if (phase === 'lobby') drawPreviews()
    cells.forEach(cell => {
      cell.drawn = ''
    })
  }

  const update = timestamp => {
    const dt = clamp((timestamp - lastFrame) / 1000, 0, 0.05)
    lastFrame = timestamp
    setNow(timestamp)
    time += dt
    for (const p of P) {
      if (p.bot && p.up && (p.up -= dt) <= 0) {
        p.up = 0
        release(p.i)
      }
    }
    if (phase === 'count' && time >= 3) startRound()
    if (phase === 'count' && Math.floor(time) + 1 !== countdown) {
      countdown = Math.floor(time) + 1
      snd(440, 0.12, 'square', 0.08)
    }
    if (phase === 'play') {
      if (!round.over) {
        for (const p of playing) if (p.bot) round.ai(p, dt)
      }
      const wasOver = round.over
      round.update(dt)
      if (round.over) {
        if (!wasOver) time = 0
        if (time > 1.5) showResult()
      }
    }
    if (phase === 'final') {
      for (const piece of confetti) {
        piece.y += piece.speed * dt
        piece.angle += dt * 2
        if (piece.y > H + 20) piece.y = -20
      }
    }
  }

  const render = () => {
    if (phase !== 'lobby' && context) {
      const scale = Math.min(canvas.width / W, canvas.height / H)
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2)
      if (phase === 'final') {
        drawFinal(context)
      } else if (phase === 'count' || phase === 'play') {
        round.draw(context)
      }
      if (phase === 'count') {
        context.beginPath()
        context.arc(800, 430, 190, 0, TAU)
        context.fillStyle = PAPER
        context.fill()
        context.lineWidth = 14
        context.strokeStyle = INK
        context.stroke()
        txt(context, String(3 - Math.floor(Math.min(2.9, time))), 800, 442, 230, { col: RED })
      }
    }
    drawCells()
    $('focus').hidden = document.hasFocus()
  }

  const frame = timestamp => {
    update(timestamp)
    render()
    frameId = requestAnimationFrame(frame)
  }

  const confirmClick = (button, question, action) => {
    const label = button.textContent
    let timer = null
    const restore = () => {
      if (timer !== null) cancel(timer)
      timer = null
      button.textContent = label
      button.classList.remove('sure')
    }
    button.onblur = restore
    button.onclick = () => {
      if (timer === null) {
        button.textContent = question
        button.classList.add('sure')
        timer = later(restore, CONFIRM_MS)
        return
      }
      restore()
      action()
    }
  }

  const renderMute = () => {
    $('mute').textContent = getMute() ? 'Звук выключен' : 'Звук включён'
    $('mute').setAttribute('aria-pressed', String(getMute()))
  }

  CATEGORIES.forEach(([id, label]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.innerHTML = `${label} <i>${GAMES.filter(item => !id || item.cat === id).length}</i>`
    button.onclick = () => {
      category = id
      renderCategories()
    }
    $('tabs').append(button)
  })

  GAMES.forEach(item => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.id = item.id
    button.innerHTML = `<canvas></canvas><b>${item.name}</b>`
    button.onclick = () => {
      isCup = false
      showIntro(item.id)
    }
    $('games').append(button)
  })

  $('bot').onclick = () => {
    const p = P.find(item => !item.on)
    if (p) {
      p.on = p.bot = true
      renderLobby()
    }
  }
  confirmClick($('zero'), 'Точно обнулить?', () => {
    clearScores()
    renderLobby()
  })
  confirmClick($('reset'), 'Точно убрать всех?', () => {
    roster?.forEach(player => removedIds.add(player.id))
    P.forEach(clearPlayer)
    options.onReset()
    renderLobby()
  })
  $('cup').onclick = () => {
    clearScores()
    isCup = true
    queue = deal()
    showIntro(queue.shift())
  }
  $('quit').onclick = () => show('lobby')
  $('back').onclick = () => options.onExit()
  $('mute').onclick = () => {
    setMute(!getMute())
    renderMute()
  }
  $('full').onclick = () => {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    change?.catch(() => {
      $('full').textContent = 'Нажми F11'
    })
  }

  const { signal } = listeners
  addEventListener(
    'keydown',
    event => {
      allowSound()
      const isShortcut = (event.metaKey || event.ctrlKey || event.altKey) && !MODIFIER_CODE.test(event.code)
      if (event.target.tagName === 'INPUT' || isShortcut) return
      const i = P.findIndex(p => p.code === event.code)
      if (i >= 0) {
        event.preventDefault()
        if (!event.repeat) press(i, event.timeStamp)
        return
      }
      if (event.repeat) return
      if (event.code === 'Escape' && phase !== 'lobby') {
        show('lobby')
        return
      }
      const isNext = ['Space', 'Enter', 'NumpadEnter'].includes(event.code)
      if (isNext && (phase === 'intro' || phase === 'result') && time > 0.5) {
        event.preventDefault()
        goNext(phase, game)
      }
    },
    { signal },
  )
  addEventListener(
    'keyup',
    event => {
      const i = P.findIndex(p => p.code === event.code)
      if (i >= 0) release(i)
    },
    { signal },
  )
  addEventListener(
    'blur',
    () =>
      P.forEach(p => {
        if (!p.bot) release(p.i)
      }),
    { signal },
  )

  const observer = new ResizeObserver(() => {
    resize()
    redrawLobby()
  })
  observer.observe(root)
  observer.observe($('stage'))

  renderMute()
  renderCategories()
  show('lobby')
  drawPreviews()
  loadFonts(redrawLobby)
  frameId = requestAnimationFrame(frame)

  return {
    setPlayers(players) {
      roster = players
      if (phase === 'lobby') {
        applyRoster()
        renderLobby()
      }
    },
    destroy() {
      cancelAnimationFrame(frameId)
      listeners.abort()
      observer.disconnect()
      timers.forEach(clearTimeout)
      bindInput(null)
      root.className = root.className.replace(/\b(play|live)\b/g, '').trim()
      root.innerHTML = ''
    },
  }
}
