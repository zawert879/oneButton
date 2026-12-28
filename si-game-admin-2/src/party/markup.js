export const MARKUP = `
<div id="party-focus" hidden>Щёлкни мышкой по странице, чтобы кнопки заработали</div>
<header>
  <h1 id="party-title">Одна кнопка</h1>
  <button type="button" id="party-quit" hidden>Выйти</button>
  <button type="button" id="party-back">Своя игра</button>
  <button type="button" id="party-mute"></button>
  <button type="button" id="party-full">На весь экран</button>
</header>
<main id="party-lobby">
  <section>
    <p class="lead">Нажми свою кнопку, и твой персонаж проснётся. На клавиатуре это клавиши от A до L. Игроки общие со «Своей игрой».</p>
    <div id="party-slot"></div>
    <div class="row">
      <button type="button" id="party-bot">Добавить бота</button>
      <button type="button" id="party-zero">Обнулить счёт</button>
      <button type="button" id="party-reset">Сбросить игроков</button>
    </div>
  </section>
  <section>
    <div class="row top">
      <button type="button" class="go" id="party-cup">Турнир: 7 случайных игр</button>
      <span id="party-need"></span>
    </div>
    <div id="party-tabs" role="group" aria-label="Виды игр"></div>
    <div id="party-games"></div>
  </section>
</main>
<section id="party-stage" hidden><canvas id="party-canvas"></canvas><div id="party-over"></div></section>
<div id="party-bar"><div id="party-box"></div></div>`

export const cellMarkup = i => `
<button type="button" class="btn" aria-label="Кнопка игрока ${i + 1}"><canvas></canvas></button>
<kbd></kbd>
<input maxlength="40" aria-label="Имя игрока ${i + 1}" autocomplete="off">
<span class="sc"></span>
<button type="button" class="x" aria-label="Убрать игрока ${i + 1}">×</button>`
