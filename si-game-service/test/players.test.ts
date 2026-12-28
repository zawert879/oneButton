import fs from 'fs'
import path from 'path'
import { AckErrorCode, Event } from '../src/data'
import { AppState } from '../src/entity/AppState'
import { Game } from '../src/entity/Game'
import type { SavedPlayer } from '../src/entity/Player'
import { Roster } from '../src/entity/Roster'
import { GameEvent } from '../src/events'
import type { EventUpdatePlayers, Player, ResponseGetGames } from '../src/types'
import { brokenPlayersFile, openRoster, readPlayers, writePlayers } from '../src/utils/playersFile'
import { makeTempDir, siq4Entries, writeZip } from './helpers/fixtures'
import { type AppDirs, loadApp, startServer, TestClient, type TestServer } from './helpers/server'

const saved = (player: Partial<SavedPlayer>): SavedPlayer =>
  ({ id: '1', name: '', keyboardKey: '', score: 0, win: 0, lose: 0, partyScore: 0, ...player })

const flush = async () => new Promise<void>(resolve => {
  setImmediate(resolve)
})

describe('Roster', () => {
  test('every game of the application has the same players, a closed one gets no pushes', async () => {
    const appState = new AppState()
    const first = appState.newGame('Первая')
    const second = appState.newGame('Вторая')
    const pushes: EventUpdatePlayers[] = []
    second.on(GameEvent.UpdatePlayers, push => {
      pushes.push(push)
    })

    const vasya = first.addPlayer({ name: 'Вася', keyboardKey: 'KeyA' })
    expect(second.players).toEqual([vasya])
    vasya.setScore(300)
    expect(pushes).toEqual([
      expect.objectContaining({ added: [expect.objectContaining({ id: vasya.id, name: 'Вася', keyboardKey: 'KeyA' })] }),
      expect.objectContaining({ updated: [expect.objectContaining({ id: vasya.id, score: 300 })] }),
    ])

    await appState.closeGame(second.id)
    first.addPlayer()
    expect(pushes).toHaveLength(2)
    expect(appState.newGame('Третья').getPlayerByKey('KeyA')?.score).toBe(300)
  })

  test('a player removed in one game leaves the queue and the selector of the other', () => {
    const roster = new Roster()
    const game = new Game('Первая', roster)
    const player = game.addPlayer()
    game.setCurrentSelector(player.id)
    new Game('Вторая', roster).removePlayer(player.id)
    expect(game.players).toEqual([])
    expect(game.currentSelector).toBeNull()
  })

  test('resetScores clears the score of the quiz only, resetPlayers removes everybody at once', () => {
    const game = new Game('Тест')
    const vasya = game.addPlayer({ name: 'Вася' })
    const petya = game.addPlayer({ name: 'Петя' })
    vasya.win(100)
    petya.lose(100)
    game.setPartyScores([{ playerId: vasya.id, value: 17 }, { playerId: 'nope', value: 5 }])

    game.resetScores()
    expect(game.playersWithQueue.map(({ name, score, win, lose, partyScore }) => [name, score, win, lose, partyScore]))
      .toEqual([['Вася', 0, 0, 0, 17], ['Петя', 0, 0, 0, 0]])

    const pushes: EventUpdatePlayers[] = []
    game.on(GameEvent.UpdatePlayers, push => {
      pushes.push(push)
    })
    game.resetPlayers()
    expect(game.players).toEqual([])
    expect(pushes).toEqual([{ added: [], removed: [vasya.id, petya.id], updated: [], currentSelector: null }])
  })
})

describe('players file', () => {
  const newFile = (): string => path.join(makeTempDir('players-'), 'data', 'players.json')

  test('what is written is read back, no partial file is left', () => {
    const file = newFile()
    expect(readPlayers(file)).toEqual([])
    const players = [saved({ name: 'Вася «Кот»', keyboardKey: 'KeyA', score: -200, partyScore: 12 }), saved({ id: '2' })]
    writePlayers(file, players)
    expect(readPlayers(file)).toEqual(players)
    expect(fs.readdirSync(path.dirname(file))).toEqual(['players.json'])
  })

  test('missing fields get defaults', () => {
    const file = newFile()
    fs.mkdirSync(path.dirname(file))
    fs.writeFileSync(file, '{"players":[{"id":"1","name":"Вася"}]}')
    expect(readPlayers(file)).toEqual([saved({ name: 'Вася' })])
  })

  test.each(['', '{"players":', '[]', '{"players":[{"name":"Вася"}]}'])('a broken file %j is put aside and does not stop the server', content => {
    const file = newFile()
    fs.mkdirSync(path.dirname(file))
    fs.writeFileSync(file, content)
    expect(readPlayers(file)).toEqual([])
    expect(fs.existsSync(file)).toBe(false)
    expect(fs.readFileSync(brokenPlayersFile(file), 'utf8')).toBe(content)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(file), expect.any(String))
  })

  test('changes made together are written once', async () => {
    const file = newFile()
    const roster = openRoster(file)
    const rename = jest.spyOn(fs, 'renameSync')
    try {
      const player = roster.add({ name: 'Вася' })
      player.setKeyboardKey('KeyC')
      player.setScore(500)
      await flush()
      expect(rename).toHaveBeenCalledTimes(1)
    } finally {
      rename.mockRestore()
    }

    expect(openRoster(file).players.map(player => player.toSaved())).toEqual(roster.players.map(player => player.toSaved()))
  })

  test('a file that cannot be written does not break the game', async () => {
    const file = newFile()
    fs.mkdirSync(file, { recursive: true })
    const roster = new Roster()
    const player = roster.add({ name: 'Вася' })
    writePlayers(file, [player.toSaved()])
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(file), expect.any(String))
  })
})

describe('players over the socket', () => {
  let server: TestServer
  let dirs: AppDirs
  let client: TestClient

  const open = async () => {
    server = await startServer({ dirs })
    client = await new TestClient(server.base).connected()
    await client.request(Event.SelectGame, { gameId: server.app.appState.games[0].id })
  }

  const close = async () => {
    client.close()
    await server.close()
  }

  const players = async () => client.request<Player[]>(Event.GetPlayers)

  beforeEach(async () => {
    const root = makeTempDir('server-')
    dirs = { siqDir: path.join(root, 'siq'), packagesDir: path.join(root, 'packages'), uploadTmpDir: path.join(root, 'tmp') }
    for (const dir of Object.values(dirs)) {
      fs.mkdirSync(dir)
    }

    writeZip(path.join(dirs.siqDir, 'test4.siq'), siq4Entries())
    await open()
  })

  afterEach(close)

  test('players, keys and scores survive the exit from the game and a restart of the server', async () => {
    expect(await client.request(Event.AddPlayer, { name: ' Вася ', keyboardKey: 'KeyA' })).toEqual({})
    expect(await client.request(Event.AddPlayer, {})).toEqual({})
    const [vasya, second] = await players()
    expect(vasya).toMatchObject({ name: 'Вася', keyboardKey: 'KeyA' })
    await client.request(Event.UpdatePlayer, { playerId: second.id, name: 'Петя', keyboardKey: 'KeyB' })
    await client.request(Event.SelectPack, { file: 'test4.siq' })
    await client.request(Event.SetScorePlayer, { playerId: vasya.id, value: 700 })
    await client.request(Event.SetPartyScores, { scores: [{ playerId: second.id, value: 10 }] })
    const before = await players()
    expect(before.map(({ name, score, partyScore }) => [name, score, partyScore])).toEqual([['Вася', 700, 0], ['Петя', 0, 10]])

    await client.request(Event.Exit)
    const [next] = await client.request<ResponseGetGames>(Event.GetGames)
    await client.request(Event.SelectGame, { gameId: next.gameId })
    expect(await players()).toEqual(before)

    await close()
    await open()
    expect(server.config.PLAYERS_FILE).toBe(path.join(path.dirname(dirs.packagesDir), 'players.json'))
    expect(await players()).toEqual(before)
  })

  test('resetScores and resetPlayers are saved too', async () => {
    await client.request(Event.AddPlayer, { name: 'Вася', keyboardKey: 'KeyA' })
    const [vasya] = await players()
    await client.request(Event.SetScorePlayer, { playerId: vasya.id, value: 700 })
    await client.request(Event.SetWinPlayer, { playerId: vasya.id, value: 3 })
    expect(await client.request(Event.ResetScores)).toEqual({})
    await close()
    await open()
    expect(await players()).toEqual([{ ...vasya, score: 0, win: 0, lose: 0 }])

    expect(await client.request(Event.ResetPlayers)).toEqual({})
    await close()
    await open()
    expect(await players()).toEqual([])
  })

  test('bad payloads are refused', async () => {
    for (const [event, payload] of [
      [Event.AddPlayer, { name: 5 }],
      [Event.AddPlayer, { keyboardKey: 'x'.repeat(65) }],
      [Event.SetPartyScores, {}],
      [Event.SetPartyScores, { scores: [{ playerId: 'x', value: 'много' }] }],
    ] as Array<[Event, unknown]>) {
      // eslint-disable-next-line no-await-in-loop
      expect((await client.ackError(event, payload)).error).toBe(AckErrorCode.InvalidPayload)
    }

    expect(await players()).toEqual([])
  })
})

test('PLAYERS_FILE moves the file', () => {
  const file = path.join(makeTempDir('players-'), 'mine.json')
  writePlayers(file, [saved({ name: 'Вася', keyboardKey: 'KeyA' })])
  const { app, config } = loadApp({ env: { PLAYERS_FILE: file } })
  expect(config.PLAYERS_FILE).toBe(file)
  expect(app.defaultGame.players.map(player => player.name)).toEqual(['Вася'])
})
