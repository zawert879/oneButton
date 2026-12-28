import { FC, ReactNode, useEffect, useState } from "react"
import { Button, Popconfirm } from "antd"
import { client } from "@/client"
import { PartyPhase } from "@/data"
import { NO_BUZZER_ATTRIBUTE } from "@/hooks/useKeyPress"
import { useNextKey } from "@/hooks/useNextKey"
import { gameById, randomGames } from "@/party/catalog"
import { useGameStore } from "@/store/game"
import type { PartyState } from "@/types"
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

const stageOf = (party: PartyState, secondsLeft: number): Stage => {
  const seats = party.seats.flatMap(seat => seat ?? [])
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
  const { title, text, next, hint } = stageOf(party, useSecondsLeft(betEndsAt))
  const isLobby = phase === PartyPhase.Lobby
  const isFinal = phase === PartyPhase.Final
  const total = played.length + (current ? 1 : 0) + queue.length

  const goNext = () => run(() => client.next(), 'Не удалось продолжить')
  const close = () => { void run(() => client.closeParty(), 'Не удалось выйти') }
  const skip = () => { void run(() => client.skipPartyGame(), 'Не удалось пропустить игру') }
  const restart = () => { void run(() => client.restartPartyGame(), 'Не удалось начать игру заново') }
  const repeat = () => { void run(() => client.openParty(randomGames()), 'Не удалось начать заново') }
  const finish = () => {
    void run(async () => {
      await client.setPartyGames([])
      await (phase === PartyPhase.Result ? client.next() : client.skipPartyGame())
    }, 'Не удалось закончить')
  }

  const canGoNext = next !== null && !hint && !pending
  useNextKey(canGoNext, goNext)

  return (
    <div {...noBuzzer} className="min-h-dvh bg-blue-700 px-2 py-3 font-sans sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:gap-4">
        <header className="rounded-2xl bg-amber-300 p-3 text-slate-900 shadow-md sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {current && <div className="text-sm font-bold">Игра {played.length + 1} из {total}</div>}
              <h1 className="m-0 text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>
            </div>
            {isLobby || isFinal ? (
              <Button onClick={close}>{isLobby ? 'Назад' : 'К выбору пака'}</Button>
            ) : (
              <Popconfirm title="Выйти из «Одной кнопки»?" description="Игроки и их очки останутся" okText="Выйти" cancelText="Отмена" onConfirm={close}>
                <Button>Выйти</Button>
              </Popconfirm>
            )}
          </div>
          <p className="mb-0 mt-2 text-base">{text}</p>
          {(next || isFinal) && (
            <Button type="primary" danger size="large" block className="!mt-3 !h-14 !text-xl !font-bold" disabled={!isFinal && !canGoNext} onClick={() => { isFinal ? repeat() : void goNext() }}>
              {isFinal ? 'Сыграть ещё' : next}
            </Button>
          )}
          {hint && <p className="mb-0 mt-2 text-center text-sm font-bold">{hint}</p>}
          {!isLobby && !isFinal && (
            <div className="mt-3 flex flex-wrap gap-2">
              {phase === PartyPhase.Play && (
                <Popconfirm title="Начать эту игру заново?" okText="Заново" cancelText="Отмена" onConfirm={restart}>
                  <Button className="flex-1">Начать заново</Button>
                </Popconfirm>
              )}
              {RUNNING.includes(phase) && (
                <Popconfirm title="Пропустить эту игру?" description="Очков за неё не будет" okText="Пропустить" cancelText="Отмена" onConfirm={skip}>
                  <Button className="flex-1">Пропустить игру</Button>
                </Popconfirm>
              )}
              {(played.length > 0 || phase === PartyPhase.Result) && queue.length > 0 && (
                <Popconfirm title="Закончить и наградить?" description="Оставшиеся игры не сыграем" okText="Закончить" cancelText="Отмена" onConfirm={finish}>
                  <Button className="flex-1">Сразу к награждению</Button>
                </Popconfirm>
              )}
            </div>
          )}
        </header>
        <div className={`grid items-start gap-3 sm:gap-4 ${isFinal ? "" : "lg:grid-cols-2"}`}>
          {isLobby ? <PartyPlayers party={party} /> : <PartyScores party={party} />}
          {!isFinal && <PartyQueue party={party} title={isLobby ? 'Игры' : 'Следующие игры'} min={isLobby ? 1 : 0} />}
        </div>
      </div>
    </div>
  )
}
