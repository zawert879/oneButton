import { FC, ReactNode, useEffect, useState } from "react"
import { Button, Popconfirm } from "antd"
import { ArrowLeftOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { CREW_STARS, PartyMode, PartyPhase } from "@/data"
import { NO_BUZZER_ATTRIBUTE } from "@/hooks/useKeyPress"
import { useNextKey } from "@/hooks/useNextKey"
import { gameById, randomGames } from "@/party/catalog"
import { useGameStore } from "@/store/game"
import type { PartyCrew, PartyState } from "@/types"
import { FunPage } from "@/components/start/FunPage"
import { CrewScores } from "./CrewScores"
import { PartyPlayers } from "./PartyPlayers"
import { PartyQueue } from "./PartyQueue"
import { PartyScores } from "./PartyScores"
import { useAction } from "./useAction"

const TICK_MS = 200
const noBuzzer = { [NO_BUZZER_ATTRIBUTE]: "" }

const gameName = (id: string | null) => (id ? gameById(id)?.name ?? id : '')

const useSecondsLeft = (endsAt: number | null): number => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (endsAt === null) {
      return
    }
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [endsAt])
  return endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000))
}

type Stage = {
  title: string
  text: ReactNode
  next: string | null
  hint?: string
}

const crewStageOf = (party: PartyState, { lives, results }: PartyCrew, stage: Stage): Stage => {
  switch (party.phase) {
    case PartyPhase.Lobby:
      return { ...stage, title: 'Вместе', text: 'Все в одной команде: звёзды и три сердца общие. Соберите игроков, игры подберутся под их число.' }
    case PartyPhase.Result: {
      const stars = results.at(-1)?.stars ?? 0
      return {
        ...stage,
        text: <><b>Звёзд {stars} из {CREW_STARS}.</b> {stage.text}</>,
        next: lives === 0 || !party.queue[0] ? 'К финалу' : `Дальше: ${gameName(party.queue[0])}`,
      }
    }
    case PartyPhase.Final:
      return {
        ...stage,
        title: lives === 0 ? 'Сердца кончились' : 'Команда справилась',
        text: 'Можно начать заново: игроки останутся, игры будут другие.',
      }
    default:
      return stage
  }
}

const stageOf = (party: PartyState, secondsLeft: number): Stage => {
  const seats = party.seats.flatMap(seat => (seat && !seat.isSecond ? [seat] : []))
  const ready = `Готовы ${party.ready.length} из ${seats.filter(seat => !seat.isBot).length}`
  const next = party.queue[0]
  switch (party.phase) {
    case PartyPhase.Lobby:
      return {
        title: 'Одна кнопка',
        text: 'Соберите игроков и список игр. На ТВ всё это видно.',
        next: 'Начать',
        hint: seats.length < 2 ? 'Нужны хотя бы двое игроков' : party.queue.length === 0 ? 'Добавьте хотя бы одну игру' : undefined,
      }
    case PartyPhase.Intro:
      return {
        title: gameName(party.current),
        text: <>{gameById(party.current ?? '')?.rule}<br /><b>{ready}</b>. Когда нажмут все, игра начнётся сама.</>,
        next: 'Начать игру',
      }
    case PartyPhase.Play:
      return {
        title: gameName(party.current),
        text: party.stageId ? 'Играют на ТВ. Итоги появятся сами.' : 'Экран игроков не открыт. Откройте его на ТВ, и игра начнётся.',
        next: null,
      }
    case PartyPhase.Result:
      return {
        title: `Итоги: ${gameName(party.current)}`,
        text: <><b>{ready}</b>. Когда нажмут все, пойдём дальше.</>,
        next: !next ? 'К награждению' : seats.length > 2 ? 'К ставкам' : `Дальше: ${gameName(next)}`,
      }
    case PartyPhase.Bet:
      return {
        title: `Ставки: ${secondsLeft} с`,
        text: <>Следующая игра: <b>{gameName(party.current)}</b>. Кнопка меняет соперника, ставка примется по таймеру.</>,
        next: 'Закрыть ставки',
      }
    case PartyPhase.Final:
      return {
        title: 'Награждение',
        text: 'Все игры сыграны. Можно начать заново: игроки останутся, счёт обнулится.',
        next: null,
      }
  }
}

const RUNNING = [PartyPhase.Intro, PartyPhase.Play, PartyPhase.Bet]

export const PartyHost: FC<{ party: PartyState }> = ({ party }) => {
  const betEndsAt = useGameStore(state => state.betEndsAt)
  const { pending, run } = useAction()
  const { phase, played, current, queue } = party
  const isCrew = party.mode === PartyMode.Crew
  const stage = stageOf(party, useSecondsLeft(betEndsAt))
  const { title, text, next, hint } = party.crew ? crewStageOf(party, party.crew, stage) : stage
  const isLobby = phase === PartyPhase.Lobby
  const isFinal = phase === PartyPhase.Final
  const total = played.length + (current ? 1 : 0) + queue.length

  const goNext = () => run(() => client.next(), 'Не удалось продолжить')
  const close = () => { void run(() => client.closeParty(), 'Не удалось выйти') }
  const skip = () => { void run(() => client.skipPartyGame(), 'Не удалось пропустить игру') }
  const restart = () => { void run(() => client.restartPartyGame(), 'Не удалось начать игру заново') }
  const repeat = () => { void run(() => client.openParty(isCrew ? [] : randomGames(), party.mode), 'Не удалось начать заново') }
  const finish = () => {
    void run(async () => {
      await client.setPartyGames([])
      await (phase === PartyPhase.Result ? client.next() : client.skipPartyGame())
    }, 'Не удалось закончить')
  }

  const canGoNext = next !== null && !hint && !pending
  useNextKey(canGoNext, goNext)

  return (
    <FunPage>
      <main {...noBuzzer} className="fun-page">
        <header className="fun-card">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {current && <div className="text-sm font-bold">Игра {played.length + 1} из {total}</div>}
              <h1>{title}</h1>
            </div>
            {isLobby || isFinal ? (
              <Button size="large" icon={<ArrowLeftOutlined />} onClick={close}>{isLobby ? 'Назад' : 'К выбору игры'}</Button>
            ) : (
              <Popconfirm title={isCrew ? "Закончить игру командой?" : "Выйти из «Одной кнопки»?"} description="Игроки и их очки останутся" okText="Выйти" cancelText="Отмена" onConfirm={close}>
                <Button>Выйти</Button>
              </Popconfirm>
            )}
          </div>
          <p className="mb-0 mt-2 text-base">{text}</p>
          {(next || isFinal) && (
            <Button size="large" block className="fun-go !mt-4" disabled={!isFinal && !canGoNext} onClick={() => { isFinal ? repeat() : void goNext() }}>
              {isFinal ? 'Сыграть ещё' : next}
            </Button>
          )}
          {hint && <p className="mb-0 mt-4 text-center text-sm font-bold">{hint}</p>}
          {!isLobby && !isFinal && (
            <div className="mt-5 flex flex-wrap gap-2">
              {phase === PartyPhase.Play && (
                <Popconfirm title="Начать эту игру заново?" okText="Заново" cancelText="Отмена" onConfirm={restart}>
                  <Button className="flex-1">Начать заново</Button>
                </Popconfirm>
              )}
              {RUNNING.includes(phase) && (
                <Popconfirm title="Пропустить эту игру?" description={isCrew ? "Звёзд за неё не будет, сердце останется" : "Очков за неё не будет"} okText="Пропустить" cancelText="Отмена" onConfirm={skip}>
                  <Button className="flex-1">Пропустить игру</Button>
                </Popconfirm>
              )}
              {(played.length > 0 || phase === PartyPhase.Result) && queue.length > 0 && (
                <Popconfirm title={isCrew ? "Закончить вечер?" : "Закончить и наградить?"} description="Оставшиеся игры не сыграем" okText="Закончить" cancelText="Отмена" onConfirm={finish}>
                  <Button className="flex-1">{isCrew ? 'Сразу к финалу' : 'Сразу к награждению'}</Button>
                </Popconfirm>
              )}
            </div>
          )}
        </header>
        <div className={`fun-columns ${isFinal ? "single" : ""}`}>
          {isLobby ? <PartyPlayers party={party} /> : party.crew ? <CrewScores crew={party.crew} /> : <PartyScores party={party} />}
          {!isFinal && <PartyQueue party={party} title={isLobby ? 'Игры' : 'Следующие игры'} min={isLobby ? 1 : 0} />}
        </div>
      </main>
    </FunPage>
  )
}
