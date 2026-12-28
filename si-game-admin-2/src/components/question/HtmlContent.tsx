import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import { PageSnapshotType } from "@/types";
import { isAbsoluteUrl, mediaUrl } from "@/utils/api";
import { htmlEventOf, postHtmlControl, releaseFrameFocus, type HtmlControl } from "@/utils/htmlGame";

export const hasHtmlContent = (page: PageSnapshotType): boolean => !!page.htmlFile || !!page.html?.trim();

export type HtmlFrameHandle = {
  frame: HTMLIFrameElement | null;
};

type HtmlFrameProps = {
  page: PageSnapshotType;
  gameId: string | null;
  scripts: boolean;
  interactive?: boolean;
  sound?: boolean;
  className?: string;
  onLoad?: () => void;
};

const sourceOf = (page: PageSnapshotType, gameId: string | null) => {
  const inline = page.html?.trim() ?? "";
  if (page.htmlFile) {
    return { src: mediaUrl(gameId, "Html", page.htmlFile) };
  }
  return isAbsoluteUrl(inline) ? { src: inline } : { srcDoc: page.html ?? "" };
};

export const HtmlFrame = forwardRef<HtmlFrameHandle, HtmlFrameProps>(function HtmlFrame(
  { page, gameId, scripts, interactive = false, sound = false, className, onLoad },
  ref,
) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  useImperativeHandle(ref, () => ({
    get frame() {
      return frameRef.current;
    },
  }), []);

  useEffect(() => {
    const keepFocus = () => {
      setTimeout(() => {
        if (!interactiveRef.current) {
          releaseFrameFocus(frameRef.current);
        }
      }, 0);
    };
    window.addEventListener("blur", keepFocus);
    return () => {
      window.removeEventListener("blur", keepFocus);
      if (!document.hasFocus()) {
        window.focus();
      }
    };
  }, []);

  return (
    <iframe
      ref={frameRef}
      title="HTML"
      sandbox={scripts ? "allow-scripts" : ""}
      allow={sound ? "autoplay" : undefined}
      referrerPolicy="no-referrer"
      tabIndex={interactive ? 0 : -1}
      onLoad={onLoad}
      className={`block h-full w-full border-0 bg-white ${interactive ? "" : "pointer-events-none"} ${className ?? ""}`}
      {...sourceOf(page, gameId)}
    />
  );
});

const HOST_GREETING: HtmlControl = { action: "hello", name: "Ведущий", role: "showman" };

export const HostHtml = ({ page, gameId, isPreview }: { page: PageSnapshotType; gameId: string | null; isPreview?: boolean }) => {
  const handleRef = useRef<HtmlFrameHandle>(null);

  const greet = useCallback(() => {
    postHtmlControl(handleRef.current?.frame ?? null, HOST_GREETING);
  }, []);
  const onLoad = useCallback(() => {
    const frame = handleRef.current?.frame ?? null;
    greet();
    postHtmlControl(frame, { action: "set-volume", volume: 0 });
    postHtmlControl(frame, { action: "play" });
  }, [greet]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (htmlEventOf(event, handleRef.current?.frame ?? null) === "hello") {
        greet();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [greet]);

  return <HtmlFrame ref={handleRef} page={page} gameId={gameId} scripts={!isPreview} onLoad={onLoad} />;
};
