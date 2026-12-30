import uuid
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.services import log_audit_event

from .models import ConsentRecord, User, UserSession


def issue_session_tokens(user: User, device_label: str = "Web Browser", family_id=None):
    refresh = RefreshToken.for_user(user)
    raw_refresh = str(refresh)
    raw_access = str(refresh.access_token)
    expires_at = timezone.now() + settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]
    session = UserSession.objects.create(
        user=user,
        family_id=family_id or uuid.uuid4(),
        refresh_token_hash=UserSession.hash_token(raw_refresh),
        device_label=device_label[:120],
        expires_at=expires_at,
    )
    return raw_access, raw_refresh, session


def rotate_refresh_token(raw_refresh: str, request=None):
    token_hash = UserSession.hash_token(raw_refresh)
    revoked_reuse = False
    error_message = None

    with transaction.atomic():
        session = (
            UserSession.objects.select_for_update(of=("self",))
            .select_related("user")
            .filter(refresh_token_hash=token_hash)
            .first()
        )
        if session is None:
            raise ValueError("Invalid refresh token.")

        if session.revoked_at is not None:
            # Reuse detected: revoke entire session family and commit!
            UserSession.objects.filter(family_id=session.family_id, revoked_at__isnull=True).update(
                revoked_at=timezone.now()
            )
            log_audit_event(
                action="auth.refresh_reuse_detected",
                target_type="UserSession",
                target_id=session.id,
                actor=session.user,
                request=request,
            )
            revoked_reuse = True
            error_message = "Refresh token reuse detected; session family revoked."
        elif session.expires_at <= timezone.now():
            error_message = "Refresh token expired."
        elif not session.user.is_active:
            error_message = "Account is inactive."
        else:
            try:
                RefreshToken(raw_refresh)
            except TokenError as exc:
                raise ValueError("Invalid refresh token.") from exc

            session.revoked_at = timezone.now()
            session.save(update_fields=["revoked_at", "updated_at"])
            new_tokens = issue_session_tokens(
                session.user,
                device_label=session.device_label,
                family_id=session.family_id,
            )
            return new_tokens + (session.user,)

    if revoked_reuse or error_message:
        raise ValueError(error_message)


@transaction.atomic
def anonymize_and_delete_user(user: User, request=None) -> None:
    """DPDP-aligned erasure: remove PII while preserving structural tree placeholders."""
    from apps.members.models import Member, MemberName

    log_audit_event(
        action="account.erasure_requested",
        target_type="User",
        target_id=user.id,
        actor=user,
        request=request,
    )

    UserSession.objects.filter(user=user, revoked_at__isnull=True).update(revoked_at=timezone.now())

    # Anonymize linked canonical Member profiles instead of destroying family links
    linked_members = Member.all_objects.filter(claimed_by_user=user)
    for member in linked_members:
        member.display_name = "Private Relative"
        member.given_name = "Private"
        member.family_name = ""
        member.initials = ""
        member.biography = ""
        member.occupation = ""
        member.cultural_metadata = {}
        member.birth_month = None
        member.birth_day = None
        member.default_visibility = Member.Visibility.PRIVATE
        member.claimed_by_user = None
        member.is_anonymized = True
        member.save()
        MemberName.objects.filter(member=member).delete()

    anon_token = uuid.uuid4().hex[:12]
    user.email = f"deleted_{anon_token}@anonymized.invalid"
    user.phone = None
    user.full_name = "Deleted User"
    user.set_unusable_password()
    user.is_active = False
    user.is_anonymized = True
    user.save()

    ConsentRecord.objects.create(
        user=user,
        purpose_code="account_erasure",
        granted=True,
        policy_version="1.0",
    )


def build_user_export(user: User) -> dict:
    from apps.families.models import FamilyMembership
    from apps.members.models import Member

    memberships = list(
        FamilyMembership.objects.filter(user=user).select_related("family", "role", "branch")
    )
    members = list(Member.objects.filter(claimed_by_user=user))
    consents = list(ConsentRecord.objects.filter(user=user))
    return {
        "exported_at": timezone.now().isoformat(),
        "account": {
            "id": str(user.id),
            "email": user.email,
            "phone": user.phone,
            "full_name": user.full_name,
            "preferred_locale": user.preferred_locale,
            "created_at": user.created_at.isoformat(),
        },
        "memberships": [
            {
                "family_id": str(m.family_id),
                "family_name": m.family.name,
                "role": m.role.code if m.role else None,
                "status": m.status,
            }
            for m in memberships
        ],
        "claimed_profiles": [
            {
                "id": str(mem.id),
                "display_name": mem.display_name,
                "is_living": mem.is_living,
                "birth_year": mem.birth_year,
                "default_visibility": mem.default_visibility,
            }
            for mem in members
        ],
        "consents": [
            {
                "purpose_code": c.purpose_code,
                "granted": c.granted,
                "policy_version": c.policy_version,
                "recorded_at": c.recorded_at.isoformat(),
            }
            for c in consents
        ],
        "retention_notice": f"Generated on {timezone.now().date() + timedelta(days=0)}",
    }
