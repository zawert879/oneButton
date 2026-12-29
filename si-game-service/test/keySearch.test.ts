import { Event, KeySearchPhase, PartyMode, PartyPhase } from '../src/data'
import { Game } from '../src/entity/Game'
import { GameEvent } from '../src/events'
import type { EventUpdateKeySearch, EventUpdatePlayers, KeySearchState, ResponseGetGame } from '../src/types'
import { startServer, TestClient, type TestServer } from './helpers/server'

const FOUND_MS = 2000
const DONE_MS = 3000

describe('key search', () => {
  let game: Game
  let pushes: Array<KeySearchState | null>

  const idOf = (name: string): string => {
    const player = game.players.find(item => item.name === name)
    if (!player) {
      throw new Error(`no player ${name}`)
    }

    return player.id
  }

  const nameOf = (id: string | null | undefined): string | null => game.players.find(player => player.id === id)?.name ?? null
  const keys = () => game.players.map(player => `${player.name}: ${player.keyboardKey}`)
  const step = () => {
    const state = game.keySearch
    return state && [state.phase, nameOf(state.playerId), `${state.position}/${state.total}`]
  }

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] })
    game = new Game('Тест')
    pushes = []
    for (const [name, keyboardKey] of [['Коля', 'KeyA'], ['Оля', 'KeyB'], ['Вася', '']]) {
      game.addPlayer({ name, keyboardKey })
    }

    game.on(GameEvent.UpdateKeySearch, () => {
      pushes.push(game.keySearch)
    })
  })

  afterEach(() => {
    game.closeGame()
    expect(jest.getTimerCount()).toBe(0)
    jest.useRealTimers()
  })

  test('asks every player in turn, saves the keys and closes by itself', () => {
    game.startKeySearch()
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Коля', '1/3'])
    game.playerUsedButton('Space')
    expect(step()).toEqual([KeySearchPhase.Found, 'Коля', '1/3'])
    expect(game.keySearch).toMatchObject({ code: 'Space', ownerId: null })
    expect(keys()).toEqual(['Коля: Space', 'Оля: KeyB', 'Вася: '])

    game.playerUsedButton('KeyZ')
    expect(keys()[0]).toBe('Коля: Space')
    jest.advanceTimersByTime(FOUND_MS)
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Оля', '2/3'])
    expect(game.keySearch).toMatchObject({ code: null })
    game.playerUsedButton('KeyB')
    game.skipKeySearch()
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Вася', '3/3'])
    game.playerUsedButton('KeyV')
    jest.advanceTimersByTime(FOUND_MS)
    expect(step()).toEqual([KeySearchPhase.Done, null, '3/3'])
    jest.advanceTimersByTime(DONE_MS)
    expect(game.keySearch).toBeNull()
    expect(pushes.at(-1)).toBeNull()
    expect(keys()).toEqual(['Коля: Space', 'Оля: KeyB', 'Вася: KeyV'])
  })

  test('a key of a player who is not asked again is taken, a key of a player still waiting moves', () => {
    game.startKeySearch()
    game.playerUsedButton('KeyB')
    expect(keys()).toEqual(['Коля: KeyB', 'Оля: ', 'Вася: '])
    game.skipKeySearch()

    game.playerUsedButton('KeyB')
    expect(step()).toEqual([KeySearchPhase.Taken, 'Оля', '2/3'])
    expect(nameOf(game.keySearch?.ownerId)).toBe('Коля')
    expect(keys()).toEqual(['Коля: KeyB', 'Оля: ', 'Вася: '])
    game.playerUsedButton('KeyA')
    expect(step()).toEqual([KeySearchPhase.Found, 'Оля', '2/3'])
    expect(game.keySearch?.ownerId).toBeNull()
    expect(keys()).toEqual(['Коля: KeyB', 'Оля: KeyA', 'Вася: '])
  })

  test('one player: ends right after the key is found', () => {
    game.startKeySearch(idOf('Вася'))
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Вася', '1/1'])
    game.playerUsedButton('KeyA')
    expect(step()).toEqual([KeySearchPhase.Taken, 'Вася', '1/1'])
    game.playerUsedButton('KeyV')
    jest.advanceTimersByTime(FOUND_MS)
    expect(game.keySearch).toBeNull()
    expect(keys()).toEqual(['Коля: KeyA', 'Оля: KeyB', 'Вася: KeyV'])
  })

  test('Page Down and an empty code are not keys, a skipped player keeps the old key', () => {
    game.startKeySearch()
    game.playerUsedButton('PageDown')
    game.playerUsedButton('')
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Коля', '1/3'])
    game.skipKeySearch()
    game.stopKeySearch()
    expect(game.keySearch).toBeNull()
    expect(keys()).toEqual(['Коля: KeyA', 'Оля: KeyB', 'Вася: '])
  })

  test('removed players leave the search', () => {
    game.startKeySearch()
    game.skipKeySearch()
    game.playerUsedButton('KeyA')
    expect(step()).toEqual([KeySearchPhase.Taken, 'Оля', '2/3'])
    game.removePlayer(idOf('Коля'))
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Оля', '1/2'])
    game.removePlayer(idOf('Оля'))
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Вася', '1/1'])
    game.resetPlayers()
    expect(game.keySearch).toBeNull()
  })

  test('needs players, and stops when the host goes on', () => {
    expect(() => {
      game.startKeySearch('nobody')
    }).toThrow('Игрок не найден')
    game.startKeySearch()
    game.next()
    expect(game.keySearch).toBeNull()
    game.resetPlayers()
    expect(() => {
      game.startKeySearch()
    }).toThrow('Сначала добавьте игроков')
  })

  test('together: asks for both buttons, a quiz asks only for the first', () => {
    game.updatePlayer(idOf('Коля'), 'Коля', undefined, 'KeyK')
    game.startKeySearch()
    expect(game.keySearch).toMatchObject({ total: 3, isSecond: false })
    game.stopKeySearch()

    game.openParty(['rally'], PartyMode.Crew)
    game.startKeySearch()
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Коля', '1/4'])
    game.playerUsedButton('KeyK')
    jest.advanceTimersByTime(FOUND_MS)
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Коля', '2/4'])
    expect(game.keySearch?.isSecond).toBe(true)
    game.playerUsedButton('KeyK')
    expect(step()).toEqual([KeySearchPhase.Taken, 'Коля', '2/4'])
    expect(nameOf(game.keySearch?.ownerId)).toBe('Коля')
    game.playerUsedButton('Space')
    jest.advanceTimersByTime(FOUND_MS)
    expect(game.getPlayer(idOf('Коля'))).toMatchObject({ keyboardKey: 'KeyK', secondKey: 'Space' })
    expect(step()).toEqual([KeySearchPhase.Waiting, 'Оля', '3/4'])
    game.playerUsedButton('Space')
    expect(step()).toEqual([KeySearchPhase.Taken, 'Оля', '3/4'])
    game.stopKeySearch()

    game.startKeySearch(idOf('Вася'), true)
    expect(game.keySearch).toMatchObject({ isSecond: true, total: 1 })
    game.playerUsedButton('Enter')
    jest.advanceTimersByTime(FOUND_MS)
    expect(game.getPlayer(idOf('Вася'))?.secondKey).toBe('Enter')
  })

  test('party: presses do not join or make ready, a running game is not interrupted', () => {
    game.openParty(['duck'])
    game.startKeySearch(idOf('Вася'))
    game.playerUsedButton('KeyF')
    expect(game.players).toHaveLength(3)
    jest.advanceTimersByTime(FOUND_MS)
    expect(game.requireParty().state.seats[5]).toMatchObject({ name: 'Вася', code: 'KeyF' })

    game.next()
    game.startKeySearch()
    game.next()
    expect(game.keySearch).toBeNull()
    expect(game.requireParty().phase).toBe(PartyPhase.Play)
    expect(() => {
      game.startKeySearch()
    }).toThrow('Сначала доиграйте текущую игру')
  })
})

describe('key search over the socket', () => {
  let server: TestServer
  let clients: TestClient[] = []

  beforeAll(async () => {
    server = await startServer({ env: { ADMIN_TOKEN: 'secret' } })
  })

  afterEach(() => {
    for (const client of clients) {
      client.close()
    }

    clients = []
  })

  afterAll(async () => {
    await server.close()
  })

  const connect = async (gameId: string, token?: string): Promise<TestClient> => {
    const client = await new TestClient(server.base, token ? { token } : undefined).connected()
    clients.push(client)
    await client.request(Event.SelectGame, { gameId })
    return client
  }

  test('a press on any connected device counts, every screen sees the search, also after a reload', async () => {
    const gameId = server.app.defaultGame.id
    const host = await connect(gameId, 'secret')
    const tv = await connect(gameId)
    const laptop = await connect(gameId)
    await host.request(Event.AddPlayer, { name: 'Коля' })
    await host.request(Event.AddPlayer, { name: 'Оля' })

    expect(await tv.request(Event.StartKeySearch, {})).toEqual({})
    for (const client of [host, tv, laptop]) {
      // eslint-disable-next-line no-await-in-loop
      await client.waitFor<EventUpdateKeySearch>(Event.OnUpdateKeySearch, { match: data => data.keySearch?.phase === KeySearchPhase.Waiting })
    }

    await laptop.request(Event.KeyPress, { key: ' ', code: 'Space' })
    await tv.waitFor<EventUpdateKeySearch>(Event.OnUpdateKeySearch, { match: data => data.keySearch?.phase === KeySearchPhase.Found })
    await tv.waitFor<EventUpdatePlayers>(Event.OnUpdatePlayers, { match: data => data.updated.some(player => player.keyboardKey === 'Space') })
    await tv.request(Event.SkipKeySearch)
    await host.request(Event.KeyPress, { key: 'Enter', code: 'Enter' })

    const reloaded = await connect(gameId)
    const snapshot = await reloaded.request<ResponseGetGame>(Event.GetGame, { gameId })
    expect(snapshot.players.map(player => player.keyboardKey)).toEqual(['Space', 'Enter'])
    expect(snapshot.keySearch).toMatchObject({ phase: KeySearchPhase.Found, code: 'Enter', position: 2, total: 2 })

    const mark = host.mark()
    await tv.request(Event.StopKeySearch)
    await host.waitFor<EventUpdateKeySearch>(Event.OnUpdateKeySearch, { from: mark, match: data => data.keySearch === null })
  })
})
