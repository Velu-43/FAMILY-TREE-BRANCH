"""Cycle-safe bounded family tree viewport & relationship path selectors."""

from collections import deque

from django.core.cache import cache

from apps.families.models import Family, FamilyMembership
from apps.members.models import Member
from apps.members.serializers import MemberSerializer
from apps.roles.policies import VisibilityPolicyService

from .models import Relationship


def get_bounded_tree_viewport(
    *, family_id, root_member_id=None, max_up=3, max_down=3, max_nodes=150, viewer=None
) -> dict:
    """Return a bounded, cycle-safe, privacy-filtered subgraph centered on root_member_id."""
    max_up = max(0, min(int(max_up), 5))
    max_down = max(0, min(int(max_down), 5))
    max_nodes = max(1, min(int(max_nodes), 150))

    family = Family.objects.get(id=family_id)
    member_ids_in_family = list(
        FamilyMembership.objects.filter(family_id=family_id, member__isnull=False).values_list(
            "member_id", flat=True
        )
    )
    if not member_ids_in_family:
        return {"family_id": str(family_id), "root_member_id": None, "nodes": [], "edges": [], "truncated": False}

    # Resolve default root if omitted
    if not root_member_id:
        own = (
            FamilyMembership.objects.filter(
                family_id=family_id, user=viewer, member__isnull=False
            )
            .values_list("member_id", flat=True)
            .first()
        )
        root_member_id = own or member_ids_in_family[0]
    root_str = str(root_member_id)

    viewer_id = str(getattr(viewer, "id", "anon"))
    cache_key = f"ftb:tree:{family_id}:v{family.tree_version}:{root_str}:{max_up}:{max_down}:{viewer_id}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    # Load active family edges (single query, lightweight UUID tuples)
    raw_edges = list(
        Relationship.objects.filter(family_id=family_id).values_list(
            "id",
            "from_member_id",
            "to_member_id",
            "relation_type",
            "parent_kind",
            "status",
            "start_year",
            "end_year",
            "verification_status",
        )
    )

    parents_of: dict[str, list[str]] = {}
    children_of: dict[str, list[str]] = {}
    partners_of: dict[str, list[str]] = {}
    for _, frm, to, rtype, *_ in raw_edges:
        f_s, t_s = str(frm), str(to)
        if rtype == Relationship.RelationType.PARENT_OF:
            children_of.setdefault(f_s, []).append(t_s)
            parents_of.setdefault(t_s, []).append(f_s)
        else:
            partners_of.setdefault(f_s, []).append(t_s)
            partners_of.setdefault(t_s, []).append(f_s)

    generation: dict[str, int] = {root_str: 0}
    truncated = False

    # Upward BFS (ancestors -> negative generation offset)
    up_q = deque([(root_str, 0)])
    while up_q:
        node, depth = up_q.popleft()
        if depth >= max_up:
            continue
        for parent in parents_of.get(node, []):
            if parent not in generation:
                if len(generation) >= max_nodes:
                    truncated = True
                    break
                generation[parent] = -(depth + 1)
                up_q.append((parent, depth + 1))

    # Downward BFS (descendants -> positive generation offset)
    down_q = deque([(root_str, 0)])
    while down_q:
        node, depth = down_q.popleft()
        if depth >= max_down:
            continue
        for child in children_of.get(node, []):
            if child not in generation:
                if len(generation) >= max_nodes:
                    truncated = True
                    break
                generation[child] = depth + 1
                down_q.append((child, depth + 1))

    # Include siblings of root and partners of everyone currently in view
    for p in parents_of.get(root_str, []):
        for sib in children_of.get(p, []):
            if sib not in generation and len(generation) < max_nodes:
                generation[sib] = 0

    for node, gen in list(generation.items()):
        for partner in partners_of.get(node, []):
            if partner not in generation and len(generation) < max_nodes:
                generation[partner] = gen

    members_map = {
        str(m.id): m
        for m in Member.objects.filter(id__in=list(generation.keys())).select_related("native_place")
    }
    branch_map = {
        str(fm.member_id): {"branch_id": str(fm.branch_id) if fm.branch_id else None, "branch_name": fm.branch.name if fm.branch else None, "color_token": fm.branch.color_token if fm.branch else "emerald"}
        for fm in FamilyMembership.objects.filter(
            family_id=family_id, member_id__in=list(generation.keys())
        ).select_related("branch")
    }

    visible_ids: set[str] = set()
    nodes = []
    for mid, gen in generation.items():
        member = members_map.get(mid)
        if not member:
            continue
        if not VisibilityPolicyService.can_view_member(viewer, member, family_id):
            continue
        visible_ids.add(mid)
        safe = VisibilityPolicyService.serialize_member_safe(
            member, viewer, family_id, MemberSerializer(member).data
        )
        safe["generation"] = gen
        safe["has_more_ancestors"] = gen == -max_up and bool(parents_of.get(mid))
        safe["has_more_descendants"] = gen == max_down and bool(children_of.get(mid))
        safe.update(branch_map.get(mid, {}))
        nodes.append(safe)

    edges = [
        {
            "id": str(eid),
            "source": str(frm),
            "target": str(to),
            "relation_type": rtype,
            "parent_kind": pkind,
            "status": rstatus,
            "start_year": syear,
            "end_year": eyear,
            "verification_status": vstatus,
        }
        for eid, frm, to, rtype, pkind, rstatus, syear, eyear, vstatus in raw_edges
        if str(frm) in visible_ids and str(to) in visible_ids
    ]

    payload = {
        "family_id": str(family_id),
        "tree_version": family.tree_version,
        "root_member_id": root_str,
        "nodes": nodes,
        "edges": edges,
        "truncated": truncated,
    }
    cache.set(cache_key, payload, timeout=120)
    return payload


def find_relationship_path(*, family_id, from_member_id, to_member_id, viewer=None) -> dict:
    """Shortest path ('How am I related?') strictly within authorized family scope."""
    start, goal = str(from_member_id), str(to_member_id)
    if start == goal:
        return {"found": True, "steps": 0, "path": [], "label": "Self"}

    raw_edges = Relationship.objects.filter(family_id=family_id).values_list(
        "from_member_id", "to_member_id", "relation_type"
    )
    adj: dict[str, list[tuple[str, str]]] = {}
    for frm, to, rtype in raw_edges:
        f_s, t_s = str(frm), str(to)
        if rtype == Relationship.RelationType.PARENT_OF:
            adj.setdefault(f_s, []).append((t_s, "CHILD"))
            adj.setdefault(t_s, []).append((f_s, "PARENT"))
        else:
            adj.setdefault(f_s, []).append((t_s, "SPOUSE"))
            adj.setdefault(t_s, []).append((f_s, "SPOUSE"))

    visited = {start}
    queue = deque([(start, [])])
    while queue:
        cur, path = queue.popleft()
        if len(path) > 10:
            break
        for nxt, step_label in adj.get(cur, []):
            if nxt in visited:
                continue
            new_path = path + [{"member_id": nxt, "step": step_label}]
            if nxt == goal:
                member_ids = [start] + [p["member_id"] for p in new_path]
                members_by_id = {str(m.id): m for m in Member.objects.filter(id__in=member_ids)}
                for id_str in member_ids:
                    mem = members_by_id.get(id_str)
                    if not mem or not VisibilityPolicyService.can_view_member(viewer, mem, family_id):
                        return {"found": False, "steps": 0, "path": [], "label": "Path restricted by privacy"}
                steps_seq = tuple(p["step"] for p in new_path)
                human_label = _describe_relation(steps_seq)
                enriched = [
                    {
                        "member_id": p["member_id"],
                        "display_name": members_by_id[p["member_id"]].display_name,
                        "step": p["step"],
                    }
                    for p in new_path
                ]
                return {"found": True, "steps": len(new_path), "path": enriched, "label": human_label}
            visited.add(nxt)
            queue.append((nxt, new_path))

    return {"found": False, "steps": 0, "path": [], "label": "No direct path found in this family"}


def _describe_relation(steps: tuple[str, ...]) -> str:
    lookup = {
        ("PARENT",): "Parent",
        ("CHILD",): "Child",
        ("SPOUSE",): "Spouse / Partner",
        ("PARENT", "CHILD"): "Sibling",
        ("PARENT", "PARENT"): "Grandparent",
        ("CHILD", "CHILD"): "Grandchild",
        ("PARENT", "PARENT", "CHILD"): "Aunt / Uncle (Chithappa / Periyappa / Mama / Athai)",
        ("PARENT", "CHILD", "CHILD"): "Niece / Nephew",
        ("PARENT", "PARENT", "CHILD", "CHILD"): "First Cousin",
        ("SPOUSE", "PARENT"): "Parent-in-law",
        ("PARENT", "SPOUSE"): "Step-parent / Parent's Spouse",
        ("CHILD", "SPOUSE"): "Child-in-law",
        ("SPOUSE", "PARENT", "CHILD"): "Sibling-in-law",
    }
    return lookup.get(steps, " → ".join(steps).title())
