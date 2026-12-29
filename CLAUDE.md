# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Память проекта

Все файлы памяти хранятся в:

```
.claude/memory/
```

Перед началом работы читай корневой индекс:

```
.claude/memory/MEMORY.md
```

Он содержит ссылки на все категории:
- **project/** — обзор игры и репо, статус модулей
- **dev/** — команды и окружение, архитектура сервера и протокола, фронтенд, формат .siq
- **infra/** — CI и десктопные релизы (Windows + macOS)
- **plans/** — бэклог улучшений по аудиту, статусы задач
- **rules/** — жёсткие правила проекта, лучшие практики Claude Code

Аудит с file:line — `docs/AUDIT-2026-09-18.md`.

---

## Ключевые правила (подробнее в rules/global.md)

- Не читать `.env` файлы без явного разрешения
- Не добавлять комментарии в код (исходники, скрипты, конфиги, workflow). Служебные директивы (`eslint-disable…`, `@ts-expect-error`) — только когда без них не проходит линт/typecheck
- Не добавлять `Co-Authored-By` в коммиты
- Только zsh, никаких PowerShell-скриптов; скрипты сборки — на Node (`scripts/*.js`)
- Тег `v*` = публичный релиз (GitHub Release с DMG для macOS и установщиком Windows) — только по явной просьбе
- Рабочие документы (планы, аудиты, отчёты) — в `docs/` (кроме этого `CLAUDE.md` — он живёт в корне)

---

## Проект

**oneButton** — игры для компании в одной комнате, у каждого своя кнопка: «Своя игра» по `.siq`-пакам, мини-игры «Одна кнопка» и командный режим «Вместе».
До 2026-12-28 приложение называлось SI Game; каталоги репо, `SIGAME_*`, `app: 'sigame'` в `/api/health` и ключи localStorage
остались со старым именем — это внутренние метки, в интерфейсе их нет. Один Node-процесс отдаёт REST, socket.io
и собранный статический фронтенд (порт `PORT`, по умолчанию 4000). Поставка — нативное окно запуска на Tauri 2
(`launcher/`: DMG для macOS arm64/x64, NSIS-установщик Windows x64), внутри которого сервер работает сайдкаром;
отдельные бинарники сервера и Docker не публикуются.

| Каталог | Стек | Назначение |
|---|---|---|
| `si-game-service/` | Koa 2, socket.io 4, zod, TS (commonjs), Jest | Игровой сервер; состояние игр в памяти, игроки — в `players.json` |
| `si-game-admin-2/` | Next.js 14.2 pages router, `output: 'export'`, antd 5, Tailwind 3, zustand | Весь UI: экран игроков `/player/<id>`, пульт ведущего `/admin/<id>` (там же мини-игры «Одна кнопка») |
| `common/` | TS | `data.ts` — рантайм-enum'ы протокола, `types.ts` — типы запросов/ответов/пушей |
| `launcher/` | Tauri 2 (Rust, `src-tauri/`), статический HTML/CSS/JS (`src/`) | Окно запуска: сайдкар-сервер, QR и адрес для ТВ, пульт, экран игроков в Chrome/Edge, брандмауэр Windows |

## Команды

Node **24** (root `engines`), Yarn **1 (classic)**. В корне нет зависимостей и workspaces — ставить в каждом приложении:
`yarn install --frozen-lockfile` в `si-game-service/` и в `si-game-admin-2/`.

```zsh
yarn build          # (корень) next export → tsc сервиса → копия si-game-admin-2/out в si-game-service/dist/public
yarn start          # (корень) собранный сервер
yarn package:win    # (корень) build + @yao-pkg/pkg → release/onebutton.exe
yarn package:mac    # (корень) → release/onebutton-macos-arm64|x64 (+ .tar.gz), ad-hoc codesign — только на macOS
yarn package:all    # сайдкар для лаунчера: node scripts/package.js <mac-arm64|mac-x64|win> --sidecar [--skip-build]
yarn smoke          # (корень) после build: поднимает сервер и проверяет страницы, ассеты, REST, socket.io
yarn launcher:mac   # build → сайдкары → tauri build → release/oneButton-<v>-macos-arm64|x64.dmg (локально CI=true, иначе Finder-скрипт DMG)
yarn launcher:win   # только на Windows → release/oneButton-<v>-windows-x64.exe (портативный: сервер зашит внутрь)
yarn launcher:dev   # tauri dev с сайдкаром этой машины
yarn launcher:icons # иконки из launcher/src-tauri/icons/source.svg

# launcher/src-tauri/ (Rust в ~/.cargo/bin)
cargo fmt --check && cargo clippy --target aarch64-apple-darwin --all-targets -- -D warnings && cargo test

# si-game-service/
yarn dev            # node --watch + ts-node
yarn typecheck
yarn lint           # eslint 8 + xo, включая test/
yarn test           # jest; один файл: yarn test test/rest.test.ts; по имени: yarn test -t "<name>"

# si-game-admin-2/
yarn dev            # next dev :3000 + NEXT_PUBLIC_SERVER_URL=http://localhost:4000 в .env.local
yarn typecheck
yarn lint           # next lint
yarn build          # static export → out/
```

Проверка изменения: `yarn typecheck && yarn lint` в затронутом приложении, `yarn test` для сервиса,
`yarn build && yarn smoke` в корне (`yarn smoke <бинарник>` проверяет упакованный exe/mac-бинарник).
CI: `check.yml` — то же на PR; `build.yml` — check + матрица лаунчера (macOS arm64/x64, Windows x64) в артефакты
`onebutton-launcher-*` на каждый push; `release.yml` — релиз DMG и установщика по тегу `v*`.

Env сервера: `PORT`, `ADMIN_TOKEN` (opt-in защита управления), `SIQ_DIR`, `PACKAGES_DIR`, `PLAYERS_FILE`,
`FRONTEND_STATIC_DIR` (`si-game-service/src/config.ts`, читаются один раз при импорте). Упакованный бинарник по умолчанию хранит данные не в cwd,
а в `~/Library/Application Support/SIGame` / `%LOCALAPPDATA%\SIGame` (или `siq/` рядом с исполняемым файлом, если он там есть).

## Архитектура — что не видно из одного файла

- **Сборка.** Сервис компилирует и `../common`, поэтому точка входа — `dist/si-game-service/src/index.js`.
  Рантайм-импорты `common/data` — только относительным путём; `@common/types` — только `import type`.
  Во фронтенде `next.config.js` включает `experimental.externalDir` (common вне приложения) и server-only
  webpack externals для `rc-*`/`@ant-design/*` `/es/` (иначе падает пререндер после ESM-импортов antd).
- **Static export + SPA-fallback.** Koa отдаёт `/admin/<id>` → `admin.html`, `/player/<id>` → `player.html`
  (путь с расширением или `/_next/*` без файла → 404). Страницы — тонкие обёртки без `getStaticProps`: id берёт
  `useRouteGameId` (`utils/route.ts`), тело — `components/screens/AdminScreen.tsx` / `PlayerScreen.tsx`.
  `/`, `/admin/`, `/player/` без id редиректят на первую игру (`FirstGameRedirect`).
- **Протокол.** Без handshake. Клиент (`si-game-admin-2/src/client/`, синглтон `client`) шлёт `selectGame(id)`,
  запросы — `socket.timeout(ms).emitWithAck`; после реконнекта сам повторяет `selectGame`. Сервер создаёт
  `Controller` на соединение; **каждый** запрос получает ack — ответ или `AckError {error: AckErrorCode}`.
  Обработчики — таблица `[Event, handler]` в `Controller.handlers()`, общая обёртка делает admin-проверку,
  zod-валидацию (`src/schema.ts`), проверку выбранной игры и ack.
- **Admin-токен (opt-in).** При заданном `ADMIN_TOKEN` мутирующие события и `POST /api/upload`,
  `DELETE /api/packs` требуют токен (`socket.handshake.auth.token` / заголовок `x-admin-token`). Публичные:
  getGames, getGame, selectGame, getPlayers, getSettings, keyPress, answerHtml, start/skip/stopKeySearch. Клиент берёт `?token=` из URL и хранит в localStorage.
- **Домен.** `Game` один управляет потоком вопросов (open/close/pages) и явно обновляет `SiqPackage.currentQuestion`
  перед пушем экрана — никаких двух подписчиков на одно событие и `process.nextTick`. Экраны:
  Screensaver → ThemeList → RoundName → ThemeListInRound → Table → [QuestionPreparation] → Question → Table → Results.
  Снимок для reload и payload пушей строит `Game.getScreenData()`. `Question.isAvailable === true` — вопрос ещё не сыгран.
- **HTML-страницы и мини-игры паков.** iframe всегда с непрозрачным origin (`sandbox="allow-scripts"`, без `allow-same-origin`):
  код пака не видит наш localStorage с токеном, а сервер отказывает `Origin: null` во всём `/api`, кроме `/api/files`, и в socket.io
  (`src/api/packPages.ts`) — не ослаблять. ТВ (`question/HtmlStage.tsx`) говорит со страницей по `postMessage` (`utils/htmlGame.ts`,
  протокол `si:media-control` / `si:media-event` из SIOnline). В вопросе с `answerType` `client` клавиатуру получает первый в очереди,
  результат уходит публичным `answerHtml`; сервер принимает его только от текущей страницы и первого в очереди. На пульте та же
  страница идёт без звука и ничего не сообщает.
- **Игроки.** Один `Roster` (`entity/Roster.ts`) на сервер, общий для всех `Game`: «Выход» и новый пак
  их не трогают. `utils/playersFile.ts` пишет каждое изменение в `PLAYERS_FILE` (по умолчанию `players.json` рядом с
  `PACKAGES_DIR`, запись через `.part` + rename) и читает при старте; нечитаемый файл откладывается в `players.json.broken`.
  `resetPlayers` удаляет всех, `resetScores` обнуляет очки и счётчики «Своей игры»; очки «Одной кнопки» — отдельное поле
  `partyScore`.
- **Поиск кнопок.** `entity/KeySearch.ts` (создаёт `Game.startKeySearch(playerId?)`): по очереди ждёт нажатия каждого игрока, пуш —
  `onUpdateKeySearch`, снимок — `getGame().keySearch`. Пока поиск идёт, все `keyPress` с любого устройства уходят в него, а не в игру.
  Кнопка уже спрошенного (или не участвующего) игрока — «занята», кнопка ещё ждущего переходит к нажавшему. `next()` поиск
  останавливает, во время мини-игры он не запускается. UI — `components/keys/`: плашка `KeySearchStage` на ТВ, `KeySearchModal`
  на пульте; клавиши обе перехватывают через `useKeySearchInput` (window, capture), в том числе Enter и пробел.
- **«Одна кнопка».** Экран `Screen.Party`; состояние целиком на сервере в `entity/Party.ts` (создаёт `Game.openParty`), пуш —
  `onUpdateParty` со всем состоянием. Этапы: `lobby → intro → play → result → bet → intro … → final`; `step` растёт при каждом
  переходе. Ведущий правит очередь игр (`setPartyGames` — только ещё не сыгранные) и идёт дальше обычным `next`; intro и result
  проходят и сами, когда кнопку нажали все. Ставки: между играми, 20 с, от трёх игроков, на себя нельзя, +1 балл за победителя.
  Места за столом (12, клавиши A–L) раздаёт `utils/partySeats.ts`, на время игры они заморожены. Боты — тоже на сервере.
  Саму игру считает страница ТВ и присылает места через `finishPartyGame`; принимает сервер только от экрана, занявшего сцену
  (`claimPartyStage`, id живёт до перезагрузки страницы), остальные показывают заглушку. Оба запроса публичные: у ТВ нет токена.
- **«Вместе» (кооператив).** Та же `Party` с `mode: PartyMode.Crew`, без ставок и личных очков; своё состояние — `entity/Crew.ts`: три общих
  сердца, звёзды 0–3 за игру (0 звёзд — минус сердце, сердца кончились — финал). `CREW_GAMES` в `common/data.ts` — сколько людей нужно
  каждой игре: колода берёт подходящие по `min`/`max` и ставит последней `CREW_FINALE`, а перед стартом меняет те, на которые людей не хватает.
  У игрока бывает вторая кнопка — `Player.secondKey`, любая клавиша, хранится в `players.json`, вне «Вместе» не действует. Меняют её поле на
  пульте (`updatePlayer`), поиск кнопок (`startKeySearch` с `isSecond`), `setPartyHands` (раздать по две всем или убрать) и публичный
  `linkPartyButton` — жест на ТВ (держать свою и нажать вторую). Первая кнопка важнее: занятая ею клавиша у второй снимается (`Roster`). Итог ТВ шлёт тем же `finishPartyGame` в поле `team`.
- **Начальные экраны.** `components/start/`: пульт — `HostStart` (выбор «Своя игра» / «Одна кнопка» / «Вместе» → `QuizSetup` с игроками и паками
  либо `client.openParty(games, mode)`), ТВ — `TvStart` (QR и те же три режима). Оформление общее с «Одной кнопкой»: обёртка `FunPage`
  (тема antd `theme/funTheme.ts`) и `styles/fun.css`; пульт «Одной кнопки» и экраны ошибок — в ней же. Экраны самой «Своей игры» синие.
- **Логотип.** Герой-кнопка на звезде и табличка с названием, надпись в контурах. Исходники — `docs/logo/` (`onebutton.svg` полный,
  `onebutton-wide.svg` для шапок); копии горизонтального — `si-game-admin-2/public/logo.svg` (компонент `start/Logo.tsx`) и
  `launcher/src/logo.svg`. Иконка приложения — `launcher/src-tauri/icons/source.svg`, после правки `yarn launcher:icons` и копия
  `icon.ico` в `si-game-admin-2/public/favicon.ico`; `favicon.svg` — упрощённый герой для вкладки. Картинки README — `docs/readme/`.
- **Адрес в QR на ТВ.** ТВ часто открыт по `127.0.0.1` (так его открывает лаунчер), поэтому адрес для кода берёт `hooks/useShareOrigin.ts`:
  на loopback — из `GET /api/addresses` (`getLanCandidates`, обновляется раз в 10 с), иначе `location.origin`. Выбранную в окне
  запуска сеть лаунчер передаёт как `/player/?host=<адрес>`; адрес не из списка сервера игнорируется.
- **Код «Одной кнопки».** `src/party/` — обычный JS без React: `index.js` (`createParty(root, options).setState(...)`), `views.js`
  (разметка экранов), `catalog.js` (список игр для пульта), `core/`, `games/<id>.js`. React-часть — `components/party/`:
  `PartyStage` (ТВ), `PartyHost` (пульт). Каталог трогает `window` при загрузке, поэтому пульт подключает его через `dynamic`
  без SSR. Стили ТВ — `styles/party.css`, всё под `.party`.
  Игры «Вместе» — `crew/games/<id>.js` через `crew({...})` из `crew/kit.js`: игра описывает роли (`roles(n, b)`, у роли одна или две
  подписи кнопок), `press(id, key)`, `auto(id)` и `io.win(stars, note)`; роли по кнопкам раздаёт `crew/roles.js`, пустые ведёт автопилот.
- **Фронтенд-состояние.** Один zustand-store `store/game.ts` на экран; `hooks/useGameConnection.ts` делает
  `selectGame` + `getGame`, применяет пуши строго по порядку и перезагружает снимок после реконнекта.
  Дельты `onUpdatePlayers` сливает только `store/players.ts`.
- **Вёрстка.** Любой текст из пака или имени игрока выводится через `components/FitText.tsx` (подбирает шрифт под блок,
  ниже минимума — прокрутка); группы одинакового текста (цены табло, варианты ответа) — `useUniformFit`. ТВ: `PlayerScreen` —
  `fixed inset-0` flex-колонка (панель игроков → полоса цены → `main` на всю остаток), экраны `h-full`, никаких `vh`-высот
  внутри. Пульт: адаптивная страница со sticky-шапкой (меню, название экрана по-русски из `utils/screens.ts`, прогресс);
  «Далее» — в строке действий под превью экрана (`components/admin/HostActions.tsx`: отвечающий, ✕/✓, кнопка с подписью
  следующего шага, клавиша PageDown); на телефоне — вертикальная прокрутка, таблица игроков всегда доступна. Полосу цены на ТВ
  (`player/QuestionScore.tsx`) не менять — пользователь доволен её размером.
- **Экран ответа на ТВ.** Сервер шлёт `isAnswer` (страница с `isMarker` и все после неё). На таких страницах ТВ подсвечивает правильный
  вариант (`question/AnswerOptions.tsx`), а под картинкой, видео или звуком подписывает первый правильный ответ (`utils/answer.ts`
  `answerCaption`; не для вариантов, точки на картинке и если ответ уже есть в тексте страницы).
- **Окно запуска.** `launcher/src-tauri` запускает сайдкар `onebutton-server` (pkg-сборка сервера) с `SIGAME_LAUNCHER=1` и
  `SIQ_DIR`/`PACKAGES_DIR` из `paths.rs`: macOS — `~/oneButton`, Windows и Linux — папка рядом с исполняемым файлом
  (если туда нельзя писать — `%LOCALAPPDATA%\oneButton` / `~/Library/Application Support/oneButton`); паки лежат в `<данные>/siq`,
  служебное — в `<данные>/data`. Папка со старым именем (`~/SI Game`, `SIGame`) при первом запуске
  переименовывается целиком (`renamed`), паки из других старых мест переносит `Paths::adopt_legacy_packs`.
  Сборка Windows — один портативный exe: сервер сжат zstd и зашит в бинарник (фича Cargo `embedded-server`,
  `scripts/launcher.js` кладёт `launcher/src-tauri/embedded/onebutton-server.zst`), при первом запуске распаковывается
  в `<данные>/data` по метке версии. Сервер в этом режиме
  пишет в stdout `SIGAME_READY|SIGAME_STATUS|SIGAME_FAILED {json}` (`src/launcherStatus.ts`), считает сокеты по `auth.role`
  (`player`/`admin`, ставит `client/index.ts`) и завершается, когда закрыт stdin. Rust держит `LauncherState` и шлёт окну
  событие `launcher-state`; команды — `commands.rs`. Контракт — конец `docs/LAUNCHER-PLAN.md`.
- **Паки.** `.siq` в `SIQ_DIR`; при старте пака медиа распаковываются в `PACKAGES_DIR/run-<pid>-<uuid>/<gameId>/`
  (чистятся только каталоги завершённых запусков) и раздаются как `/api/files/<gameId>/<Images|Audio|Video>/<name>`
  с поддержкой HTTP Range (URL строит `utils/api.ts` `mediaUrl`). Поддерживаются SIQ 5
  (`params`) и SIQ 4 (`scenario/atom`), старые и новые имена типов. Файлы, нужные вопросам, проверяет
  `GET /api/packs/integrity?file=` (по одному паку за раз, кэш по mtime/size), итог — в списке паков. Детали — `.claude/memory/dev/siq_format.md`.

### Новое socket-событие

1. Значение в enum `Event` — `common/data.ts`.
2. Request/Response/Payload и ветка `Dao` — `common/types.ts`.
3. Сервер: zod-схема в `src/schema.ts` (типизирована `z.ZodType<RequestX>`) + строка в `Controller.handlers()`;
   для пуша — `GameEvent` в `src/events.ts` и слушатель в `Controller` (`_gameListeners`).
4. Клиент: метод в `client/Client.ts`; для пуша — обработчик в `useGameConnection` + action в `store/game.ts`.

## Подводные камни

- Поля ввода в UI — из `components/override/` (`Input`, `InputNumber`): глобальный `keydown` (`hooks/useKeyPress.tsx`)
  шлёт нажатия как кнопки игроков (одиночные Ctrl/Alt/Cmd тоже кнопки); поля ввода, автоповтор и сочетания-шорткаты он игнорирует.
  Клавиши хранятся как `KeyboardEvent.code`, показываются через `keyLabel` (`utils/keys.ts`).
- Правильный ответ (`winPlayer`) сбрасывает очередь нажавших и выключает кнопки; «Повторить вопрос» включает снова.
- `selectPack` отвечает только после распаковки медиа — у клиента для него таймаут 180 с.
- Медиа. Каждая смена страницы вопроса сбрасывает состояние плеера на сервере в «играет с 0» (после пуша страницы), снимок
  `getGame` несёт `media` с позицией на момент запроса. ТВ и пульт запускают аудио/видео сами (`components/MediaPlayer.tsx`),
  пульт без звука по умолчанию и сообщает серверу только действия ведущего (расхождение больше 1 с или другое play/pause) —
  иначе будет эхо-петля. Chrome не даёт запускать звук до первого клика/клавиши на странице, а беззвучный автозапуск
  разрешает только `<video>`: ТВ показывает подсказку (`components/SoundUnlock.tsx`) и после нажатия догоняет пульт.
- «Следующий/Предыдущий раунд» на краях пака — `GameError`, кнопки в меню блокируются по `progress`.
- Windows-exe сервера: метаданные «oneButton» и иконку `scripts/package.js` ставит `resedit-cli` на копию базового Node из
  кэша pkg-fetch до упаковки (`PKG_NODE_PATH`); правка готового exe ломает приложенный payload. Запрос брандмауэра Windows
  называет свои правила по FileDescription («oneButton»), поэтому правило лаунчера называется «oneButton server».
- Обрывы соединения клиентом (EPIPE, ECONNRESET при перемотке медиа) Koa не печатает — `app.on('error')` в `src/app.ts`
  регистрируется до `app.callback()`, иначе Koa добавит свой обработчик со стеком.
- XML-парсер работает с `parseTagValue: false`: тексты пака всегда строки.
- Jest-тесты сервиса (456) собирают `.siq`-фикстуры на лету (`test/helpers`); конфиг читается при импорте, поэтому env
  выставляется до `require` модулей приложения.
- Порт: сервер проверяет его до `listen` (`src/portGuard.ts`); если `PORT` не задан и 4000 занят — `/api/health` чужого
  процесса, затем 4001–4010, затем любой свободный. Баннер печатает реальный порт и две ссылки: для ТВ и для ведущего.
