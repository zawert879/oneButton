import { FC, useCallback } from "react"
import { Button } from "antd"
import { UserAddOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { PlayerList } from "@/components/initial/PlayerList"
import { KeySearchButton } from "@/components/keys/KeySearchButton"
import { useGameStore } from "@/store/game"
import type { PartyState } from "@/types"
import { notifyError } from "@/utils/notify"
import { Stepper } from "./Stepper"

const SEAT_LETTERS = 'ABCDEFGHIJKL'

export const PartyPlayers: FC<{ party: PartyState }> = ({ party }) => {
  const players = useGameStore(state => state.players)
  const bots = party.seats.filter(seat => seat?.isBot).length
  const isFull = party.seats.every(seat => seat)

  const addPlayer = async () => {
    const letter = SEAT_LETTERS[party.seats.findIndex(seat => !seat)]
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
      <div className="mt-3">
        <Stepper label="Боты" value={bots} max={isFull ? bots : party.seats.length} onChange={count => { void setBots(count) }} />
      </div>
    </section>
  )
}
