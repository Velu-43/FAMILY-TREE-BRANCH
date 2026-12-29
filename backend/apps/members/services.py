from django.db import transaction

from apps.audit.services import log_audit_event
from apps.families.models import Family, FamilyMembership
from apps.relationships.models import Relationship

from .models import Member, MemberName


@transaction.atomic
def merge_members(*, family_id, keep_member: Member, duplicate_member: Member, actor, request=None):
    """Human-approved reversible-audited merge of duplicate Member profiles."""
    if keep_member.id == duplicate_member.id:
        raise ValueError("Cannot merge a member into itself.")

    # Transfer alternate names
    for name in MemberName.objects.filter(member=duplicate_member):
        name.member = keep_member
        name.is_primary = False
        name.save(update_fields=["member", "is_primary", "updated_at"])

    # Transfer relationships without creating duplicates or self-loops
    for rel in Relationship.objects.filter(family_id=family_id, from_member=duplicate_member):
        if rel.to_member_id == keep_member.id:
            rel.soft_delete(actor=actor)
            continue
        rel.from_member = keep_member
        if rel.relation_type == Relationship.RelationType.PARTNER_OF and str(rel.from_member_id) > str(
            rel.to_member_id
        ):
            rel.from_member_id, rel.to_member_id = rel.to_member_id, rel.from_member_id
        exists = Relationship.objects.filter(
            family_id=family_id,
            from_member_id=rel.from_member_id,
            to_member_id=rel.to_member_id,
            relation_type=rel.relation_type,
        ).exclude(id=rel.id).exists()
        if exists:
            rel.soft_delete(actor=actor)
        else:
            rel.save()

    for rel in Relationship.objects.filter(family_id=family_id, to_member=duplicate_member):
        if rel.from_member_id == keep_member.id:
            rel.soft_delete(actor=actor)
            continue
        rel.to_member = keep_member
        if rel.relation_type == Relationship.RelationType.PARTNER_OF and str(rel.from_member_id) > str(
            rel.to_member_id
        ):
            rel.from_member_id, rel.to_member_id = rel.to_member_id, rel.from_member_id
        exists = Relationship.objects.filter(
            family_id=family_id,
            from_member_id=rel.from_member_id,
            to_member_id=rel.to_member_id,
            relation_type=rel.relation_type,
        ).exclude(id=rel.id).exists()
        if exists:
            rel.soft_delete(actor=actor)
        else:
            rel.save()

    # Record redirect pointer and soft-delete duplicate
    FamilyMembership.objects.filter(family_id=family_id, member=duplicate_member).delete()
    duplicate_member.merged_into_member = keep_member
    duplicate_member.save(update_fields=["merged_into_member", "updated_at"])
    duplicate_member.soft_delete(actor=actor)

    Family.objects.filter(id=family_id).first().bump_tree_version()
    log_audit_event(
        action="member.merged",
        target_type="Member",
        target_id=keep_member.id,
        family_id=family_id,
        actor=actor,
        metadata={
            "kept_member_id": str(keep_member.id),
            "merged_member_id": str(duplicate_member.id),
            "merged_name": duplicate_member.display_name,
        },
        request=request,
    )
    return keep_member
