from collections import deque

from django.db import transaction

from apps.audit.services import log_audit_event
from apps.families.models import Family

from .models import Relationship, RelationshipHistory


def would_create_parent_cycle(family_id, parent_id, child_id) -> bool:
    """Return True if adding parent_id -> child_id would create an ancestor cycle."""
    if str(parent_id) == str(child_id):
        return True
    # Check if child_id is already an ancestor of parent_id (BFS upward from parent_id)
    visited = {str(parent_id)}
    queue = deque([str(parent_id)])
    edges_qs = Relationship.objects.filter(
        family_id=family_id, relation_type=Relationship.RelationType.PARENT_OF
    ).values_list("from_member_id", "to_member_id")
    parents_of: dict[str, list[str]] = {}
    for frm, to in edges_qs:
        parents_of.setdefault(str(to), []).append(str(frm))

    target = str(child_id)
    while queue:
        cur = queue.popleft()
        for anc in parents_of.get(cur, []):
            if anc == target:
                return True
            if anc not in visited:
                visited.add(anc)
                queue.append(anc)
    return False


def _snapshot(rel: Relationship) -> dict:
    return {
        "from_member_id": str(rel.from_member_id),
        "to_member_id": str(rel.to_member_id),
        "relation_type": rel.relation_type,
        "parent_kind": rel.parent_kind,
        "status": rel.status,
        "start_year": rel.start_year,
        "end_year": rel.end_year,
        "verification_status": rel.verification_status,
    }


@transaction.atomic
def create_relationship(*, family_id, validated_data, actor, request=None) -> Relationship:
    from_member = validated_data["from_member"]
    to_member = validated_data["to_member"]
    rel_type = validated_data["relation_type"]

    if from_member.id == to_member.id:
        raise ValueError("A member cannot be related to themselves.")

    if rel_type == Relationship.RelationType.PARENT_OF:
        if would_create_parent_cycle(family_id, from_member.id, to_member.id):
            raise ValueError(
                "Invalid relationship: adding this parent link would create an ancestor cycle."
            )
    else:
        if str(from_member.id) > str(to_member.id):
            from_member, to_member = to_member, from_member
            validated_data["from_member"] = from_member
            validated_data["to_member"] = to_member

    existing = Relationship.objects.filter(
        family_id=family_id,
        from_member=from_member,
        to_member=to_member,
        relation_type=rel_type,
    ).first()
    if existing:
        raise ValueError("This relationship already exists in this family.")

    rel = Relationship.objects.create(family_id=family_id, **validated_data)
    RelationshipHistory.objects.create(
        relationship=rel,
        action="CREATED",
        before_state={},
        after_state=_snapshot(rel),
        changed_by_user=actor,
    )
    Family.objects.filter(id=family_id).first().bump_tree_version()
    log_audit_event(
        action="relationship.created",
        target_type="Relationship",
        target_id=rel.id,
        family_id=family_id,
        actor=actor,
        metadata=_snapshot(rel),
        request=request,
    )
    return rel


@transaction.atomic
def update_relationship(*, rel: Relationship, validated_data, actor, request=None) -> Relationship:
    before = _snapshot(rel)
    for key, value in validated_data.items():
        setattr(rel, key, value)
    rel.full_clean()
    rel.save()
    RelationshipHistory.objects.create(
        relationship=rel,
        action="UPDATED",
        before_state=before,
        after_state=_snapshot(rel),
        changed_by_user=actor,
    )
    Family.objects.filter(id=rel.family_id).first().bump_tree_version()
    log_audit_event(
        action="relationship.updated",
        target_type="Relationship",
        target_id=rel.id,
        family_id=rel.family_id,
        actor=actor,
        request=request,
    )
    return rel


@transaction.atomic
def delete_relationship(*, rel: Relationship, actor, request=None) -> None:
    before = _snapshot(rel)
    rel.soft_delete(actor=actor)
    RelationshipHistory.objects.create(
        relationship=rel,
        action="DELETED",
        before_state=before,
        after_state={},
        changed_by_user=actor,
    )
    Family.objects.filter(id=rel.family_id).first().bump_tree_version()
    log_audit_event(
        action="relationship.deleted",
        target_type="Relationship",
        target_id=rel.id,
        family_id=rel.family_id,
        actor=actor,
        request=request,
    )
