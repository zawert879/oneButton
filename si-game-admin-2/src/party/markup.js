export const MARKUP = `
<div id="party-focus" hidden>Щёлкни мышкой по странице, чтобы кнопки заработали</div>
<header>
  <h1 id="party-title">Одна кнопка</h1>
  <button type="button" id="party-mute"></button>
  <button type="button" id="party-full">На весь экран</button>
</header>
<main id="party-lobby">
  <section>
    <p class="lead" id="party-lead">Нажми свою кнопку, и твой персонаж проснётся. На клавиатуре это клавиши от A до L.</p>
    <div id="party-slot"></div>
    <p id="party-need"></p>
  </section>
  <section>
    <h2 id="party-count"></h2>
    <ol id="party-games"></ol>
  </section>
</main>
<section id="party-stage" hidden><canvas id="party-canvas"></canvas><div id="party-over"></div></section>
<div id="party-bar"><div id="party-box"></div></div>`

export const cellMarkup = i => `
<button type="button" class="btn" aria-label="Кнопка игрока ${i + 1}"><canvas></canvas></button>
<kbd></kbd>
<span class="nm"></span>
<span class="rl"></span>
<span class="sc"></span>`
