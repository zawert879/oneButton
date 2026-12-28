import { FC, useCallback } from "react"
import { Button } from "antd"
import { client } from "@/client"
import { useAction } from "./useAction"

export const PartyEntry: FC = () => {
  const { pending, run } = useAction()

  const open = useCallback(() => {
    void run(async () => {
      const { randomGames } = await import("@/party/catalog")
      await client.openParty(randomGames())
    }, 'Не удалось открыть «Одну кнопку»')
  }, [run])

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-300 p-3 text-slate-900">
      <div className="min-w-0 flex-1 basis-48">
        <div className="text-lg font-bold">Одна кнопка</div>
        <div className="text-sm">Мини-игры на 2–12 человек, у каждого одна кнопка</div>
      </div>
      <Button type="primary" danger size="large" loading={pending} onClick={open}>Играть</Button>
    </div>
  )
}
