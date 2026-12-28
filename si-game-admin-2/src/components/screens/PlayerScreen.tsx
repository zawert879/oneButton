import React, { FC, useEffect, useRef } from "react"
import * as Data from "@/data"
import { Screensaver } from "@/components/admin/Screensaver"
import ThemesList from "@/components/player/ThemesList"
import ThemeRound from "@/components/player/ThemeRound"
import ThemesListInRound from "@/components/player/ThemesListInRound"
import QuestionScore from "@/components/player/QuestionScore"
import { QuestionTable } from "@/components/QuestionTable"
import { QuestionPlayer } from "@/components/question/QuestionPlayer"
import { QuestionPlayerPreparation } from "@/components/question/QuestionPlayerPreparation"
import { PlayerPanel } from "@/components/PlayerPanel"
import { Results } from "@/components/Results"
import { ConnectionBanner } from "@/components/ConnectionBanner"
import { GameStatusView } from "./GameStatusView"
import { FirstGameRedirect } from "./FirstGameRedirect"
import { FullscreenCornerButton } from "@/components/FullscreenButton"
import { PartyStage } from "@/components/party/PartyStage"
import { TvStart } from "@/components/start/TvStart"
import { KeySearchStage } from "@/components/keys/KeySearchStage"
import { SoundUnlock } from "@/components/SoundUnlock"
import { SoundType, useSound } from "@/hooks/useSound"
import { useGameConnection } from "@/hooks/useGameConnection"
import { useGameStore } from "@/store/game"

export const PlayerScreen: FC<{ gameId: string | undefined, resolved: boolean }> = ({ gameId, resolved }) => {
  const { playSound } = useSound()
  useGameConnection(gameId, 'player')
  const loadedGameId = useGameStore(state => state.gameId)
  const status = useGameStore(state => state.status)
  const error = useGameStore(state => state.error)
  const screen = useGameStore(state => state.screen)
  const players = useGameStore(state => state.players)
  const roundName = useGameStore(state => state.roundName)
  const themeList = useGameStore(state => state.themeList)
  const themeListInRound = useGameStore(state => state.themeListInRound)
  const table = useGameStore(state => state.table)
  const question = useGameStore(state => state.question)
  const questionPage = useGameStore(state => state.questionPage)
  const isLastRound = useGameStore(state => state.isLastRound)
  const animatedQuestionId = useGameStore(state => state.animatedQuestionId)
  const roundIndex = useGameStore(state => state.progress?.roundIndex)

  const isReady = !!gameId && loadedGameId === gameId && status === 'ready'

  const soundKey = !isReady
    ? undefined
    : screen === Data.Screen.RoundName
      ? `round:${roundIndex ?? ''}:${roundName?.name ?? ''}`
      : screen === Data.Screen.ThemeList ? 'themes' : null
  const lastSoundKeyRef = useRef<string | null>(null)
  useEffect(() => {
    if (soundKey === undefined || soundKey === lastSoundKeyRef.current) {
      return
    }
    lastSoundKeyRef.current = soundKey
    if (soundKey === 'themes') {
      playSound(SoundType.RoundThemes)
    } else if (soundKey) {
      playSound(SoundType.RoundBegin)
    }
  }, [soundKey, playSound])

  if (resolved && !gameId) {
    return <FirstGameRedirect route="player" />
  }

  if (!isReady) {
    return (
      <>
        <ConnectionBanner />
        <GameStatusView route="player" status={loadedGameId === gameId ? status : 'loading'} error={error} />
      </>
    )
  }

  if (screen === Data.Screen.Party) {
    return (
      <>
        <ConnectionBanner />
        <PartyStage />
        <KeySearchStage />
      </>
    )
  }

  const adminPath = `/admin/${encodeURIComponent(gameId)}`

  return (
    <>
      <ConnectionBanner />
      <SoundUnlock hint={screen !== Data.Screen.Initial} />
      {screen === Data.Screen.Initial && <TvStart adminPath={adminPath} />}
      {screen !== Data.Screen.Initial &&
        <div className="fixed inset-0 overflow-hidden bg-blue-700 flex flex-col">
          {players.length > 0 && <PlayerPanel players={players} />}
          <QuestionScore />
          <main className="relative flex-1 min-h-0 overflow-hidden">
            {screen === Data.Screen.Screensaver && <Screensaver className="text-[length:min(9vh,7vw)]" />}
            {screen === Data.Screen.ThemeList && themeList && <ThemesList themes={themeList.themes} />}
            {screen === Data.Screen.ThemeListInRound && themeListInRound && <ThemesListInRound themes={themeListInRound.themes} />}
            {screen === Data.Screen.RoundName && roundName && <ThemeRound themeName={roundName.name} />}
            {screen === Data.Screen.Table && table && <QuestionTable data={table} className="tv-stage p-[1.5vmin]" fontSize="min(9vh, 5.5vw)" animateSelectQuestion={animatedQuestionId} />}
            {screen === Data.Screen.Question && question && questionPage && <QuestionPlayer question={question} pageData={questionPage} />}
            {screen === Data.Screen.QuestionPreparation && question && <QuestionPlayerPreparation question={question} />}
            {screen === Data.Screen.Results && <Results players={players} isLastRound={isLastRound} />}
          </main>
          <FullscreenCornerButton />
        </div>
      }
      <KeySearchStage />
    </>
  )
}
