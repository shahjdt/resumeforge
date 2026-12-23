"use client";

import { useEffect, useRef, useState } from "react";
import DocView from "./doc-view";
import type { DocData } from "@/lib/types";

/**
 * Renders the A4 document at true 794px width and scales it to the container,
 * so the preview is pixel-identical to the printed/exported layout.
 */
export default function ScaledDoc({
  data,
  template,
  maxHeight,
  baseWidth = 794,
}: {
  data: DocData;
  template: string;
  maxHeight?: number;
  baseWidth?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [height, setHeight] = useState(1123);

  useEffect(() => {
    const el = wrap.current;
    const node = inner.current;
    if (!el || !node) return;
    const measure = () => {
      const w = el.clientWidth || baseWidth;
      setScale(Math.min(1, w / baseWidth));
      setHeight(node.offsetHeight || 1123);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(node);
    return () => ro.disconnect();
  }, [baseWidth, data, template]);

  const h = Math.round(height * scale);
  return (
    <div ref={wrap} style={{ width: "100%", overflow: "hidden" }}>
      <div
        style={{
          width: "100%",
          height: maxHeight ? Math.min(maxHeight, h) : h,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div ref={inner} className="doc-scaler" style={{ transform: `scale(${scale})`, width: baseWidth }}>
          <DocView data={data} template={template} />
        </div>
      </div>
    </div>
  );
}
