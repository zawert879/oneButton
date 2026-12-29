import { CREW_LIVES, CREW_STARS } from '@/data'
import { keyLabel } from '@/utils/keys'
import { gameById } from '../catalog'
import { esc, word } from '../core/math'
import { P } from '../core/players'
import { labelOf, rolesOf } from './roles'

const STAR = 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5 1.3-7.2-5.2-5 7.1-.9z'
const HEART = 'M12 21.5C4.5 15.5 1.5 11.8 1.5 7.8c0-3.1 2.4-5.3 5.3-5.3 2.1 0 4 1.1 5.2 3 1.2-1.9 3.1-3 5.2-3 2.9 0 5.3 2.2 5.3 5.3 0 4-3 7.7-10.5 13.7z'
const ROOMY = 6
const LEAST_COLUMNS = 3
const MOST_COLUMNS = 6
const LEGEND = 0.85
const GREAT = 0.6

const icons = (path, name, count, total) =>
  `<span class="${name}" aria-label="${count} из ${total}">${Array.from(
    { length: total },
    (_, k) => `<svg viewBox="0 0 24 24" class="${k < count ? 'on' : ''}" style="--k:${k}"><path d="${path}"/></svg>`,
  ).join('')}</span>`

const starsRow = count => icons(STAR, 'stars', count, CREW_STARS)

const livesRow = count => icons(HEART, 'lives', count, CREW_LIVES)

export const starsTotal = ({ results }) => results.reduce((sum, row) => sum + row.stars, 0)

const crewNumber = ({ played, current, queue }) => `Игра ${played.length + 1} из ${played.length + (current ? 1 : 0) + queue.length}`

const memberRow = (plan, member) => {
  const roles = rolesOf(plan, member)
  const keys = member.slots.map(p => ({ code: member.bot ? 'бот' : keyLabel(p.code), label: labelOf(plan, p) }))
  const isSame = keys.length > 1 && keys.every(key => key.label === keys[0].label)
  const shown = isSame ? [{ code: [...new Set(keys.map(key => key.code))].join(' и '), label: keys[0].label }] : keys
  return `<li>
    <canvas data-face="${member.p.i}"></canvas>
    <div><b>${esc(member.name)}</b><span>${esc(roles)}</span></div>
    <p>${shown.map(key => `<span><kbd>${esc(key.code)}</kbd>${esc(key.label)}</span>`).join('')}</p>
  </li>`
}

export const crewIntro = (state, { members, plan, roles }) => {
  const game = gameById(state.current)
  const taken = new Set([...plan.binds.values()].map(bind => bind.role.id))
  const free = roles.filter(role => !taken.has(role.id)).map(role => role.name)
  return `<div class="card crew-in">
    <section>
      <canvas class="pic" data-game="${state.current}"></canvas>
      <p class="eyebrow">${crewNumber(state)} ${livesRow(state.crew.lives)}</p>
      <h2>${game.name}</h2>
      <p>${game.rule}</p>
    </section>
    <section>
      <ol class="${members.length > ROOMY ? 'tight' : ''}">${members.map(member => memberRow(plan, member)).join('')}</ol>
      ${free.length ? `<p class="auto">Автопилот: ${esc(free.join(', ').toLowerCase())}</p>` : ''}
    </section>
    <p class="hint">Всё понятно? Нажмите каждый свою кнопку.</p>
  </div>`
}

const RESULT_TITLES = ['Не вышло', 'Еле-еле справились', 'Хорошая работа', 'Идеально']

const lifeLine = (stars, lives) => {
  if (stars > 0) return ''
  if (lives === 0) return 'Сердца кончились'
  return `Минус сердце, осталось ${lives}`
}

export const crewResult = state => {
  const { lives, results } = state.crew
  const { stars, note } = results.at(-1) ?? { stars: 0, note: '' }
  const line = lifeLine(stars, lives)
  const total = starsTotal(state.crew)
  return `<div class="card crew-out" data-stars="${stars}">
    <p class="eyebrow">${crewNumber(state)}. ${gameById(state.current)?.name ?? ''}</p>
    ${starsRow(stars)}
    <h2>${RESULT_TITLES[stars]}</h2>
    <p>${esc(note)}</p>
    <div class="crew-line">${livesRow(lives)}<b>Всего ${total} ${word(total, 'звезда', 'звезды', 'звёзд')}</b></div>
    ${line ? `<p class="lost">${line}</p>` : ''}
    <p class="hint">Дальше? Нажмите каждый свою кнопку.</p>
  </div>`
}

const finalTitle = ({ lives }, share) => {
  if (lives === 0) return 'Сердца кончились'
  if (share >= LEGEND) return 'Легендарная команда!'
  return share >= GREAT ? 'Отличная команда!' : 'Вы справились!'
}

export const crewFinal = state => {
  const { results } = state.crew
  const total = starsTotal(state.crew)
  const most = results.length * CREW_STARS
  const people = P.filter(p => p.on && !p.second)
  return `<div class="card crew-end">
    <div class="heroes">${people.map(p => `<canvas data-face="${p.i}"></canvas>`).join('')}</div>
    <h2>${finalTitle(state.crew, most ? total / most : 0)}</h2>
    <p>${total} ${word(total, 'звезда', 'звезды', 'звёзд')} из ${most}</p>
    <ol style="--cols:${Math.min(MOST_COLUMNS, Math.max(LEAST_COLUMNS, results.length))}">${results.map(row => `<li><canvas class="pic" data-game="${row.game}"></canvas><b>${gameById(row.game)?.name ?? row.game}</b>${starsRow(row.stars)}</li>`).join('')}</ol>
  </div>`
}
