import { Player } from "@/types";
import { Button } from "antd";
import { CloseOutlined, DeleteOutlined } from "@ant-design/icons";
import { useCallback } from "react";
import { client } from "@/client";
import { useGameStore } from "@/store/game";
import { keyLabel } from "@/utils/keys";
import { notifyError, notifyErrorText } from "@/utils/notify";
import { formatScore } from "@/utils/utils";
import { KeySearchButton } from "../keys/KeySearchButton";
import { PlayerKeyInput, PlayerNameInput } from "./PlayerFields";

type PlayerListProps = {
  players: Player[];
  deletePlayer: (id: string) => void;
  hasSecondKeys?: boolean;
}

const ACTION_TEXT = "!hidden sm:!inline lg:!hidden xl:!inline"

export const PlayerList: React.FC<PlayerListProps> = ({ players, deletePlayer, hasSecondKeys }) => {
  if (players.length === 0) {
    return <div className="py-6 text-center text-gray-500">Игроков пока нет</div>
  }
  return (
    <ul className="m-0 list-none p-0">
      {players.map((player) => <PlayerItem player={player} key={player.id} deletePlayer={deletePlayer} hasSecondKey={hasSecondKeys} />)}
    </ul>
  )
};

const SecondKey: React.FC<{ player: Player }> = ({ player: { id, name, secondKey } }) => {
  const save = useCallback(async (code: string) => {
    const owner = useGameStore.getState().players.find(player => code && [player.keyboardKey, player.secondKey].includes(code))
    if (owner && code !== secondKey) {
      notifyErrorText(`Кнопка ${keyLabel(code)} уже занята: ${owner.name.trim() || 'игрок без имени'}`)
      return
    }
    try {
      await client.updatePlayer(id, name, undefined, code)
    } catch (error) {
      notifyError(error, 'Не удалось назначить вторую кнопку')
    }
  }, [id, name, secondKey])

  return (
    <>
      <div className="self-center text-right text-sm text-gray-600">Вторая кнопка</div>
      <PlayerKeyInput className="justify-self-end !text-base font-bold" label="Вторая кнопка игрока" code={secondKey} onChange={save} />
      <KeySearchButton playerId={id} isSecond />
      <Button aria-label="Убрать вторую кнопку" title="Убрать вторую кнопку" disabled={!secondKey} icon={<CloseOutlined />} onClick={() => { void save('') }}>
        <span className={ACTION_TEXT}>Убрать</span>
      </Button>
    </>
  )
}

export const PlayerItem: React.FC<{ player: Player, deletePlayer: (id: string) => void, hasSecondKey?: boolean }> = ({ player, deletePlayer, hasSecondKey }) => {
  const { id, keyboardKey } = player

  const saveName = useCallback(async (name: string) => {
    try {
      await client.updatePlayer(id, name, keyboardKey)
    } catch (error) {
      notifyError(error, 'Не удалось переименовать игрока')
    }
  }, [id, keyboardKey])

  const saveKey = useCallback(async (code: string) => {
    try {
      await client.updatePlayer(id, player.name, code)
    } catch (error) {
      notifyError(error, 'Не удалось назначить кнопку')
    }
  }, [id, player.name])

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-start gap-2 border-b border-gray-200 py-3 last:border-b-0">
      <div className="min-w-0">
        <PlayerNameInput className="!text-base font-bold" name={player.name} onSave={saveName} />
        {player.score !== 0 && <div className="mt-1 text-sm tabular-nums text-gray-600">Счёт: {formatScore(player.score)}</div>}
      </div>
      <PlayerKeyInput className="justify-self-end !text-base font-bold" code={keyboardKey} onChange={saveKey} />
      <KeySearchButton playerId={id} />
      <Button danger aria-label="Удалить" title="Удалить" icon={<DeleteOutlined />} onClick={() => deletePlayer(player.id)}>
        <span className={ACTION_TEXT}>Удалить</span>
      </Button>
      {hasSecondKey && <SecondKey player={player} />}
    </li>
  );
}
