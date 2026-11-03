"use client";

import { useState, useSyncExternalStore } from "react";
import { MagiId, PartialResults, Verdict } from "@/types/magi";

const COLORS: Record<Verdict, string> = {
  APPROVE: "var(--green-ok)",
  REJECT: "var(--red-ng)",
  ABSTAIN: "var(--blue-info)",
  DEADLOCK: "var(--amber)",
};

const VERDICT_TEXT: Record<Verdict, string> = {
  APPROVE: "承 認",
  REJECT: "否 決",
  ABSTAIN: "棄 権",
  DEADLOCK: "膠 着",
};

function rand(digits: number) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return String(Math.floor(Math.random() * (max - min + 1)) + min);
}

export interface DiagramDecor {
  flickerDelays: Record<MagiId, string>;
  code: string;
  ext: string;
}

let cachedStandbyCode: string | undefined;

// Picked once per page load on the client; the server renders a placeholder so hydration stays consistent.
function getStandbyCode() {
  cachedStandbyCode ??= rand(3);
  return cachedStandbyCode;
}

const subscribeNoop = () => () => {};

export function createDiagramDecor(): DiagramDecor {
  const delay = () => `${Math.floor(Math.random() * 180)}ms`;
  return {
    flickerDelays: { BALTHASAR: delay(), CASPER: delay(), MELCHIOR: delay() },
    code: rand(3),
    ext: rand(4),
  };
}

interface Props {
  partialResults: PartialResults;
  processingUnits: Set<MagiId>;
  finalVerdict: Verdict | null;
  decor: DiagramDecor | null;
}

const SHAPES: Array<{ id: MagiId; label: string; cls: string }> = [
  { id: "BALTHASAR", label: "BALTHASAR • 2", cls: "wise-balthasar" },
  { id: "CASPER", label: "CASPER • 3", cls: "wise-casper" },
  { id: "MELCHIOR", label: "MELCHIOR • 1", cls: "wise-melchior" },
];

export default function MagiDiagram({ partialResults, processingUnits, finalVerdict, decor }: Props) {
  const [modalId, setModalId] = useState<MagiId | null>(null);
  const standbyCode = useSyncExternalStore(subscribeNoop, getStandbyCode, () => "---");

  const isProcessing = processingUnits.size > 0;
  const verdictColor = isProcessing ? "#f7ca62" : finalVerdict ? COLORS[finalVerdict] : "#3caee0";
  const modalResult = modalId ? partialResults[modalId] : undefined;

  return (
    <>
      <div className="magi-grid">
        <svg className="magi-connections" viewBox="0 0 900 600" aria-hidden="true">
          <path d="M350 331L314 424 M550 331L586 424 M375 494H525" />
        </svg>

        {/* System status */}
        <div className="magi-sys-status">
          <div>CODE:{decor?.code ?? standbyCode}</div>
          <div className="magi-sys-status-inner">
            <div>FILE:MAGI_SYS</div>
            <div>EXT:{decor?.ext ?? "STBY"}</div>
            <div>EX_MODE:OFF</div>
            <div>PRIORITY:AAA</div>
          </div>
        </div>

        {/* Verdict badge; its border uses currentColor */}
        <div className={`magi-verdict${isProcessing ? " flicker" : ""}`} style={{ color: verdictColor }}>
          <div className="magi-verdict-inner">
            {isProcessing ? "審議中" : finalVerdict ? VERDICT_TEXT[finalVerdict] : "情 報"}
          </div>
        </div>

        {/* Decorative headers */}
        {([["left", "提 訴"], ["right", "決 議"]] as const).map(([side, label]) => (
          <div key={side} className={`magi-header-deco ${side}`}>
            <div className="magi-header-deco-bar" />
            <div className="magi-header-deco-bar" />
            <span>{label}</span>
            <div className="magi-header-deco-bar" />
            <div className="magi-header-deco-bar" />
          </div>
        ))}

        {/* Three MAGI units */}
        {SHAPES.map(({ id, label, cls }) => {
          const result = partialResults[id];
          const processing = processingUnits.has(id);
          return (
            <div
              key={id}
              className={`wise-man ${cls}`}
              onClick={() => result && setModalId(id)}
              style={{ cursor: result ? "pointer" : "default" }}
            >
              <div
                className={`wise-inner${processing ? " flicker-fast" : ""}`}
                style={{
                  "--wise-bg": COLORS[result?.vote ?? "ABSTAIN"],
                  animationDelay: processing && decor ? decor.flickerDelays[id] : "0ms",
                } as React.CSSProperties}
              >
                {label}
              </div>
            </div>
          );
        })}

        <div className="magi-center-title">MAGI</div>
      </div>

      {/* Reasoning modal */}
      {modalResult && (
        <div className="modal-overlay" onClick={() => setModalId(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                <span>{SHAPES.find((s) => s.id === modalResult.id)?.label}</span>
                <span className="modal-model-info">
                  MODEL: {modalResult.model} • REASONING: {modalResult.reasoningLevel}
                </span>
              </span>
              <button className="modal-close" onClick={() => setModalId(null)}>✕</button>
            </div>
            <div className="modal-body">
              {modalResult.isCritical && (
                <div className="modal-critical">⚠ CRITICAL MATTER — 重大議題</div>
              )}
              <div className="modal-vote" style={{ color: COLORS[modalResult.vote] }}>
                {VERDICT_TEXT[modalResult.vote]}
              </div>
              <p className="modal-reasoning">{modalResult.reasoning}</p>
              {modalResult.error && (
                <p className="modal-error">ERR: {modalResult.error}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
