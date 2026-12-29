import { PartyMode } from '@/data'
import { keyLabel } from '@/utils/keys'
import { drawPreview, gameById } from './catalog'
import { face, fit, rr, txt } from './core/draw'
import { bindInput, press, release, setNow } from './core/input'
import { clamp, rank, rnd } from './core/math'
import { P, clearPlayer, mainOf } from './core/players'
import { allowSound, getMute, setMute, snd, tune } from './core/sound'
import { COL, GRN, H, INK, PAPER, RED, TAU, W, calm } from './core/theme'
import { planOf } from './crew/kit'
import { labelOf } from './crew/roles'
import { crewFinal, crewIntro, crewResult } from './crew/views'
import { loadFonts } from './fonts'
import { MARKUP, cellMarkup } from './markup'
import { betView, gameName, gamesList, gamesTitle, introView, mirrorView, resultView } from './views'

const TITLE = 'Одна кнопка'
const CREW_TITLE = 'Вместе'
const LEAD = 'Нажми свою кнопку, и твой персонаж проснётся. На клавиатуре это клавиши от A до L.'
const CREW_LEAD =
  'Нажми свою кнопку, и твой персонаж проснётся. Можно взять две: зажми свою и нажми вторую, любую. Обе будут управлять одним героем.'
const LABEL_LENGTH = 14
const NOTE_LENGTH = 200
const BET_SECONDS = 20
const LAST_SECONDS = 5
const FINISH_PAUSE = 1.5
const CREW_PAUSE = 2.8
const LINK_HOLD = 600
const NEXT_CODE = 'PageDown'
const MODIFIER_CODE = /^(Alt|Control|Meta|Shift)/

const shorten = name => (name.length > LABEL_LENGTH ? `${name.slice(0, LABEL_LENGTH - 1)}…` : name)

export const createParty = (root, options) => {
  root.innerHTML = MARKUP
  P.forEach(clearPlayer)

  const $ = name => root.querySelector(`#party-${name}`)
  const listeners = new AbortController()
  const canvas = $('canvas')
  const over = $('over')

  let state = null
  let owner = 'free'
  let betEndsAt = 0
  let scene = ''
  let time = 0
  let lastFrame = 0
  let frameId = 0
  let context = null
  let game = null
  let round = null
  let report = null
  let playing = new Set()
  let confetti = []
  let podium = []
  let countdown = 0
  let plan = null
  let needText = ''
  let introSeats = ''
  const downAt = P.map(() => 0)

  const isCrew = () => state.mode === PartyMode.Crew

  const seedOf = () => [...(state.current ?? '')].reduce((sum, char) => sum * 31 + char.charCodeAt(0), state.played.length) % 1e6

  const cells = P.map((_, i) => {
    const element = document.createElement('div')
    element.className = 'pl off'
    element.innerHTML = cellMarkup(i)
    $('box').append(element)
    const button = element.querySelector('.btn')
    button.onpointerdown = event => {
      allowSound()
      try {
        button.setPointerCapture(event.pointerId)
      } catch {}
      press(i, event.timeStamp)
    }
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => release(i)
    button.oncontextmenu = event => event.preventDefault()
    return {
      element,
      canvas: button.firstChild,
      key: element.querySelector('kbd'),
      name: element.querySelector('.nm'),
      role: element.querySelector('.rl'),
      score: element.querySelector('.sc'),
      drawn: '',
    }
  })

  const paintFace = (element, p) => face(fit(element, 100, 100), 50, 46, 44, mainOf(p))

  const paint = () => {
    root.querySelectorAll('canvas[data-game]').forEach(element => drawPreview(element, element.dataset.game))
    root.querySelectorAll('canvas[data-face]').forEach(element => paintFace(element, P[element.dataset.face]))
    cells.forEach(cell => {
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

  const applySeats = () => {
    root.classList.toggle('crew', isCrew())
    state.seats.forEach((seat, i) => {
      const p = P[i]
      if (p.id !== (seat?.id ?? null) || p.second !== (seat?.isSecond ?? false)) clearPlayer(p)
      if (seat) {
        Object.assign(p, {
          id: seat.id,
          code: seat.code,
          on: true,
          bot: seat.isBot,
          second: seat.isSecond,
          name: shorten(seat.name),
          score: seat.score,
        })
      }
      const cell = cells[i]
      cell.element.classList.toggle('off', !p.on)
      cell.element.classList.toggle('bot', p.bot)
      cell.element.classList.toggle('second', p.second)
      cell.key.textContent = p.bot ? 'бот' : keyLabel(p.code)
      cell.name.textContent = p.name
      cell.score.textContent = isCrew() ? p.name : `${p.name}: ${p.score}`
      cell.drawn = ''
    })
  }

  const titleOf = () => (isCrew() ? CREW_TITLE : TITLE)

  const show = (name, title, html = '') => {
    const isLobby = name === 'lobby'
    scene = name
    time = 0
    root.classList.toggle('play', !isLobby)
    root.classList.toggle('live', name === 'count')
    $('lobby').hidden = !isLobby
    $('stage').hidden = isLobby
    $(isLobby ? 'slot' : 'bar').append($('box'))
    $('title').textContent = title
    over.innerHTML = html
    over.hidden = html === ''
    if (!isLobby) resize()
    paint()
  }

  const renderLobby = () => {
    const count = P.filter(p => p.on && !p.second).length
    const { queue, extraPlayers } = state
    $('title').textContent = titleOf()
    $('lead').textContent = isCrew() ? CREW_LEAD : LEAD
    $('count').textContent = gamesTitle(queue.length)
    $('games').innerHTML = gamesList(queue)
    needText =
      count < 2
        ? 'Нужны хотя бы двое'
        : extraPlayers > 0
          ? `Места хватает на ${P.length} игроков, остальные (${extraPlayers}) пропускают`
          : 'Все в сборе? Ведущий запускает игры с пульта.'
    $('need').textContent = needText
    paint()
  }

  const fillBets = items => {
    state.bets.forEach((bet, k) => {
      const target = P.find(p => p.id === bet.targetId)
      const element = items[k]?.querySelector('.target')
      if (!target || !element || element.dataset.id === target.id) return
      const isChange = Boolean(element.dataset.id)
      element.dataset.id = target.id
      element.firstChild.dataset.face = target.i
      element.lastChild.textContent = target.name
      paintFace(element.firstChild, target)
      if (isChange && !calm) {
        element.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 220)
      }
    })
  }

  const betItems = () => [...over.querySelectorAll('[data-player]')]

  const openBets = () => {
    show('bet', TITLE, betView(state))
    countdown = 0
    fillBets(betItems())
  }

  const updateBets = () => {
    const items = betItems()
    const isSame = items.map(item => item.dataset.player).join() === state.bets.map(bet => bet.playerId).join()
    if (isSame) fillBets(items)
    else openBets()
  }

  const startGame = () => {
    applySeats()
    game = gameById(state.current)
    if (!game) {
      sendReport({ step: state.step, places: [], notes: {}, ...(isCrew() && { team: { stars: 1, note: '' } }) })
      return
    }
    const players = P.filter(p => p.on)
    round = game.make(players, seedOf())
    playing = new Set(players)
    countdown = 0
    show('count', game.name)
  }

  const sendReport = next => {
    report = next
    options.onFinish(report)
  }

  const finishGame = () => {
    P.forEach(p => {
      if (p.bot) release(p.i)
    })
    scene = 'done'
    if (isCrew()) {
      const { stars, note } = round.over
      sendReport({ step: state.step, places: [], notes: {}, team: { stars, note: note.slice(0, NOTE_LENGTH) } })
      return
    }
    sendReport({
      step: state.step,
      places: round.over.map(group => group.map(p => p.id)),
      notes: Object.fromEntries([...playing].map(p => [p.id, String(round.note(p) ?? '').slice(0, NOTE_LENGTH)])),
    })
  }

  const showFinal = () => {
    const isTeam = isCrew()
    show('final', isTeam ? CREW_TITLE : 'Награждение', isTeam ? crewFinal(state) : '')
    podium = isTeam ? [] : rank(
      P.filter(p => p.on),
      p => p.score,
    ).slice(0, 3)
    confetti = calm || state.crew?.lives === 0
      ? []
      : Array.from({ length: 120 }, (_, k) => ({
          x: rnd(0, W),
          y: rnd(-900, 0),
          speed: rnd(120, 320),
          size: rnd(12, 26),
          color: COL[k % COL.length],
          angle: rnd(0, 6),
        }))
    tune()
  }

  const openIntro = () => {
    const players = P.filter(p => p.on)
    round = null
    if (!isCrew() || !gameById(state.current)) {
      show('intro', TITLE, introView(state))
      return
    }
    const found = planOf(gameById(state.current), players, seedOf())
    plan = found.plan
    show('intro', CREW_TITLE, crewIntro(state, found))
  }

  const phases = {
    lobby: {
      open() {
        show('lobby', titleOf())
        renderLobby()
      },
      update: renderLobby,
    },
    intro: {
      open() {
        introSeats = state.seats.map(seat => seat?.id).join()
        openIntro()
      },
      update() {
        const seats = state.seats.map(seat => seat?.id).join()
        if (isCrew() && seats !== introSeats) openIntro()
        introSeats = seats
      },
    },
    result: {
      open() {
        plan = null
        round = null
        show('result', isCrew() ? CREW_TITLE : 'Итоги', isCrew() ? crewResult(state) : resultView(state))
        if (!isCrew() || state.crew.results.at(-1)?.stars > 0) tune()
      },
    },
    bet: {
      open: openBets,
      update: updateBets,
    },
    final: {
      open: showFinal,
    },
  }

  const updatePlay = isNew => {
    if (isNew) {
      report = null
      scene = ''
    }
    if (owner === 'other') {
      if (scene !== 'mirror') show('mirror', gameName(state.current), mirrorView())
    } else if (owner === 'mine' && (scene === '' || scene === 'mirror')) {
      startGame()
    } else if (owner === 'mine' && report) {
      options.onFinish(report)
    }
  }

  const holderAt = (at, except) => {
    const held = P.filter(p => p !== except && p.down && p.on && !p.bot && !p.second && at - downAt[p.i] >= LINK_HOLD)
    return held.length === 1 ? held[0] : null
  }

  const link = (holder, code) => {
    snd(660, 0.2, 'triangle', 0.14, 990)
    options.onLink(holder.code, code)
  }

  const linkUnknown = event => {
    const holder = scene === 'lobby' && isCrew() ? holderAt(event.timeStamp, null) : null
    if (!holder || !event.code || event.code === NEXT_CODE) return
    event.preventDefault()
    link(holder, event.code)
  }

  const updateNeed = timestamp => {
    const holder = isCrew() ? holderAt(timestamp, null) : null
    const text = holder ? `${holder.name}, теперь нажми вторую кнопку` : needText
    if ($('need').textContent !== text) $('need').textContent = text
  }

  const labelFor = p => {
    if (!isCrew() || !p.on) return ''
    if (round) return round.label(p)
    return plan ? labelOf(plan, p) : ''
  }

  bindInput({
    press(i, at) {
      const p = P[i]
      if (p.down) return
      p.down = true
      downAt[i] = at
      if (scene === 'play') {
        if (playing.has(p) && !round.over) round.press(p, at)
        return
      }
      if (scene === 'count' || scene === 'done' || scene === 'final') return
      if (owner === 'other') options.onClaim()
      const holder = scene === 'lobby' && isCrew() ? holderAt(at, p) : null
      if (holder && (!p.on || p.bot || p.id === holder.id)) {
        link(holder, p.code)
        return
      }
      if (scene === 'lobby') snd(300 + i * 45, 0.14, 'triangle', 0.14, 420 + i * 60)
      else if (p.on) snd(420 + i * 30, 0.1)
      options.onPress(p.code)
    },
    release(i) {
      const p = P[i]
      if (!p.down) return
      p.down = false
      if (scene === 'play' && playing.has(p) && !round.over) round.release?.(p)
    },
  })

  const drawFinal = c => {
    const centers = [800, 470, 1130]
    const heights = [360, 250, 180]
    const colors = ['#ffe88a', '#e9ecf2', '#f0b98a']
    if (!isCrew()) txt(c, 'Победители вечера', 800, 60, 64)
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
    const isPlay = scene === 'play' || scene === 'done'
    P.forEach((p, i) => {
      const cell = cells[i]
      const label = scene === 'lobby' ? '' : labelFor(p)
      if (cell.role.textContent !== label) cell.role.textContent = label
      const isDead = isPlay && playing.has(p) && round.dead?.(p)
      const isReady = p.on && state.ready.includes(p.id)
      const width = cell.canvas.clientWidth
      const look = [p.on, p.down, isDead, isReady, width].join()
      if (look === cell.drawn || !width) return
      cell.drawn = look
      const c = fit(cell.canvas, 100, 100)
      face(c, 50, 46, 44, mainOf(p), { sleep: !p.on, down: p.down, dead: isDead })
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

  const updateClock = () => {
    const left = clamp((betEndsAt - Date.now()) / 1000, 0, BET_SECONDS)
    const clock = over.querySelector('.clock')
    clock.style.setProperty('--left', `${(left / BET_SECONDS) * 360}deg`)
    const seconds = Math.ceil(left)
    if (seconds === countdown) return
    countdown = seconds
    clock.firstChild.textContent = seconds
    clock.classList.toggle('last', seconds <= LAST_SECONDS)
    if (seconds > 0 && seconds <= LAST_SECONDS) snd(440, 0.12, 'square', 0.08)
  }

  const updateRound = dt => {
    if (!round.over) {
      for (const p of playing) if (p.bot) round.ai(p, dt)
    }
    const wasOver = round.over
    round.update(dt)
    if (!round.over) return
    if (!wasOver) time = 0
    if (time > (isCrew() ? CREW_PAUSE : FINISH_PAUSE) && scene === 'play') finishGame()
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
    if (scene === 'count') {
      if (time >= 3) {
        scene = 'play'
        time = 0
      } else if (Math.floor(time) + 1 !== countdown) {
        countdown = Math.floor(time) + 1
        snd(440, 0.12, 'square', 0.08)
      }
    }
    if (scene === 'bet') updateClock()
    if (scene === 'lobby') updateNeed(timestamp)
    if (scene === 'play' || scene === 'done') updateRound(dt)
    if (scene === 'final') {
      for (const piece of confetti) {
        piece.y += piece.speed * dt
        piece.angle += dt * 2
        if (piece.y > H + 20) piece.y = -20
      }
    }
  }

  const render = () => {
    if (scene !== 'lobby' && context) {
      const scale = Math.min(canvas.width / W, canvas.height / H)
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2)
      if (scene === 'final') drawFinal(context)
      else if (scene === 'count' || scene === 'play' || scene === 'done') round.draw(context)
      if (scene === 'count') {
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
    if (state) {
      update(timestamp)
      render()
    }
    frameId = requestAnimationFrame(frame)
  }

  const renderMute = () => {
    $('mute').textContent = getMute() ? 'Звук выключен' : 'Звук включён'
    $('mute').setAttribute('aria-pressed', String(getMute()))
  }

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
      const i = isShortcut ? -1 : P.findIndex(p => p.code === event.code)
      if (i < 0) {
        if (!isShortcut && !event.repeat) linkUnknown(event)
        return
      }
      event.preventDefault()
      if (!event.repeat) press(i, event.timeStamp)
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
    paint()
  })
  observer.observe(root)
  observer.observe($('stage'))

  renderMute()
  loadFonts(paint)
  frameId = requestAnimationFrame(frame)

  return {
    setState(nextState, nextOwner, nextBetEndsAt) {
      const isNew = state?.step !== nextState.step
      state = nextState
      owner = nextOwner
      betEndsAt = nextBetEndsAt ?? 0
      if (state.phase === 'play') {
        updatePlay(isNew)
        return
      }
      applySeats()
      const phase = phases[state.phase]
      if (isNew) phase.open()
      else phase.update?.()
    },
    destroy() {
      cancelAnimationFrame(frameId)
      listeners.abort()
      observer.disconnect()
      bindInput(null)
      root.className = root.className.replace(/\b(play|live)\b/g, '').trim()
      root.innerHTML = ''
    },
  }
}
