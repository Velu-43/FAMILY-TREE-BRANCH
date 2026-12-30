from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import log_audit_event
from apps.families.models import FamilyMembership
from apps.roles.models import Role
from apps.roles.policies import has_family_permission

from .models import Invitation


class InvitationSerializer(serializers.ModelSerializer):
    role_code = serializers.CharField(source="role.code", read_only=True, default=None)
    role_input = serializers.SlugRelatedField(
        slug_field="code",
        queryset=Role.objects.all(),
        source="role",
        write_only=True,
        required=False,
    )

    class Meta:
        model = Invitation
        fields = [
            "id",
            "family",
            "branch",
            "target_member",
            "role_code",
            "role_input",
            "invitee_email",
            "status",
            "expires_at",
            "created_at",
        ]
        read_only_fields = ["id", "family", "status", "expires_at", "created_at"]


class FamilyInvitationListCreateView(APIView):
    def get(self, request, family_id):
        if not has_family_permission(request.user, family_id, "invite.manage"):
            raise PermissionDenied("Not authorized to view invitations.")
        qs = Invitation.objects.filter(family_id=family_id).select_related("role")
        return Response(InvitationSerializer(qs, many=True).data)

    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "invite.manage"):
            raise PermissionDenied("Not authorized to create invitations.")
        serializer = InvitationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        raw_token, token_hash = Invitation.generate_token_and_hash()
        role = serializer.validated_data.get("role") or Role.objects.filter(code="VIEWER").first()
        inv = serializer.save(
            family_id=family_id,
            role=role,
            token_hash=token_hash,
            expires_at=Invitation.default_expiry(),
            created_by_user=request.user,
        )
        log_audit_event(
            action="invitation.created",
            target_type="Invitation",
            target_id=inv.id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        data = InvitationSerializer(inv).data
        # Raw token is returned ONCE at creation time only; never stored in plaintext!
        data["invite_token"] = raw_token
        return Response(data, status=status.HTTP_201_CREATED)


class InvitationRevokeView(APIView):
    def delete(self, request, family_id, invitation_id):
        if not has_family_permission(request.user, family_id, "invite.manage"):
            raise PermissionDenied("Not authorized to revoke invitations.")
        inv = get_object_or_404(Invitation, id=invitation_id, family_id=family_id)
        inv.status = Invitation.Status.REVOKED
        inv.save(update_fields=["status", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class InvitationAcceptView(APIView):
    @transaction.atomic
    def post(self, request):
        raw_token = request.data.get("token", "").strip()
        if not raw_token:
            return Response(
                {"error": {"code": "MISSING_TOKEN", "message": "Invitation token is required."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        inv = (
            Invitation.objects.select_for_update(of=("self",))
            .select_related("family", "role", "target_member")
            .filter(token_hash=Invitation.hash_token(raw_token))
            .first()
        )
        if not inv or inv.status != Invitation.Status.PENDING or inv.expires_at <= timezone.now():
            return Response(
                {"error": {"code": "INVALID_INVITE", "message": "Invitation is invalid or expired."}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        membership, _ = FamilyMembership.objects.get_or_create(
            family=inv.family,
            user=request.user,
            defaults={
                "branch": inv.branch,
                "member": inv.target_member,
                "role": inv.role,
                "status": FamilyMembership.Status.ACTIVE,
            },
        )
        if inv.target_member and inv.target_member.claimed_by_user_id is None:
            inv.target_member.claimed_by_user = request.user
            inv.target_member.save(update_fields=["claimed_by_user", "updated_at"])

        inv.status = Invitation.Status.ACCEPTED
        inv.save(update_fields=["status", "updated_at"])
        log_audit_event(
            action="invitation.accepted",
            target_type="Invitation",
            target_id=inv.id,
            family_id=inv.family_id,
            actor=request.user,
            request=request,
        )
        return Response(
            {
                "status": "joined",
                "family_id": str(inv.family_id),
                "family_name": inv.family.name,
                "membership_id": str(membership.id),
            }
        )
