"""Centralized RBAC + Object-Level Privacy Policy Service.

All reads of Members, Relationships, Stories, and Media MUST pass through this module.
"""

from apps.families.models import FamilyConnection, FamilyMembership
from apps.members.models import Guardianship, Member


def get_active_membership(user, family_id):
    if not user or not getattr(user, "is_authenticated", False):
        return None
    return (
        FamilyMembership.objects.filter(
            user=user,
            family_id=family_id,
            status=FamilyMembership.Status.ACTIVE,
        )
        .select_related("role")
        .first()
    )


def has_family_permission(user, family_id, permission_code: str) -> bool:
    membership = get_active_membership(user, family_id)
    if not membership or not membership.role:
        return False
    return membership.role.permissions.filter(code=permission_code).exists()


def is_connected_family_member(user, family_id) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    user_family_ids = set(
        FamilyMembership.objects.filter(
            user=user, status=FamilyMembership.Status.ACTIVE
        ).values_list("family_id", flat=True)
    )
    if not user_family_ids:
        return False
    return FamilyConnection.objects.filter(
        status=FamilyConnection.Status.APPROVED
    ).filter(
        source_family_id=family_id, target_family_id__in=user_family_ids
    ).exists() or FamilyConnection.objects.filter(
        status=FamilyConnection.Status.APPROVED,
        target_family_id=family_id,
        source_family_id__in=user_family_ids,
    ).exists()


def is_guardian_of(user, member: Member) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    return Guardianship.objects.filter(ward_member=member, guardian_user=user).exists()


class VisibilityPolicyService:
    """Strict allowlist privacy evaluator for Member profiles."""

    @staticmethod
    def can_view_member(user, member: Member, family_id) -> bool:
        if member.is_anonymized:
            return get_active_membership(user, family_id) is not None

        membership = get_active_membership(user, family_id)
        if membership:
            # Self or verified guardian can always view
            if member.claimed_by_user_id == getattr(user, "id", None):
                return True
            if is_guardian_of(user, member):
                return True
            if member.default_visibility == Member.Visibility.PRIVATE:
                return membership.role.code in ("FAMILY_OWNER", "FAMILY_ADMIN")
            if member.default_visibility == Member.Visibility.BRANCH_ONLY:
                if membership.role.code in ("FAMILY_OWNER", "FAMILY_ADMIN"):
                    return True
                return FamilyMembership.objects.filter(
                    family_id=family_id,
                    member=member,
                    branch_id=membership.branch_id,
                ).exists()
            return True

        # Cross-family connected viewer (never sees minors or PRIVATE members)
        if is_connected_family_member(user, family_id):
            if member.is_minor:
                return False
            return member.default_visibility in (
                Member.Visibility.PUBLIC,
                Member.Visibility.CONNECTED_FAMILIES,
            )

        # Unauthenticated / Guest public allowlist: ONLY explicitly PUBLIC, non-minor, DECEASED!
        return (
            not member.is_living
            and not member.is_minor
            and member.default_visibility == Member.Visibility.PUBLIC
        )

    @staticmethod
    def serialize_member_safe(member: Member, viewer, family_id, full_dict: dict) -> dict:
        """Redact sensitive fields based on viewer privilege (allowlist mindset)."""
        membership = get_active_membership(viewer, family_id)
        is_self = getattr(viewer, "id", None) and member.claimed_by_user_id == viewer.id
        is_admin = bool(
            membership and membership.role and membership.role.code in ("FAMILY_OWNER", "FAMILY_ADMIN")
        )
        guardian = is_guardian_of(viewer, member)

        # Public or connected-family viewer gets minimal safe projection only
        if not membership or (member.is_minor and not (is_self or guardian or is_admin)):
            return {
                "id": str(member.id),
                "display_name": "Minor Member (Protected)" if member.is_minor else member.display_name,
                "given_name": "" if member.is_minor else member.given_name,
                "family_name": "" if member.is_minor else member.family_name,
                "gender": member.gender,
                "is_living": member.is_living,
                "is_minor": member.is_minor,
                "birth_year": None if (member.is_living or member.is_minor) else member.birth_year,
                "death_year": member.death_year,
                "default_visibility": member.default_visibility,
                "is_redacted": True,
            }

        # Hide private cultural metadata & exact birth month/day unless self/admin/guardian
        result = dict(full_dict)
        if member.is_minor and not (guardian or is_admin):
            result["birth_month"] = None
            result["birth_day"] = None
            result["biography"] = ""
        if not (is_self or is_admin or guardian):
            result.pop("cultural_metadata", None)
        result["is_redacted"] = False
        return result
