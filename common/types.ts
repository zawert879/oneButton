import type { AckErrorCode, CostType, Event, KeySearchPhase, PartyMode, PartyPhase, QuestionAnswerType, QuestionType, RoundType, Screen, SelectionModeType } from './data'

export type Dao = {
  type: Event.SelectPack;
  payload: RequestSelectPack;
} | {
  type: Event.GetGames;
  payload: {};
} | {
  type: Event.NewGame;
  payload: RequestNewGame;
} | {
  type: Event.GetGame;
  payload: RequestGetGame;
} | {
  type: Event.SelectGame;
  payload: RequestSelectGame;
} | {
  type: Event.AddPlayer;
  payload: RequestAddPlayer;
} | {
  type: Event.RemovePlayer;
  payload: RequestRemovePlayer;
} | {
  type: Event.UpdatePlayer;
  payload: RequestUpdatePlayer;
} | {
  type: Event.GetPlayers;
  payload: RequestVoid;
} | {
  type: Event.OnUpdatePlayers;
  payload: EventUpdatePlayers;
} | {
  type: Event.OnStartScreensaver;
  payload: EventStartScreensaver;
} | {
  type: Event.OnStartQuestion;
  payload: EventStartQuestion;
} | {
  type: Event.onStartQuestionPreparation;
  payload: EventStartQuestion;
} | {
  type: Event.OnStartRoundName;
  payload: EventStartRoundName;
} | {
  type: Event.OnStartTable;
  payload: EventStartTable;
} | {
  type: Event.OnStartThemeList;
  payload: EventStartThemeList;
} | {
  type: Event.OnStartThemeListInRound;
  payload: EventStartThemeListInRound;
} | {
  type: Event.OnStartResults;
  payload: EventStartResults;
} | {
  type: Event.Next;
  payload: RequestVoid;
} | {
  type: Event.Exit;
  payload: RequestVoid;
} | {
  type: Event.SelectQuestion;
  payload: RequestSelectQuestion;
} | {
  type: Event.SetScoreValue;
  payload: RequestSetScoreValue;
} | {
  type: Event.SetScoreLittle;
  payload: RequestSetScoreLittle;
} | {
  type: Event.SetScoreBig;
  payload: RequestSetScoreBig;
} | {
  type: Event.SubmitScoreBigPlus;
  payload: RequestVoid;
} | {
  type: Event.SubmitScoreBigMinus;
  payload: RequestVoid;
} | {
  type: Event.SubmitScoreLittlePlus;
  payload: RequestVoid;
} | {
  type: Event.SubmitScoreLittleMinus;
  payload: RequestVoid;
} | {
  type: Event.OnUpdateScoreValue;
  payload: EventUpdateScoreValue;
} | {
  type: Event.GetSettings;
  payload: RequestVoid;
} | {
  type: Event.OnUpdateQuestionPage;
  payload: EventUpdateQuestionPage;
} | {
  type: Event.OnExit;
  payload: EventExit;
} | {
  type: Event.WinPlayer;
  payload: RequestWinPlayer;
} | {
  type: Event.SelectPlayer;
  payload: RequestSelectPlayer;
} | {
  type: Event.LosePlayer;
  payload: RequestLosePlayer;
} | {
  type: Event.SetScorePlayer;
  payload: RequestSetScorePlayer;
} | {
  type: Event.SetWinPlayer;
  payload: RequestSetWinPlayer;
} | {
  type: Event.SetLosePlayer;
  payload: RequestSetLosePlayer;
} | {
  type: Event.ResetScores;
  payload: RequestVoid;
} | {
  type: Event.ResetPlayers;
  payload: RequestVoid;
} | {
  type: Event.OpenParty;
  payload: RequestOpenParty;
} | {
  type: Event.CloseParty;
  payload: RequestVoid;
} | {
  type: Event.SetPartyGames;
  payload: RequestPartyGames;
} | {
  type: Event.SetPartyBots;
  payload: RequestSetPartyBots;
} | {
  type: Event.SetPartyHands;
  payload: RequestSetPartyHands;
} | {
  type: Event.LinkPartyButton;
  payload: RequestLinkPartyButton;
} | {
  type: Event.SkipPartyGame;
  payload: RequestVoid;
} | {
  type: Event.RestartPartyGame;
  payload: RequestVoid;
} | {
  type: Event.AnswerHtml;
  payload: RequestAnswerHtml;
} | {
  type: Event.FinishPartyGame;
  payload: RequestFinishPartyGame;
} | {
  type: Event.ClaimPartyStage;
  payload: RequestClaimPartyStage;
} | {
  type: Event.OnUpdateParty;
  payload: EventUpdateParty;
} | {
  type: Event.KeyPress;
  payload: RequestKeyPress;
} | {
  type: Event.StartKeySearch;
  payload: RequestStartKeySearch;
} | {
  type: Event.SkipKeySearch;
  payload: RequestVoid;
} | {
  type: Event.StopKeySearch;
  payload: RequestVoid;
} | {
  type: Event.OnUpdateKeySearch;
  payload: EventUpdateKeySearch;
} | {
  type: Event.NextRound;
  payload: RequestVoid;
} | {
  type: Event.PreviousRound;
  payload: RequestVoid;
} | {
  type: Event.UpdateMediaPlayer;
  payload: RequestUpdateMediaPlayer;
} | {
  type: Event.OnUpdateMediaPlayer;
  payload: EventUpdateMediaPlayer;
} | {
  type: Event.SetVolumeSettings;
  payload: RequestSetVolumeSettings;
} | {
  type: Event.RepeatQuestion;
  payload: RequestVoid;
} | {
  type: Event.CancelQuestion;
  payload: RequestVoid;
} | {
  type: Event.OnUpdateSettings;
  payload: ResponseGetSettings;
}

export type AckError = {
  error: AckErrorCode;
  message?: string;
}

export type RequestWinPlayer = {
  playerId: string;
}
export type RequestSelectPlayer = {
  playerId: string;
}

export type RequestLosePlayer = {
  playerId: string;
}

export type RequestSetScorePlayer = {
  playerId: string;
  value: number;
}

export type RequestSetWinPlayer = {
  playerId: string;
  value: number;
}

export type RequestSetLosePlayer = {
  playerId: string;
  value: number;
}

export type RequestPartyGames = {
  games: string[];
}

export type RequestOpenParty = RequestPartyGames & {
  mode?: PartyMode;
}

export type RequestSetPartyBots = {
  count: number;
}

export type RequestSetPartyHands = {
  count: number;
}

export type RequestLinkPartyButton = {
  code: string;
  nextCode: string;
}

export type RequestAnswerHtml = {
  questionId: string;
  pageIndex: number;
  playerId: string;
  isRight: boolean;
}

export type RequestFinishPartyGame = {
  stageId: string;
  step: number;
  places: string[][];
  notes: Record<string, string>;
  team?: PartyTeamResult;
}

export type RequestClaimPartyStage = {
  stageId: string;
  force?: boolean;
}

export type RequestUpdateMediaPlayer = {
  time: number;
  isPlaying: boolean;
}

export type RequestKeyPress = {
  key: string;
  code: string;
}

export type RequestStartKeySearch = {
  playerId?: string;
  isSecond?: boolean;
}

export type RequestSetVolumeSettings = {
  player: number;
  admin: number;
}

export type ResponseGetSettings = {
  little: number;
  big: number;
  scoreValue: number;
  playerVolume: number;
  adminVolume: number;
}
export type RequestSetScoreValue = {
  value: number;
}
export type RequestSetScoreLittle = {
  value: number;
}
export type RequestSetScoreBig = {
  value: number;
}
export type RequestSelectQuestion = {
  questionId: string;
}
export type RequestSelectPack = {
  file: string;
}

export type RequestGetGames = {
}

export type ResponseGetGames = Array<{
  gameId: string;
  gameName: string;
  packageName: string | null;
}>

export type RequestNewGame = {
  gameName: string;
}

export type ResponseNewGame = {
  gameId: string;
  gameName: string;
  packageName: string | null;
}

export type RequestGetGame = {
  gameId: string;
}

export type ResponseGetGame = {
  gameId: string;
  gameName: string;
  packageName: string | null;
  players: Player[];
  score: number;
  scoreBig: number;
  scoreLittle: number;
  progress: GameProgress;
  screenData: {
    screen: Screen.Screensaver;
    payload: PayloadStartScreensaver;
  } | {
    payload: PayloadStartQuestion;
    screen: Screen.Question | Screen.QuestionPreparation;
  } | {
    payload: PayloadStartRoundName;
    screen: Screen.RoundName;
  } | {
    payload: PayloadStartTable;
    screen: Screen.Table;
  } | {
    payload: PayloadStartThemeList;
    screen: Screen.ThemeList;
  } | {
    payload: PayloadStartThemeListInRound;
    screen: Screen.ThemeListInRound;
  } | {
    payload: PayloadStartResults;
    screen: Screen.Results;
  } | {
    payload: PartyState;
    screen: Screen.Party;
  } | {
    screen: Screen.Initial;
    payload: PayloadInitial;
  };
  media: EventUpdateMediaPlayer;
  keySearch: KeySearchState | null;
}

export type GameProgress = {
  roundIndex: number;
  roundsCount: number;
  questionsPlayed: number;
  questionsTotal: number;
}

export type RequestSelectGame = {
  gameId: string;
}

export type RequestAddPlayer = {
  name?: string;
  keyboardKey?: string;
}

export type RequestRemovePlayer = {
  playerId: string;
}

export type RequestUpdatePlayer = {
  playerId: string;
  name: string;
  keyboardKey?: string;
  secondKey?: string;
}

export type RequestVoid = {}
export type ResponseVoid = {}
export type ResponseGetPlayers = Player[]

export type PackInfo = {
  name: string;
  file: string;
  isBroken: boolean;
}
export type ResponseGetPacks = PackInfo[]

export type PackIntegrity = {
  total: number;
  missing: string[];
  damaged: string[];
  changed: string[];
}

export type Player = {
  id: string;
  name: string;
  keyboardKey: string;
  secondKey: string;
  queue: number | null;
  score: number;
  win: number;
  lose: number;
  partyScore: number;
}

// events
export type EventUpdatePlayers = {
  added: Player[];
  removed: string[];
  updated: Player[];
  currentSelector: string | null;
}
export type EventStartScreensaver = {
  payload: PayloadStartScreensaver;
}
export type EventStartQuestion = {
  payload: PayloadStartQuestion;
}
export type EventStartRoundName = {
  payload: PayloadStartRoundName;
}
export type EventStartTable = {
  payload: PayloadStartTable;
}
export type EventStartThemeList = {
  payload: PayloadStartThemeList;
}
export type EventStartThemeListInRound = {
  payload: PayloadStartThemeListInRound;
}
export type EventStartResults = {
  payload: PayloadStartResults;
}
export type EventUpdateQuestionPage = {
  payload: PayloadQuestionPage;
}
export type PayloadQuestionPage = {
  currentPage: PageSnapshotType | null;
  nextPage: PageSnapshotType | null;
  pageIndex: number;
  pagesCount: number;
  isAnswer: boolean;
}
export type EventUpdateScoreValue = {
  scoreValue: number;
}
export type EventUpdateParty = {
  party: PartyState | null;
}
export type EventUpdateKeySearch = {
  keySearch: KeySearchState | null;
}
export type EventExit = {
}
export type EventUpdateMediaPlayer = {
  time: number;
  isPlaying: boolean;
}

// payloads
export type PayloadInitial = {}
export type PayloadStartScreensaver = {}
export type PayloadStartQuestion = {
  id: string;
  comments: string | null;
  showmanComments: string | null;
  currentPage: PageSnapshotType | null;
  nextPage: PageSnapshotType | null;
  pageIndex: number;
  pagesCount: number;
  isAnswer: boolean;
  isAvailable: boolean;
  price: number;
  rightAnswer: string[] | null;
  selectPrice: { minimum: number; maximum: number; step: number; type: CostType } | null;
  selectionMode: SelectionModeType | null;
  themeName: string;
  type: QuestionType;
  wrongAnswer: string[] | null;
  currentSelector: string | null;
  answerType: QuestionAnswerType;
  answerGroup: { answer: string | { ['#text']: string}, variant: string }[];
  answerPoint: AnswerPoint | null;
}
export type PayloadStartRoundName = {
  name: string;
  progress: GameProgress;
}
export type PayloadStartTable = {
  type: RoundType;
  themes: Array<{
    name: string;
    questions: Array<{
      id: string;
      isAvailable: boolean;
      price: number;
    }>;
  }>;
  currentSelector: string | null;
  progress: GameProgress;
}
export type PayloadStartThemeList = {
  themes: string[];
}
export type PayloadStartThemeListInRound = {
  themes: string[];
}
export type PayloadStartResults = {
  players: Player[];
  isLastRound: boolean;
  progress: GameProgress;
}

export type KeySearchState = {
  phase: KeySearchPhase;
  playerId: string | null;
  isSecond: boolean;
  ownerId: string | null;
  code: string | null;
  position: number;
  total: number;
}

export type PartySeat = {
  id: string;
  name: string;
  code: string;
  isBot: boolean;
  isSecond: boolean;
  score: number;
}

export type PartyTeamResult = {
  stars: number;
  note: string;
}

export type PartyCrew = {
  lives: number;
  results: Array<PartyTeamResult & { game: string }>;
}

export type PartyBet = {
  playerId: string;
  targetId: string;
}

export type PartyResultRow = {
  playerId: string;
  place: number;
  points: number;
  bonus: number;
  note: string;
}

export type PartyState = {
  mode: PartyMode;
  phase: PartyPhase;
  step: number;
  seats: Array<PartySeat | null>;
  extraPlayers: number;
  played: string[];
  current: string | null;
  queue: string[];
  ready: string[];
  bets: PartyBet[];
  results: PartyResultRow[];
  crew: PartyCrew | null;
  msLeft: number | null;
  stageId: string | null;
}

export type PagePoint = {
  x: number;
  y: number;
  radius: number;
}

export type AnswerPoint = PagePoint & {
  image: string;
}

export type PageSnapshotType = {
  text: string | null;
  replic: string | null;
  image: string | null;
  video: string | null;
  voice: string | null;
  html: string | null;
  htmlFile: string | null;
  point: PagePoint | null;
  isMarker: boolean;
}
