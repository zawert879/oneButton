export enum SystemEvent {
  Connection = 'connection',
  Connect = 'connect',
  Disconnect = 'disconnect',
}

export enum Screen {
  Initial = 'Initial',
  ThemeList = 'ThemeList',
  ThemeListInRound = 'ThemeListInRound',
  RoundName = 'RoundName',
  Table = 'Table',
  Question = 'Question',
  QuestionPreparation = 'QuestionPreparation',
  Screensaver = 'Screensaver',
  Results = 'Results',
  Party = 'Party',
}

export enum PartyPhase {
  Lobby = 'lobby',
  Intro = 'intro',
  Play = 'play',
  Result = 'result',
  Bet = 'bet',
  Final = 'final',
}

export enum PartyMode {
  Solo = 'solo',
  Crew = 'crew',
}

export const CREW_LIVES = 3

export const CREW_STARS = 3

export const CREW_FINALE = 'robot'

export const CREW_GAMES: ReadonlyArray<{ id: string, min: number, max: number }> = [
  { id: 'rally', min: 2, max: 6 },
  { id: 'panzer', min: 3, max: 8 },
  { id: 'sub', min: 3, max: 7 },
  { id: 'plane', min: 2, max: 6 },
  { id: 'crane', min: 2, max: 6 },
  { id: 'fire', min: 3, max: 7 },
  { id: 'pirates', min: 4, max: 7 },
  { id: 'train', min: 3, max: 6 },
  { id: 'horse', min: 2, max: 12 },
  { id: 'climb', min: 2, max: 12 },
  { id: 'waiter', min: 2, max: 12 },
  { id: 'bike', min: 2, max: 12 },
  { id: 'halves', min: 2, max: 12 },
  { id: 'knight', min: 2, max: 12 },
  { id: 'serpent', min: 2, max: 8 },
  { id: 'sofa', min: 2, max: 12 },
  { id: 'net', min: 2, max: 8 },
  { id: 'maze', min: 2, max: 4 },
  { id: 'bricks', min: 2, max: 12 },
  { id: 'sketch', min: 2, max: 12 },
  { id: 'flipper', min: 2, max: 12 },
  { id: 'burger', min: 2, max: 12 },
  { id: 'planet', min: 2, max: 12 },
  { id: 'orchestra', min: 2, max: 12 },
  { id: 'count', min: 4, max: 12 },
  { id: 'alarm', min: 3, max: 12 },
  { id: 'bridge', min: 3, max: 12 },
  { id: 'robot', min: 2, max: 12 },
]

export enum KeySearchPhase {
  Waiting = 'waiting',
  Taken = 'taken',
  Found = 'found',
  Done = 'done',
}

export enum Event {
  NewGame = 'newGame',
  GetGames = 'getGames',
  GetGame = 'getGame',

  SelectGame = 'selectGame',
  SelectPack = 'selectPack',
  Exit = 'exit',
  Next = 'next',
  NextRound = 'nextRound',
  PreviousRound = 'previousRound',
  SelectQuestion = 'selectQuestion',
  RepeatQuestion = 'repeatQuestion',
  CancelQuestion = 'cancelQuestion',

  OnUpdatePlayers = 'onUpdatePlayers',
  OnUpdateMediaPlayer = 'onUpdateMediaPlayer',
  OnStartScreensaver = 'onStartScreensaver',
  OnStartQuestion = 'onStartQuestion',
  onStartQuestionPreparation = 'onStartQuestionPreparation',
  OnStartRoundName = 'onStartRoundName',
  OnStartTable = 'onStartTable',
  OnStartThemeList = 'onStartThemeList',
  OnStartThemeListInRound = 'onStartThemeListInRound',
  OnStartResults = 'onStartResults',
  OnUpdateScoreValue = 'onUpdateScoreValue',
  OnUpdateSettings = 'onUpdateSettings',
  OnUpdateQuestionPage = 'onUpdateQuestionPage',
  OnUpdateParty = 'onUpdateParty',
  OnUpdateKeySearch = 'onUpdateKeySearch',
  OnExit = 'onExit',

  AddPlayer = 'addPlayer',
  RemovePlayer = 'removePlayer',
  UpdatePlayer = 'updatePlayer',
  GetPlayers = 'getPlayers',
  SelectPlayer = 'selectPlayer',
  WinPlayer = 'winPlayer',
  LosePlayer = 'losePlayer',
  SetScorePlayer = 'setScorePlayer',
  SetWinPlayer = 'setWinPlayer',
  SetLosePlayer = 'setLosePlayer',
  ResetScores = 'resetScores',
  ResetPlayers = 'resetPlayers',
  UpdateMediaPlayer = 'updateMediaPlayer',

  SetScoreValue = 'setScoreValue',
  GetSettings = 'getSettings',
  SetScoreLittle = 'setScoreLittle',
  SetScoreBig = 'setScoreBig',
  SubmitScoreBigPlus = 'submitScoreBigPlus',
  SubmitScoreBigMinus = 'submitScoreBigMinus',
  SubmitScoreLittlePlus = 'submitScoreLittlePlus',
  SubmitScoreLittleMinus = 'submitScoreLittleMinus',
  OpenParty = 'openParty',
  CloseParty = 'closeParty',
  SetPartyGames = 'setPartyGames',
  SetPartyBots = 'setPartyBots',
  SetPartyHands = 'setPartyHands',
  LinkPartyButton = 'linkPartyButton',
  SkipPartyGame = 'skipPartyGame',
  RestartPartyGame = 'restartPartyGame',
  FinishPartyGame = 'finishPartyGame',
  ClaimPartyStage = 'claimPartyStage',
  KeyPress = 'keyPress',
  AnswerHtml = 'answerHtml',
  StartKeySearch = 'startKeySearch',
  SkipKeySearch = 'skipKeySearch',
  StopKeySearch = 'stopKeySearch',
  SetVolumeSettings = 'setVolumeSettings',
}

export enum RoundType {
  DEFAULT = 'default',
  FINAL = 'final',
}

export enum QuestionType {
  STAKE = 'stake',
  SECRET = 'secret',
  SECRET_PUBLIC_PRICE = 'secretPublicPrice',
  SECRET_NO_QUESTION = 'secretNoQuestion',
  NO_RISC = 'noRisk',
  DEFAULT = 'default',
}

export enum QuestionAnswerType {
  DEFAULT = 'default',
  Group = 'group',
  Point = 'point',
  Client = 'client',
}

export enum Knows {
  AFTER = 'after',
  BEFORE = 'before',
  NEVER = 'never',
}

export enum CostType {
  ACCURATE = 'accurate',
  STEP = 'step',
  BETWEEN = 'between',
  MIN_OR_MAX_IN_ROUND = 'minOrMaxInRound',
}

export enum SelectionModeType {
  EXCEPT_CURRENT = 'exceptCurrent',
  ANY = 'any',
}

export enum AckErrorCode {
  GameNotFound = 'GAME_NOT_FOUND',
  GameNotSelected = 'GAME_NOT_SELECTED',
  Unauthorized = 'UNAUTHORIZED',
  InvalidPayload = 'INVALID_PAYLOAD',
  Failed = 'FAILED',
}
