import { Event, PartyMode, SystemEvent } from '../data'
import { DEFAULT_REQUEST_TIMEOUT, Socket } from './Socket'
import { ClientErrorCode, RequestError } from './errors'
import type {
  Dao,
  RequestAnswerHtml,
  RequestFinishPartyGame,
  RequestUpdateMediaPlayer,
  ResponseGetGame,
  ResponseGetGames,
  ResponseGetPlayers,
  ResponseGetSettings,
  ResponseNewGame,
  ResponseVoid,
} from '../types'

const SELECT_PACK_TIMEOUT = 180_000
const KEY_PRESS_TIMEOUT = 5_000
const SERVER_DISCONNECT_RETRY_MS = 2_000

const newStageId = (): string => Array.from({ length: 2 }, () => Math.random().toString(36).slice(2)).join('')

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected'

type Listener = () => void

export class Client {
  public readonly stageId = newStageId()
  private status: ConnectionStatus
  private hasConnected: boolean
  private selectedGameId: string | null = null
  private resync: Promise<void> | null = null
  private readonly statusListeners = new Set<Listener>()
  private readonly reconnectListeners = new Set<Listener>()

  constructor(public readonly socket: Socket) {
    const io = socket.socketIo
    this.hasConnected = io.connected
    this.status = io.connected ? 'connected' : 'connecting'
    io.on(SystemEvent.Connect, this.handleConnect)
    io.on(SystemEvent.Disconnect, this.handleDisconnect)
    io.on('connect_error', this.handleConnectError)
  }

  public getStatus = (): ConnectionStatus => this.status

  public get selectedGame(): string | null {
    return this.selectedGameId
  }

  public subscribeStatus = (listener: Listener): (() => void) => {
    this.statusListeners.add(listener)
    return () => {
      this.statusListeners.delete(listener)
    }
  }

  public onReconnect(listener: Listener): () => void {
    this.reconnectListeners.add(listener)
    return () => {
      this.reconnectListeners.delete(listener)
    }
  }

  public on<T>(event: Event, handler: (payload: T) => void): () => void {
    this.socket.socketIo.on(event, handler)
    return () => {
      this.socket.socketIo.off(event, handler)
    }
  }

  private setStatus(status: ConnectionStatus) {
    if (this.status !== status) {
      this.status = status
      this.statusListeners.forEach(listener => listener())
    }
  }

  private handleConnect = () => {
    const isReconnect = this.hasConnected
    this.hasConnected = true
    this.setStatus('connected')
    if (!isReconnect) {
      return
    }
    const gameId = this.selectedGameId
    const resync: Promise<void> = gameId
      ? this.socket.send<ResponseVoid>({ type: Event.SelectGame, payload: { gameId } }).then(
        () => undefined,
        () => {
          if (this.selectedGameId === gameId) {
            this.selectedGameId = null
          }
        },
      )
      : Promise.resolve()
    this.resync = resync
    void resync.then(() => {
      if (this.resync === resync) {
        this.resync = null
      }
      this.reconnectListeners.forEach(listener => listener())
    })
  }

  private handleDisconnect = (reason: string) => {
    this.setStatus('disconnected')
    if (reason === 'io server disconnect') {
      setTimeout(() => {
        if (!this.socket.connected) {
          this.socket.socketIo.connect()
        }
      }, SERVER_DISCONNECT_RETRY_MS)
    }
  }

  private handleConnectError = () => {
    if (!this.socket.connected) {
      this.setStatus('disconnected')
    }
  }

  private waitForConnect(timeoutMs: number): Promise<void> {
    const io = this.socket.socketIo
    return new Promise((resolve, reject) => {
      const onConnect = () => {
        clearTimeout(timer)
        resolve()
      }
      const timer = setTimeout(() => {
        io.off(SystemEvent.Connect, onConnect)
        reject(new RequestError(ClientErrorCode.Disconnected))
      }, timeoutMs)
      io.once(SystemEvent.Connect, onConnect)
    })
  }

  private async request<T>(dao: Dao, timeoutMs: number = DEFAULT_REQUEST_TIMEOUT): Promise<T> {
    if (!this.socket.connected) {
      await this.waitForConnect(timeoutMs)
    }
    if (this.resync) {
      await this.resync
    }
    return this.socket.send<T>(dao, timeoutMs)
  }

  async getGames(): Promise<ResponseGetGames> {
    return this.request<ResponseGetGames>({ type: Event.GetGames, payload: {} })
  }

  async getGame(gameId: string): Promise<ResponseGetGame> {
    return this.request<ResponseGetGame>({ type: Event.GetGame, payload: { gameId } })
  }

  async newGame(gameName: string): Promise<ResponseNewGame> {
    return this.request<ResponseNewGame>({ type: Event.NewGame, payload: { gameName } })
  }

  async selectGame(gameId: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SelectGame, payload: { gameId } })
    this.selectedGameId = gameId
  }

  async selectPack(file: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SelectPack, payload: { file } }, SELECT_PACK_TIMEOUT)
  }

  async exit(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.Exit, payload: {} })
  }

  async next(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.Next, payload: {} })
  }

  async nextRound(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.NextRound, payload: {} })
  }

  async previousRound(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.PreviousRound, payload: {} })
  }

  async selectQuestion(questionId: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SelectQuestion, payload: { questionId } })
  }

  async repeatQuestion(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.RepeatQuestion, payload: {} })
  }

  async cancelQuestion(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.CancelQuestion, payload: {} })
  }

  async updateMediaPlayer(data: RequestUpdateMediaPlayer): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.UpdateMediaPlayer, payload: data })
  }

  keyPress(key: string, code: string): void {
    if (!this.socket.connected || !this.selectedGameId || this.resync) {
      return
    }
    this.socket.send<ResponseVoid>({ type: Event.KeyPress, payload: { key, code } }, KEY_PRESS_TIMEOUT).catch(() => undefined)
  }

  async answerHtml(answer: RequestAnswerHtml): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.AnswerHtml, payload: answer })
  }

  async startKeySearch(playerId?: string, isSecond?: boolean): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.StartKeySearch, payload: { playerId, isSecond } })
  }

  async skipKeySearch(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SkipKeySearch, payload: {} })
  }

  async stopKeySearch(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.StopKeySearch, payload: {} })
  }

  async getPlayers(): Promise<ResponseGetPlayers> {
    return this.request<ResponseGetPlayers>({ type: Event.GetPlayers, payload: {} })
  }

  async addPlayer(name?: string, keyboardKey?: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.AddPlayer, payload: { name, keyboardKey } })
  }

  async removePlayer(playerId: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.RemovePlayer, payload: { playerId } })
  }

  async updatePlayer(playerId: string, name: string, keyboardKey?: string, secondKey?: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.UpdatePlayer, payload: { playerId, name, keyboardKey, secondKey } })
  }

  async selectPlayer(playerId: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SelectPlayer, payload: { playerId } })
  }

  async winPlayer(playerId: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.WinPlayer, payload: { playerId } })
  }

  async losePlayer(playerId: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.LosePlayer, payload: { playerId } })
  }

  async setScorePlayer(playerId: string, value: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetScorePlayer, payload: { playerId, value } })
  }

  async setWinPlayer(playerId: string, value: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetWinPlayer, payload: { playerId, value } })
  }

  async setLosePlayer(playerId: string, value: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetLosePlayer, payload: { playerId, value } })
  }

  async resetScores(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.ResetScores, payload: {} })
  }

  async resetPlayers(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.ResetPlayers, payload: {} })
  }

  async openParty(games: string[], mode = PartyMode.Solo): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.OpenParty, payload: { games, mode } })
  }

  async closeParty(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.CloseParty, payload: {} })
  }

  async setPartyGames(games: string[]): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetPartyGames, payload: { games } })
  }

  async setPartyBots(count: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetPartyBots, payload: { count } })
  }

  async setPartyHands(count: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetPartyHands, payload: { count } })
  }

  async linkPartyButton(code: string, nextCode: string): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.LinkPartyButton, payload: { code, nextCode } })
  }

  async skipPartyGame(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SkipPartyGame, payload: {} })
  }

  async restartPartyGame(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.RestartPartyGame, payload: {} })
  }

  async finishPartyGame(result: Omit<RequestFinishPartyGame, 'stageId'>): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.FinishPartyGame, payload: { ...result, stageId: this.stageId } })
  }

  async claimPartyStage(force: boolean): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.ClaimPartyStage, payload: { stageId: this.stageId, force } })
  }

  async setScoreValue(value: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetScoreValue, payload: { value } })
  }

  async setScoreLittle(value: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetScoreLittle, payload: { value } })
  }

  async setScoreBig(value: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetScoreBig, payload: { value } })
  }

  async submitScoreBigPlus(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SubmitScoreBigPlus, payload: {} })
  }

  async submitScoreBigMinus(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SubmitScoreBigMinus, payload: {} })
  }

  async submitScoreLittlePlus(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SubmitScoreLittlePlus, payload: {} })
  }

  async submitScoreLittleMinus(): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SubmitScoreLittleMinus, payload: {} })
  }

  async getSettingsData(): Promise<ResponseGetSettings> {
    return this.request<ResponseGetSettings>({ type: Event.GetSettings, payload: {} })
  }

  async setVolumeSettings(player: number, admin: number): Promise<void> {
    await this.request<ResponseVoid>({ type: Event.SetVolumeSettings, payload: { player, admin } })
  }
}
