import { FC, SyntheticEvent, useState } from "react";
import { PagePoint } from "@/types";

type Size = { width: number; height: number };

export const PointImage: FC<{
  src: string;
  point: PagePoint | null;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
}> = ({ src, point, onLoad }) => {
  const [size, setSize] = useState<Size | null>(null);

  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    setSize(naturalWidth > 0 && naturalHeight > 0 ? { width: naturalWidth, height: naturalHeight } : null);
    onLoad?.(event);
  };

  return (
    <div className="relative h-full w-full">
      <picture className="block h-full w-full">
        <img src={src} alt="" className="block h-full w-full object-contain" onLoad={handleLoad} />
      </picture>
      {point && size && (
        <svg
          viewBox={`0 0 ${size.width / size.height} 1`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Правильная точка"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <g transform={`translate(${point.x * size.width / size.height} ${point.y})`}>
            <circle r={point.radius} fill="#22c55e" fillOpacity="0.3" stroke="#052e16" strokeOpacity="0.7" strokeWidth="0.018" />
            <circle r={point.radius} fill="none" stroke="#4ade80" strokeWidth="0.01" />
            <circle r="0.012" fill="#fde047" stroke="#052e16" strokeWidth="0.004" />
            <circle r={point.radius} fill="none" stroke="#fde047" strokeWidth="0.008" className="animate-audioRing" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
          </g>
        </svg>
      )}
    </div>
  );
};
