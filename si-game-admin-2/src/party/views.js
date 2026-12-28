import { gameById } from './catalog'
import { esc, word } from './core/math'
import { P } from './core/players'

const LIST_LENGTH = 12
const HEROES = 4
const ROOMY_ROWS = 7
const NAMED = 3

const playerById = id => P.find(p => p.id === id)

const faceOf = p => `<canvas data-face="${p.i}"></canvas>`

const nameList = players => {
  const names = players
    .slice(0, NAMED)
    .map(p => esc(p.name))
    .join(', ')
  return players.length > NAMED ? `${names} и ещё ${players.length - NAMED}` : names
}

export const gameName = id => gameById(id)?.name ?? id

export const gameNumber = ({ played, current, queue }) =>
  `Игра ${played.length + 1} из ${played.length + (current ? 1 : 0) + queue.length}`

export const gamesTitle = count => `Сегодня ${count} ${word(count, 'игра', 'игры', 'игр')}`

export const gamesList = queue => {
  const shown = queue.length > LIST_LENGTH ? queue.slice(0, LIST_LENGTH - 1) : queue
  const items = shown.map(
    (id, k) => `<li><canvas data-game="${id}"></canvas><b><i>${k + 1}</i>${gameName(id)}</b></li>`,
  )
  if (shown.length < queue.length) items.push(`<li class="more"><b>и ещё ${queue.length - shown.length}</b></li>`)
  return items.join('')
}

export const introView = state => {
  const game = gameById(state.current)
  return `<div class="card in"><canvas class="pic" data-game="${state.current}"></canvas><div>
    <p class="eyebrow">${gameNumber(state)}</p>
    <h2>${gameName(state.current)}</h2>
    <p><b>${game?.key ?? ''}</b></p>
    <p>${game?.rule ?? ''}</p>
    <p class="hint">Готовы? Нажмите каждый свою кнопку.</p>
  </div></div>`
}

export const mirrorView = () => `<div class="card">
  <h2>Игра идёт на другом экране</h2>
  <p>Чтобы играть здесь, нажми любую кнопку. Игра начнётся сначала.</p>
</div>`

const winnersTitle = (winners, isTeam, isDraw) => {
  if (winners.length === 1) return 'Победа'
  return isTeam && !isDraw ? 'Победили' : 'Ничья'
}

const betsLine = ({ bets, results }) => {
  if (bets.length === 0) return ''
  const lucky = results
    .filter(row => row.bonus > 0)
    .map(row => playerById(row.playerId))
    .filter(Boolean)
  return lucky.length > 0
    ? `<p class="lucky">Угадали победителя: ${nameList(lucky)}</p>`
    : '<p class="lucky none">Победителя никто не угадал</p>'
}

export const resultView = state => {
  const rows = state.results
    .map(row => ({ ...row, p: playerById(row.playerId) }))
    .filter(row => row.p)
    .sort((a, b) => b.p.score - a.p.score)
  const winners = rows.filter(row => row.place === 1).map(row => row.p)
  const title = winnersTitle(winners, gameById(state.current)?.team, winners.length === rows.length)
  const items = rows.map(({ p, place, points, bonus, note }) => {
    const rank = rows.findIndex(row => row.p.score === p.score) + 1
    return `<li>
      <b>${rank}</b>${faceOf(p)}
      <div>${esc(p.name)}<small>${place}-е место${note ? `, ${esc(note)}` : ''}</small></div>
      ${bonus > 0 ? `<i>ставка +${bonus}</i>` : ''}<em>+${points}</em><strong>${p.score}</strong>
    </li>`
  })
  return `<div class="sum">
    <section>
      <p class="eyebrow">${gameNumber(state)}. ${gameName(state.current)}</p>
      <div class="heroes" style="--heroes:${Math.min(winners.length, HEROES)}">${winners.slice(0, HEROES).map(faceOf).join('')}</div>
      <h2>${title}</h2>
      <p class="who">${nameList(winners)}</p>
      ${betsLine(state)}
    </section>
    <section class="card">
      <h2>Общий счёт</h2>
      <ol class="${rows.length > ROOMY_ROWS ? 'tight' : ''}">${items.join('')}</ol>
    </section>
    <p class="hint">Дальше? Нажмите каждый свою кнопку.</p>
  </div>`
}

export const betView = state => {
  const game = gameById(state.current)
  const cells = state.bets
    .map(bet => playerById(bet.playerId))
    .filter(Boolean)
    .map(
      p => `<li data-player="${p.id}">
        <div>${faceOf(p)}<span>${esc(p.name)}</span></div>
        <i></i>
        <div class="target"><canvas></canvas><span></span></div>
      </li>`,
    )
  return `<div class="bets">
    <div class="next">
      <canvas class="pic" data-game="${state.current}"></canvas>
      <div>
        <p class="eyebrow">${gameNumber(state)}</p>
        <h2>${gameName(state.current)}</h2>
        <p>${game?.key ?? ''}</p>
      </div>
      <div class="clock"><b></b></div>
    </div>
    <p class="ask"><b>Кто победит?</b> Кнопка меняет соперника. Угадаешь, получишь балл.</p>
    <ol data-count="${cells.length}">${cells.join('')}</ol>
  </div>`
}
