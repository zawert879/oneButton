import { FC, useEffect, useState } from "react"
import { Button, QRCode } from "antd"
import { FullscreenButton } from "@/components/FullscreenButton"
import { KeySearchButton } from "@/components/keys/KeySearchButton"
import { useShareOrigin } from "@/hooks/useShareOrigin"
import { useGameStore } from "@/store/game"
import { FunPage } from "./FunPage"
import { Logo } from "./Logo"
import { CrewArt, PartyArt, QuizArt } from "./ModeArt"

const QR_QUIET_ZONE = 0.12
const QR_FRAME = 1 + 2 * QR_QUIET_ZONE
const QR_MIN_SIZE = 120
const WIDE_LAYOUT = 900
const PAGE_MARGIN = 96

const qrSize = (): number => {
  const { innerWidth, innerHeight } = window
  const free = innerWidth >= WIDE_LAYOUT ? Math.min(innerHeight - PAGE_MARGIN, innerWidth * 0.46) : innerWidth * 0.8
  return Math.max(QR_MIN_SIZE, Math.floor(free / QR_FRAME))
}

const useQrSize = () => {
  const [size, setSize] = useState(0)
  useEffect(() => {
    const update = () => setSize(qrSize())
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])
  return size
}

export const TvStart: FC<{ adminPath: string }> = ({ adminPath }) => {
  const size = useQrSize()
  const { status, origin } = useShareOrigin()
  const hasPlayers = useGameStore(state => state.players.length > 0)

  return (
    <FunPage className="tv">
      <main className="tv-start">
        <section>
          <Logo />
          <h1>Во что играем?</h1>
          <p>
            {status === 'offline'
              ? 'Компьютер не подключён к сети. Подключите его к Wi-Fi, и здесь появится код для ведущего'
              : 'Ведущий наводит телефон на код и выбирает игру'}
          </p>
          <div className="tv-modes">
            <figure className="mode">
              <QuizArt />
              <figcaption>Своя игра</figcaption>
            </figure>
            <figure className="mode">
              <PartyArt />
              <figcaption>Одна кнопка</figcaption>
            </figure>
            <figure className="mode">
              <CrewArt />
              <figcaption>Вместе</figcaption>
            </figure>
          </div>
          <div className="tv-buttons">
            <Button size="large" className="fun-go" onClick={() => { window.location.assign(adminPath) }}>Открыть пульт здесь</Button>
            {hasPlayers && <KeySearchButton size="large" />}
            <FullscreenButton />
          </div>
        </section>
        {size > 0 && status !== 'offline' && (
          <div className="tv-qr" style={{ padding: Math.round(size * QR_QUIET_ZONE) }}>
            <QRCode
              value={`${origin ?? window.location.origin}${adminPath}`}
              status={origin ? 'active' : 'loading'}
              color="#000000"
              bgColor="#ffffff"
              bordered={false}
              errorLevel="M"
              size={size}
            />
          </div>
        )}
      </main>
    </FunPage>
  )
}
