import { FC, useCallback, useEffect, useRef, useState } from "react";
import { client } from "@/client";
import { QuestionAnswerType } from "@/data";
import { PageSnapshotType, RequestAnswerHtml } from "@/types";
import { FitText } from "@/components/FitText";
import { answeringPlayer, toMediaVolume, useGameStore, type PlayerView } from "@/store/game";
import { htmlEventOf, postHtmlControl, releaseFrameFocus, type HtmlControl } from "@/utils/htmlGame";
import { notifyError } from "@/utils/notify";
import { HtmlFrame, type HtmlFrameHandle } from "./HtmlContent";

type Turn = Omit<RequestAnswerHtml, "isRight">;

const SCREEN_NAME = "Игроки";

const greetingOf = (player: PlayerView | null): HtmlControl => player
  ? { action: "hello", name: player.name || "Без имени", role: "player", sum: player.score }
  : { action: "hello", name: SCREEN_NAME, role: "viewer" };

export const HtmlStage: FC<{ page: PageSnapshotType }> = ({ page }) => {
  const gameId = useGameStore(state => state.gameId);
  const isGame = useGameStore(state => state.question?.answerType === QuestionAnswerType.Client);
  const answering = useGameStore(answeringPlayer);
  const answered = useGameStore(state => state.answeredBy !== null);
  const isPlaying = useGameStore(state => state.media?.isPlaying ?? true);
  const volume = useGameStore(state => toMediaVolume(state.settings?.playerVolume));
  const answeringId = answering?.id ?? null;
  const [run, setRun] = useState(0);
  const handleRef = useRef<HtmlFrameHandle>(null);
  const loadedRef = useRef(false);
  const usedRef = useRef(false);
  const completedRef = useRef(false);
  const turnRef = useRef<Turn | null>(null);

  const post = useCallback((control: HtmlControl) => postHtmlControl(handleRef.current?.frame ?? null, control), []);
  const greet = useCallback(() => post(greetingOf(answeringPlayer(useGameStore.getState()))), [post]);

  const beginTurn = useCallback(() => {
    const state = useGameStore.getState();
    const player = answeringPlayer(state);
    if (!player || !state.question || !state.questionPage) {
      return;
    }
    usedRef.current = true;
    turnRef.current = { questionId: state.question.id, pageIndex: state.questionPage.pageIndex, playerId: player.id };
    if (isGame) {
      const frame = handleRef.current?.frame;
      frame?.focus();
      frame?.contentWindow?.focus();
    }
    greet();
    post({ action: "answer" });
  }, [greet, isGame, post]);

  const endTurn = useCallback(() => {
    turnRef.current = null;
    post({ action: "answer-end" });
    releaseFrameFocus(handleRef.current?.frame ?? null);
  }, [post]);

  useEffect(() => {
    if (!answeringId) {
      return;
    }
    if (isGame && usedRef.current) {
      loadedRef.current = false;
      usedRef.current = false;
      completedRef.current = false;
      setRun(current => current + 1);
    } else if (loadedRef.current) {
      beginTurn();
    }
    return endTurn;
  }, [answeringId, beginTurn, endTurn, isGame]);

  useEffect(() => {
    if (loadedRef.current) {
      post({ action: "set-volume", volume });
    }
  }, [post, volume]);

  useEffect(() => {
    if (loadedRef.current && !completedRef.current) {
      post({ action: isPlaying ? "play" : "pause" });
    }
  }, [isPlaying, post]);

  const onLoad = useCallback(() => {
    const state = useGameStore.getState();
    loadedRef.current = true;
    greet();
    post({ action: "set-volume", volume: toMediaVolume(state.settings?.playerVolume) });
    post({ action: state.media?.isPlaying ?? true ? "play" : "pause" });
    beginTurn();
  }, [beginTurn, greet, post]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const type = htmlEventOf(event, handleRef.current?.frame ?? null);
      if (type === "hello") {
        greet();
      } else if (type === "completed") {
        completedRef.current = true;
      } else if (type && turnRef.current) {
        const turn = turnRef.current;
        turnRef.current = null;
        client.answerHtml({ ...turn, isRight: type === "answer-right" })
          .catch((error: unknown) => notifyError(error, "Не удалось засчитать ответ мини-игры"));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [greet]);

  const isInteractive = isGame && !!answering;
  const hint = answering
    ? `Играет ${answering.name || "Без имени"}: клавиатура, мышь или касание на этом экране`
    : "Нажмите свою кнопку, чтобы играть";

  return (
    <div className="flex h-full w-full flex-col gap-[1.2vmin]">
      {isGame && !answered && (
        <div className="h-[6vmin] w-full shrink-0 text-yellow-100" aria-live="polite">
          <FitText className="text-[length:min(4.5vh,3vw)]">{hint}</FitText>
        </div>
      )}
      <div className={`min-h-0 w-full flex-1 overflow-hidden rounded-xl ${isInteractive ? "ring-[0.6vmin] ring-yellow-300" : ""}`}>
        <HtmlFrame
          key={run}
          ref={handleRef}
          page={page}
          gameId={gameId}
          scripts
          sound
          interactive={isInteractive}
          onLoad={onLoad}
        />
      </div>
    </div>
  );
};
