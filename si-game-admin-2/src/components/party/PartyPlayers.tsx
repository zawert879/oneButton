import { FC, useCallback } from "react"
import { Button, Segmented } from "antd"
import { UserAddOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { PartyMode } from "@/data"
import { PlayerList } from "@/components/initial/PlayerList"
import { KeySearchButton } from "@/components/keys/KeySearchButton"
import { useGameStore } from "@/store/game"
import type { PartyState } from "@/types"
import { keyLabel } from "@/utils/keys"
import { notifyError } from "@/utils/notify"
import { Stepper } from "./Stepper"

const SEAT_LETTERS = 'ABCDEFGHIJKL'
const HANDS = [{ value: 1, label: 'По одной' }, { value: 2, label: 'По две' }]

const freeSeat = ({ seats }: PartyState): number => {
  const free = seats.findIndex(seat => !seat)
  return free >= 0 ? free : seats.findIndex(seat => seat?.isBot)
}

export const PartyPlayers: FC<{ party: PartyState }> = ({ party }) => {
  const players = useGameStore(state => state.players)
  const isCrew = party.mode === PartyMode.Crew
  const seats = party.seats.flatMap(seat => seat ?? [])
  const bots = seats.filter(seat => seat.isBot && !seat.isSecond).length
  const mostBots = party.seats.length - seats.filter(seat => !seat.isBot).length
  const people = seats.filter(seat => !seat.isBot && !seat.isSecond)
  const pairs = people.flatMap(seat => {
    const second = seats.find(item => item.isSecond && item.id === seat.id)
    return second ? [{ ...seat, nextCode: second.code }] : []
  })

  const addPlayer = async () => {
    const letter = SEAT_LETTERS[freeSeat(party)]
    try {
      await client.addPlayer('', letter && `Key${letter}`)
    } catch (error) {
      notifyError(error, 'Не удалось добавить игрока')
    }
  }

  const removePlayer = useCallback(async (playerId: string) => {
    try {
      await client.removePlayer(playerId)
    } catch (error) {
      notifyError(error, 'Не удалось удалить игрока')
    }
  }, [])

  const setBots = async (count: number) => {
    try {
      await client.setPartyBots(count)
    } catch (error) {
      notifyError(error, 'Не удалось изменить число ботов')
    }
  }

  const setHands = async (count: number) => {
    try {
      await client.setPartyHands(count)
    } catch (error) {
      notifyError(error, 'Не удалось изменить число кнопок')
    }
  }

  return (
    <section aria-label="Игроки" className="fun-card">
      <h2>Игроки</h2>
      <p className="m-0 mb-2 text-sm text-gray-600">Каждый нажимает свою кнопку на ТВ и появляется здесь. Можно добавить и вручную.</p>
      <PlayerList players={players} deletePlayer={removePlayer} />
      <Button type="primary" size="large" block className="mt-2" icon={<UserAddOutlined />} onClick={() => { void addPlayer() }}>
        Новый игрок
      </Button>
      <KeySearchButton size="large" block className="mt-2" />
      {party.extraPlayers > 0 && (
        <p className="mb-0 mt-2 text-sm font-bold text-red-700">Мест 12, остальные игроки ({party.extraPlayers}) пропускают</p>
      )}
      {isCrew && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold">Кнопок у каждого</span>
            <Segmented
              aria-label="Кнопок у каждого"
              size="large"
              options={HANDS}
              value={people.length > 0 && pairs.length === people.length ? 2 : pairs.length === 0 ? 1 : undefined}
              onChange={count => { void setHands(count) }}
            />
          </div>
          <p className="mb-0 mt-1 text-sm text-gray-600">Вторую кнопку игрок может взять и сам: зажать свою и нажать свободную на ТВ.</p>
          {pairs.length > 0 && (
            <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
              {pairs.map(({ id, name, code, nextCode }) => (
                <li key={id} className="rounded-lg bg-slate-200 px-2 py-1 text-sm"><b>{name}</b>: {keyLabel(code)} и {keyLabel(nextCode)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="mt-3">
        <Stepper label="Боты" value={bots} max={Math.max(bots, mostBots)} onChange={count => { void setBots(count) }} />
      </div>
    </section>
  )
}
