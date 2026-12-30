"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, GitBranch, Layers } from "lucide-react";

export interface PreviewNode {
  id: string;
  display_name: string;
  generation: number;
  is_living: boolean;
  is_minor: boolean;
  birth_year: number | null;
}

export interface PreviewEdge {
  id: string;
  source: string;
  target: string;
  relation_type: "PARENT_OF" | "PARTNER_OF";
}

export function TreePreviewCard({
  familyId,
  nodes,
  edges,
  branchCount,
}: {
  familyId: string;
  nodes: PreviewNode[];
  edges: PreviewEdge[];
  branchCount: number;
}) {
  const { positioned, edgeLines, genCount, viewHeight } = useMemo(() => {
    const byGen = new Map<number, PreviewNode[]>();
    for (const n of nodes) {
      const list = byGen.get(n.generation) || [];
      list.push(n);
      byGen.set(n.generation, list);
    }
    const gens = Array.from(byGen.keys()).sort((a, b) => a - b);
    const width = 640;
    const rowH = 92;
    const topPad = 42;
    const height = Math.max(240, gens.length * rowH + topPad + 20);

    const coords = new Map<string, { x: number; y: number; node: PreviewNode }>();
    gens.forEach((g, rIdx) => {
      const row = byGen.get(g) || [];
      const maxRow = Math.min(row.length, 5);
      const spacing = width / (maxRow + 1);
      row.slice(0, maxRow).forEach((node, cIdx) => {
        coords.set(node.id, {
          x: spacing * (cIdx + 1),
          y: topPad + rIdx * rowH,
          node,
        });
      });
    });

    const lines = edges
      .map((e) => {
        const s = coords.get(e.source);
        const t = coords.get(e.target);
        if (!s || !t) return null;
        return { id: e.id, x1: s.x, y1: s.y, x2: t.x, y2: t.y, type: e.relation_type };
      })
      .filter(Boolean) as {
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      type: "PARENT_OF" | "PARTNER_OF";
    }[];

    return {
      positioned: Array.from(coords.values()),
      edgeLines: lines,
      genCount: gens.length,
      viewHeight: height,
    };
  }, [nodes, edges]);

  return (
    <section className="rr-panel overflow-hidden rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4 rr-subtle-rule">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
            Lineage Snapshot
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold">Family Tree Overview</h2>
        </div>
        <Link
          href={`/families/${familyId}/tree`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#183B2D] px-4 py-2 text-xs font-semibold text-[#F7F0E3] transition hover:bg-[#263B30]"
        >
          View Tree <ArrowRight className="h-3.5 w-3.5 text-[#C9A45C]" />
        </Link>
      </div>

      {/* Real Counts Strip */}
      <div className="mt-4 flex flex-wrap gap-3">
        <div
          className="flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs"
          style={{ backgroundColor: "var(--rr-bg)", borderColor: "var(--rr-border)" }}
        >
          <Layers className="h-4 w-4 text-[#C9A45C]" />
          <span className="opacity-70">Generations:</span>
          <strong className="font-serif text-sm">{genCount}</strong>
        </div>
        <div
          className="flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs"
          style={{ backgroundColor: "var(--rr-bg)", borderColor: "var(--rr-border)" }}
        >
          <GitBranch className="h-4 w-4 text-[#A4A88B]" />
          <span className="opacity-70">Branches:</span>
          <strong className="font-serif text-sm">{branchCount}</strong>
        </div>
      </div>

      {/* Real Interactive SVG Preview */}
      <div
        className="mt-5 overflow-hidden rounded-2xl border p-2"
        style={{ backgroundColor: "var(--rr-bg)", borderColor: "var(--rr-border)" }}
      >
        {positioned.length === 0 ? (
          <div className="flex h-52 items-center justify-center text-sm opacity-70">
            No tree nodes yet. Open View Tree to add your first ancestor.
          </div>
        ) : (
          <svg
            viewBox={`0 0 640 ${viewHeight}`}
            className="h-auto w-full"
            role="img"
            aria-label="Interactive family tree preview"
          >
            {/* Subtle tree rings */}
            <circle cx="320" cy={viewHeight / 2} r="130" stroke="#C9A45C" strokeWidth="0.5" opacity="0.18" fill="none" />
            <circle cx="320" cy={viewHeight / 2} r="190" stroke="#A4A88B" strokeWidth="0.5" strokeDasharray="3 4" opacity="0.18" fill="none" />

            {/* Real edges */}
            {edgeLines.map((l) =>
              l.type === "PARTNER_OF" ? (
                <line
                  key={l.id}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  stroke="#C9A45C"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />
              ) : (
                <path
                  key={l.id}
                  d={`M ${l.x1} ${l.y1 + 18} C ${l.x1} ${(l.y1 + l.y2) / 2}, ${l.x2} ${(l.y1 + l.y2) / 2}, ${l.x2} ${l.y2 - 18}`}
                  fill="none"
                  stroke="#183B2D"
                  strokeWidth="1.5"
                  opacity="0.55"
                />
              )
            )}

            {/* Real nodes */}
            {positioned.map(({ x, y, node }) => {
              const shortName =
                node.display_name.length > 15
                  ? `${node.display_name.slice(0, 14)}…`
                  : node.display_name;
              return (
                <g key={node.id} transform={`translate(${x}, ${y})`}>
                  <Link href={`/families/${familyId}/members/${node.id}`}>
                    <rect
                      x="-54"
                      y="-20"
                      width="108"
                      height="40"
                      rx="10"
                      fill={node.is_living ? "#183B2D" : "#EAE3D3"}
                      stroke={node.is_minor ? "#C9A45C" : node.is_living ? "#C9A45C" : "#A4A88B"}
                      strokeWidth={node.is_minor ? "1.6" : "1.1"}
                    />
                    <text
                      textAnchor="middle"
                      y="-2"
                      fill={node.is_living ? "#F7F0E3" : "#292D29"}
                      fontSize="10.5"
                      fontFamily="Georgia, serif"
                      fontWeight="600"
                    >
                      {shortName}
                    </text>
                    <text
                      textAnchor="middle"
                      y="12"
                      fill={node.is_living ? "#DFC48A" : "#5B6258"}
                      fontSize="8.5"
                      fontFamily="Inter, sans-serif"
                    >
                      {node.is_minor ? "Protected Minor" : node.birth_year ?? "Year unknown"}
                    </text>
                  </Link>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </section>
  );
}
