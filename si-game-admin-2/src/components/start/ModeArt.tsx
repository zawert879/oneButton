import { FC } from "react"
import { Buddy } from "./Buddy"

const PRICES = [100, 200, 300, 400, 500]
const ROWS = 3
const OPEN_CELL = 7
const PARTY = [1, 7, 3, 9, 5]

export const QuizArt: FC = () => (
  <div className="mode-art quiz" aria-hidden>
    {Array.from({ length: ROWS * PRICES.length }, (_, index) => (
      <span key={index} data-open={index === OPEN_CELL}>{PRICES[index % PRICES.length]}</span>
    ))}
  </div>
)

const CREW = [2, 8]

export const CrewArt: FC = () => (
  <div className="mode-art crew-ride" aria-hidden>
    <div className="crew-car">
      <div>{CREW.map(number => <Buddy key={number} number={number} />)}</div>
      <i />
      <i />
    </div>
  </div>
)

export const PartyArt: FC = () => (
  <div className="mode-art party-line" aria-hidden>
    {PARTY.map(number => <Buddy key={number} number={number} />)}
  </div>
)
