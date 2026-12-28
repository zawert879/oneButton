import { QuestionAnswerType } from "@/data"
import type { PayloadStartQuestion } from "@/types"
import { formatPageText } from "./utils"

type Question = Pick<PayloadStartQuestion, 'answerType' | 'answerGroup' | 'rightAnswer'>

const letters = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export const hasOptions = (question: Question): boolean =>
  question.answerType === QuestionAnswerType.Group && question.answerGroup.length > 0

export const rightVariants = (question: Question): Set<string> => {
  const right = new Set((question.rightAnswer ?? []).map(answer => answer.trim().toLowerCase()))
  return new Set(question.answerGroup.map(({ variant }) => variant).filter(variant => right.has(variant.trim().toLowerCase())))
}

export const answerCaption = (question: Question, pageText: string): string => {
  if (hasOptions(question) || question.answerType === QuestionAnswerType.Point) {
    return ''
  }

  const answer = formatPageText(question.rightAnswer?.find(item => item.trim())).trim()
  return letters(pageText).includes(letters(answer)) ? '' : answer
}
