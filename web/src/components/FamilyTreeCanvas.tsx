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
import { Shield, Sparkles, User } from "lucide-react";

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
      className={`w-56 rounded-2xl border-2 bg-white p-3.5 text-left shadow-sm transition hover:shadow-md ${
        isRoot
          ? "border-brand-600 ring-2 ring-brand-500/20"
          : member.is_living
            ? "border-emerald-200 hover:border-emerald-400"
            : "border-stone-300 hover:border-stone-400"
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-brand-600" />
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            member.is_living ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"
          }`}
        >
          <User className="h-4 w-4" />
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {isRoot && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-700 px-2 py-0.5 text-[10px] font-semibold text-white">
              <Sparkles className="h-2.5 w-2.5" /> Focus
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              member.is_minor
                ? "bg-amber-100 text-amber-800"
                : member.is_living
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-stone-100 text-stone-600"
            }`}
          >
            {member.is_minor ? "Minor" : member.is_living ? "Living" : "Deceased"}
          </span>
        </div>
      </div>

      <p className="mt-2.5 truncate text-sm font-bold text-stone-900">{member.display_name}</p>
      <p className="mt-0.5 text-xs text-stone-500">
        {member.birth_year ?? "?"}
        {!member.is_living ? ` – ${member.death_year ?? "?"}` : " · Present"}
      </p>
      {member.native_place_name && (
        <p className="mt-1 truncate text-[11px] text-stone-500">{member.native_place_name}</p>
      )}
      <div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-2 text-[10px] text-stone-400">
        <span>Gen {member.generation > 0 ? `+${member.generation}` : member.generation}</span>
        <span className="inline-flex items-center gap-1">
          <Shield className="h-3 w-3" /> {member.default_visibility}
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-brand-600" />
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
          ? { stroke: "#d97706", strokeWidth: 2, strokeDasharray: "5 4" }
          : { stroke: "#059669", strokeWidth: 2 },
      markerEnd:
        e.relation_type === "PARENT_OF"
          ? { type: MarkerType.ArrowClosed, color: "#059669" }
          : undefined,
    }));

    return { rfNodes: nodes, rfEdges: mappedEdges };
  }, [members, edges, rootId, onSelect]);

  return (
    <div className="h-[calc(100vh-140px)] w-full rounded-2xl border border-stone-200 bg-stone-50 shadow-inner">
      <ReactFlow nodes={rfNodes} edges={rfEdges} nodeTypes={nodeTypes} fitView minZoom={0.25} maxZoom={1.8}>
        <Background gap={20} size={1} color="#d6d3d1" />
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </div>
  );
}
