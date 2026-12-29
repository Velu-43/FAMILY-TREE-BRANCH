from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import log_audit_event
from apps.members.models import Member
from apps.roles.models import Role
from apps.roles.policies import get_active_membership, has_family_permission
from apps.roles.seed import ensure_default_roles

from .models import Family, FamilyBranch, FamilyConnection, FamilyMembership
from .serializers import (
    FamilyBranchSerializer,
    FamilyConnectionSerializer,
    FamilyMembershipSerializer,
    FamilySerializer,
)


class FamilyListCreateView(generics.ListCreateAPIView):
    serializer_class = FamilySerializer

    def get_queryset(self):
        user = self.request.user
        return (
            Family.objects.filter(
                memberships__user=user,
                memberships__status=FamilyMembership.Status.ACTIVE,
                memberships__is_deleted=False,
            )
            .annotate(
                member_count=Count(
                    "memberships",
                    filter=Q(
                        memberships__member__isnull=False,
                        memberships__is_deleted=False,
                    ),
                    distinct=True,
                )
            )
            .distinct()
        )

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        items = page if page is not None else queryset
        family_ids = [fam.id for fam in items]
        role_map = dict(
            FamilyMembership.objects.filter(
                user=request.user,
                family_id__in=family_ids,
                status=FamilyMembership.Status.ACTIVE,
            ).values_list("family_id", "role__code")
        )
        # Separate grouped count avoids the memberships__user JOIN trap!
        count_map = dict(
            FamilyMembership.objects.filter(
                family_id__in=family_ids,
                member__isnull=False,
                is_deleted=False,
            )
            .values("family_id")
            .annotate(total=Count("member_id", distinct=True))
            .values_list("family_id", "total")
        )
        data = []
        for fam in items:
            fam.my_role = role_map.get(fam.id)
            fam.member_count = count_map.get(fam.id, 0)
            data.append(self.get_serializer(fam).data)
        if page is not None:
            return self.get_paginated_response(data)
        return Response(data)

    @transaction.atomic
    def perform_create(self, serializer):
        ensure_default_roles()
        user = self.request.user
        family = serializer.save(owner_user=user)
        owner_role = Role.objects.get(code="FAMILY_OWNER")

        # Auto-create a root branch and owner's own Member profile (living, FAMILY_ONLY by default)
        main_branch = FamilyBranch.objects.create(
            family=family, name="Main Branch", color_token="emerald"
        )
        owner_member = Member.objects.create(
            claimed_by_user=user,
            display_name=user.full_name,
            given_name=user.full_name.split(" ")[0] if user.full_name else "Member",
            family_name=" ".join(user.full_name.split(" ")[1:]) if user.full_name else "",
            is_living=True,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        FamilyMembership.objects.create(
            family=family,
            branch=main_branch,
            member=owner_member,
            user=user,
            role=owner_role,
            status=FamilyMembership.Status.ACTIVE,
        )
        log_audit_event(
            action="family.created",
            target_type="Family",
            target_id=family.id,
            family_id=family.id,
            actor=user,
            metadata={"name": family.name},
            request=self.request,
        )


class FamilyDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FamilySerializer
    lookup_url_kwarg = "family_id"

    def get_queryset(self):
        return Family.objects.annotate(
            member_count=Count(
                "memberships",
                filter=Q(memberships__member__isnull=False, memberships__is_deleted=False),
                distinct=True,
            )
        )

    def get_object(self):
        family = super().get_object()
        membership = get_active_membership(self.request.user, family.id)
        if not membership:
            raise PermissionDenied("You are not a member of this family.")
        family.my_role = membership.role.code if membership.role else None
        if self.request.method in ("PUT", "PATCH") and not has_family_permission(
            self.request.user, family.id, "family.manage"
        ):
            raise PermissionDenied("Only owners or admins can update family settings.")
        if self.request.method == "DELETE" and not has_family_permission(
            self.request.user, family.id, "family.delete"
        ):
            raise PermissionDenied("Only the family owner can delete this family.")
        return family

    def perform_destroy(self, instance):
        instance.soft_delete(actor=self.request.user)
        log_audit_event(
            action="family.soft_deleted",
            target_type="Family",
            target_id=instance.id,
            family_id=instance.id,
            actor=self.request.user,
            request=self.request,
        )


class FamilyDashboardStatsView(APIView):
    def get(self, request, family_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")

        from apps.ai_assist.models import AISuggestion
        from apps.content.models import FamilyEvent, FamilyStory
        from apps.governance.models import Report, VerificationRequest
        from apps.invitations.models import Invitation
        from apps.relationships.models import Relationship

        member_ids = FamilyMembership.objects.filter(
            family_id=family_id, member__isnull=False
        ).values_list("member_id", flat=True)
        members_qs = Member.objects.filter(id__in=member_ids)

        return Response(
            {
                "family_id": str(family_id),
                "total_members": members_qs.count(),
                "living_members": members_qs.filter(is_living=True).count(),
                "deceased_members": members_qs.filter(is_living=False).count(),
                "branches": FamilyBranch.objects.filter(family_id=family_id).count(),
                "relationships": Relationship.objects.filter(family_id=family_id).count(),
                "stories": FamilyStory.objects.filter(family_id=family_id).count(),
                "upcoming_events": FamilyEvent.objects.filter(family_id=family_id).count(),
                "pending_invitations": Invitation.objects.filter(
                    family_id=family_id, status=Invitation.Status.PENDING
                ).count(),
                "pending_join_requests": FamilyMembership.objects.filter(
                    family_id=family_id, status=FamilyMembership.Status.PENDING
                ).count(),
                "pending_verifications": VerificationRequest.objects.filter(
                    family_id=family_id, status="PENDING"
                ).count(),
                "open_reports": Report.objects.filter(family_id=family_id, status="OPEN").count(),
                "pending_ai_suggestions": AISuggestion.objects.filter(
                    family_id=family_id, status="PENDING"
                ).count(),
            }
        )


class FamilyBranchListCreateView(generics.ListCreateAPIView):
    serializer_class = FamilyBranchSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyBranch.objects.filter(family_id=family_id)

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "family.manage"):
            raise PermissionDenied("You cannot manage branches in this family.")
        serializer.save(family_id=family_id)


class FamilyMembershipListView(generics.ListAPIView):
    serializer_class = FamilyMembershipSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyMembership.objects.filter(family_id=family_id).select_related(
            "user", "member", "role", "branch"
        )


class FamilyMembershipUpdateView(generics.UpdateAPIView):
    serializer_class = FamilyMembershipSerializer
    lookup_url_kwarg = "membership_id"

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "invite.manage"):
            raise PermissionDenied("You cannot manage memberships in this family.")
        return FamilyMembership.objects.filter(family_id=family_id)

    def perform_update(self, serializer):
        obj = serializer.save()
        log_audit_event(
            action="membership.updated",
            target_type="FamilyMembership",
            target_id=obj.id,
            family_id=obj.family_id,
            actor=self.request.user,
            metadata={"status": obj.status, "role": obj.role.code if obj.role else None},
            request=self.request,
        )


class FamilyConnectionListCreateView(generics.ListCreateAPIView):
    serializer_class = FamilyConnectionSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyConnection.objects.filter(
            Q(source_family_id=family_id) | Q(target_family_id=family_id)
        ).select_related("source_family", "target_family", "bridge_member")

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "connection.manage"):
            raise PermissionDenied("Only admins can propose connected family links.")
        conn = serializer.save(
            source_family_id=family_id,
            requested_by_user=self.request.user,
            status=FamilyConnection.Status.PENDING,
        )
        log_audit_event(
            action="family.connection_requested",
            target_type="FamilyConnection",
            target_id=conn.id,
            family_id=family_id,
            actor=self.request.user,
            metadata={"target_family_id": str(conn.target_family_id)},
            request=self.request,
        )


class FamilyConnectionDecisionView(APIView):
    @extend_schema(
        operation_id="families_connections_decision",
        request=OpenApiTypes.NONE,
        responses={200: FamilyConnectionSerializer},
        tags=["Families"],
    )
    def post(self, request, family_id, connection_id, decision):
        conn = get_object_or_404(FamilyConnection, id=connection_id, target_family_id=family_id)
        if not has_family_permission(request.user, family_id, "connection.manage"):
            raise PermissionDenied("Only target family admins can approve or reject connections.")
        if decision == "approve":
            conn.status = FamilyConnection.Status.APPROVED
        elif decision == "reject":
            conn.status = FamilyConnection.Status.REJECTED
        else:
            return Response(status=status.HTTP_400_BAD_REQUEST)
        conn.approved_by_user = request.user
        conn.save(update_fields=["status", "approved_by_user", "updated_at"])
        log_audit_event(
            action=f"family.connection_{decision}d",
            target_type="FamilyConnection",
            target_id=conn.id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        return Response(FamilyConnectionSerializer(conn).data)
