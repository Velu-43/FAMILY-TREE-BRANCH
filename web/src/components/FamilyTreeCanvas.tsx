"use client";

import React, { useMemo } from "react";
import {
  Background,
  Controls,
  Edge,
  Handle,
  MarkerType,
  MiniMap,
  Node,
  NodeProps,
  Position,
  ReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Compass, Shield, User } from "lucide-react";

export interface TreeMemberNode {
  id: string;
  display_name: string;
  gender: string;
  is_living: boolean;
  is_minor: boolean;
  birth_year: number | null;
  death_year: number | null;
  native_place_name?: string | null;
  generation: number;
  branch_name?: string | null;
  default_visibility: string;
}

export interface TreeEdge {
  id: string;
  source: string;
  target: string;
  relation_type: "PARENT_OF" | "PARTNER_OF";
  parent_kind: string;
  status: string;
}

type CardData = {
  member: TreeMemberNode;
  isRoot: boolean;
  onSelect: (m: TreeMemberNode) => void;
};

function MemberCard({ data }: NodeProps<Node<CardData>>) {
  const { member, isRoot, onSelect } = data;
  return (
    <button
      type="button"
      onClick={() => onSelect(member)}
      className="w-56 rounded-2xl border-2 p-3.5 text-left shadow-sm transition hover:shadow-md"
      style={{
        backgroundColor: "var(--rr-surface)",
        color: "var(--rr-ink)",
        borderColor: isRoot
          ? "#C9A45C"
          : member.is_living
            ? "#263B30"
            : "var(--rr-border)",
        boxShadow: isRoot
          ? "0 0 0 3px rgba(201, 164, 92, 0.28), 0 8px 20px -10px rgba(24, 59, 45, 0.35)"
          : undefined,
      }}
    >
      <Handle type="target" position={Position.Top} className="!h-2.5 !w-2.5 !border-2 !border-[#F7F0E3] !bg-[#183B2D]" />
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            member.is_living ? "bg-[#183B2D] text-[#DFC48A]" : "bg-[#EAE3D3] text-[#292D29]"
          }`}
        >
          <User className="h-4 w-4" />
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {isRoot && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#183B2D] px-2 py-0.5 text-[10px] font-semibold text-[#DFC48A]">
              <Compass className="h-2.5 w-2.5" /> Focus
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              member.is_minor
                ? "bg-[#C9A45C]/25 text-[#292D29]"
                : member.is_living
                  ? "bg-[#183B2D]/10 text-[#183B2D]"
                  : "bg-[#EAE3D3] text-[#5B6258]"
            }`}
          >
            {member.is_minor ? "Minor" : member.is_living ? "Living" : "Deceased"}
          </span>
        </div>
      </div>

      <p className="mt-2.5 truncate font-serif text-sm font-semibold">{member.display_name}</p>
      <p className="mt-0.5 text-xs opacity-70">
        {member.birth_year ?? "?"}
        {!member.is_living ? ` – ${member.death_year ?? "?"}` : " · Present"}
      </p>
      {member.native_place_name && (
        <p className="mt-1 truncate text-[11px] opacity-65">{member.native_place_name}</p>
      )}
      <div className="mt-2 flex items-center justify-between border-t pt-2 text-[10px] opacity-60 rr-subtle-rule">
        <span>Gen {member.generation > 0 ? `+${member.generation}` : member.generation}</span>
        <span className="inline-flex items-center gap-1">
          <Shield className="h-3 w-3 text-[#C9A45C]" /> {member.default_visibility}
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2.5 !w-2.5 !border-2 !border-[#F7F0E3] !bg-[#183B2D]" />
    </button>
  );
}

const nodeTypes = { memberCard: MemberCard };

export function FamilyTreeCanvas({
  members,
  edges,
  rootId,
  onSelect,
}: {
  members: TreeMemberNode[];
  edges: TreeEdge[];
  rootId: string | null;
  onSelect: (m: TreeMemberNode) => void;
}) {
  const { rfNodes, rfEdges } = useMemo(() => {
    const byGen = new Map<number, TreeMemberNode[]>();
    for (const m of members) {
      const list = byGen.get(m.generation) || [];
      list.push(m);
      byGen.set(m.generation, list);
    }

    const sortedGens = Array.from(byGen.keys()).sort((a, b) => a - b);
    const xGap = 270;
    const yGap = 200;

    const nodes: Node<CardData>[] = [];
    for (const gen of sortedGens) {
      const row = byGen.get(gen) || [];
      const rowWidth = (row.length - 1) * xGap;
      row.forEach((member, idx) => {
        nodes.push({
          id: member.id,
          type: "memberCard",
          position: { x: idx * xGap - rowWidth / 2, y: gen * yGap },
          data: { member, isRoot: member.id === rootId, onSelect },
        });
      });
    }

    const mappedEdges: Edge[] = edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.relation_type === "PARTNER_OF" ? "straight" : "smoothstep",
      animated: false,
      label: e.relation_type === "PARTNER_OF" ? "Spouse" : e.parent_kind !== "BIOLOGICAL" ? e.parent_kind : undefined,
      style:
        e.relation_type === "PARTNER_OF"
          ? { stroke: "#C9A45C", strokeWidth: 2, strokeDasharray: "6 4" }
          : { stroke: "#183B2D", strokeWidth: 2 },
      markerEnd:
        e.relation_type === "PARENT_OF"
          ? { type: MarkerType.ArrowClosed, color: "#183B2D" }
          : undefined,
    }));

    return { rfNodes: nodes, rfEdges: mappedEdges };
  }, [members, edges, rootId, onSelect]);

  return (
    <div
      className="h-[calc(100vh-140px)] w-full overflow-hidden rounded-2xl border shadow-inner"
      style={{ backgroundColor: "var(--rr-surface-muted)", borderColor: "var(--rr-border)" }}
    >
      <ReactFlow nodes={rfNodes} edges={rfEdges} nodeTypes={nodeTypes} fitView minZoom={0.25} maxZoom={1.8}>
        <Background gap={22} size={1.2} color="#A4A88B" />
        <Controls />
        <MiniMap pannable zoomable nodeColor="#183B2D" maskColor="rgba(24, 59, 45, 0.12)" />
      </ReactFlow>
    </div>
  );
}
