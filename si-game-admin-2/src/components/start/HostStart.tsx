import { FC, useState } from "react"
import { FunPage } from "./FunPage"
import { ModeSelect } from "./ModeSelect"
import { QuizSetup } from "./QuizSetup"

export const HostStart: FC = () => {
  const [isQuiz, setIsQuiz] = useState(false)

  return (
    <FunPage>
      {isQuiz ? <QuizSetup onBack={() => setIsQuiz(false)} /> : <ModeSelect onQuiz={() => setIsQuiz(true)} />}
    </FunPage>
  )
}
