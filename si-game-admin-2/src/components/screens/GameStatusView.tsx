import { FC } from "react"
import Link from "next/link"
import { Button, Spin } from "antd"
import type { LoadStatus } from "@/store/game"
import type { RouteName } from "@/utils/route"
import { FunPage } from "@/components/start/FunPage"

export const GameStatusView: FC<{ route: RouteName, status: LoadStatus, error: string | null }> = ({ route, status, error }) => {
  return (
    <FunPage className="fun-status">
      {status === 'notFound' && (<>
        <h1>Игра не найдена</h1>
        <Link href={`/${route}`} className="text-xl font-bold text-inherit underline">Перейти к текущей игре</Link>
      </>)}
      {status === 'error' && (<>
        <h1>Не удалось загрузить игру</h1>
        {error && <div className="text-lg">{error}</div>}
        <Button size="large" onClick={() => window.location.reload()}>Повторить</Button>
      </>)}
      {(status === 'idle' || status === 'loading') && <Spin size="large" />}
    </FunPage>
  )
}
