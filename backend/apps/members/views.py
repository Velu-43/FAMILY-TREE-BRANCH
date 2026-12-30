from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.audit.services import log_audit_event
from apps.families.models import Family, FamilyMembership
from apps.roles.policies import (
    VisibilityPolicyService,
    get_active_membership,
    has_family_permission,
)

from .models import Guardianship, Member, MemberName, Place, normalize_search_text
from .serializers import (
    GuardianshipSerializer,
    MemberNameSerializer,
    MemberSerializer,
    PlaceSerializer,
    PublicDeceasedMemberSerializer,
)
from .services import merge_members


class PlaceListCreateView(generics.ListCreateAPIView):
    serializer_class = PlaceSerializer

    def get_queryset(self):
        q = normalize_search_text(self.request.query_params.get("q", ""))
        qs = Place.objects.all().order_by("name")
        if q:
            qs = qs.filter(search_normalized__icontains=q)
        return qs[:30]


class FamilyMemberListCreateView(APIView):
    @extend_schema(
        operation_id="families_members_list",
        responses={200: OpenApiTypes.OBJECT},
        tags=["Members"],
    )
    def get(self, request, family_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")

        member_ids = FamilyMembership.objects.filter(
            family_id=family_id, member__isnull=False
        ).values_list("member_id", flat=True)
        qs = Member.objects.filter(id__in=member_ids).select_related("native_place").prefetch_related("names")

        q = normalize_search_text(request.query_params.get("q", ""))
        if q:
            qs = qs.filter(
                Q(search_normalized__icontains=q) | Q(names__search_normalized__icontains=q)
            ).distinct()

        is_living = request.query_params.get("is_living")
        if is_living in ("true", "false"):
            qs = qs.filter(is_living=(is_living == "true"))

        branch_id = request.query_params.get("branch_id")
        if branch_id:
            branch_member_ids = FamilyMembership.objects.filter(
                family_id=family_id, branch_id=branch_id, member__isnull=False
            ).values_list("member_id", flat=True)
            qs = qs.filter(id__in=branch_member_ids)

        decade = request.query_params.get("birth_decade")
        if decade and decade.isdigit():
            y = int(decade)
            qs = qs.filter(birth_year__gte=y, birth_year__lte=y + 9)

        results = []
        for member in qs[:200]:
            if VisibilityPolicyService.can_view_member(request.user, member, family_id):
                full_data = MemberSerializer(member).data
                results.append(
                    VisibilityPolicyService.serialize_member_safe(member, request.user, family_id, full_data)
                )
        return Response({"count": len(results), "results": results})

    @extend_schema(request=MemberSerializer, responses={201: MemberSerializer}, tags=["Members"])
    @transaction.atomic
    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "member.create"):
            raise PermissionDenied("You do not have permission to add members to this family.")
        serializer = MemberSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        branch_id = serializer.validated_data.pop("branch_id", None)
        member = serializer.save()

        FamilyMembership.objects.create(
            family_id=family_id,
            branch_id=branch_id,
            member=member,
            status=FamilyMembership.Status.ACTIVE,
        )
        Family.objects.get(id=family_id).bump_tree_version()
        log_audit_event(
            action="member.created",
            target_type="Member",
            target_id=member.id,
            family_id=family_id,
            actor=request.user,
            metadata={"display_name": member.display_name},
            request=request,
        )
        return Response(MemberSerializer(member).data, status=status.HTTP_201_CREATED)


class FamilyMemberDetailView(APIView):
    def _get_member(self, family_id, member_id):
        membership = FamilyMembership.objects.filter(
            family_id=family_id, member_id=member_id
        ).first()
        if not membership:
            member = get_object_or_404(Member.all_objects, id=member_id)
            if member.merged_into_member_id:
                return member.merged_into_member
            raise PermissionDenied("Member does not belong to this family.")
        return get_object_or_404(
            Member.objects.select_related("native_place").prefetch_related("names"), id=member_id
        )

    @extend_schema(
        operation_id="families_members_retrieve",
        responses={200: MemberSerializer},
        tags=["Members"],
    )
    def get(self, request, family_id, member_id):
        member = self._get_member(family_id, member_id)
        if not VisibilityPolicyService.can_view_member(request.user, member, family_id):
            raise PermissionDenied("You do not have permission to view this member.")
        data = VisibilityPolicyService.serialize_member_safe(
            member, request.user, family_id, MemberSerializer(member).data
        )
        return Response(data)

    def patch(self, request, family_id, member_id):
        if not has_family_permission(request.user, family_id, "member.edit"):
            raise PermissionDenied("You do not have permission to edit members.")
        member = self._get_member(family_id, member_id)
        serializer = MemberSerializer(member, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.validated_data.pop("branch_id", None)
        member = serializer.save()
        Family.objects.get(id=family_id).bump_tree_version()
        log_audit_event(
            action="member.updated",
            target_type="Member",
            target_id=member.id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        return Response(MemberSerializer(member).data)

    def delete(self, request, family_id, member_id):
        if not has_family_permission(request.user, family_id, "member.delete"):
            raise PermissionDenied("You do not have permission to delete members.")
        member = self._get_member(family_id, member_id)
        member.soft_delete(actor=request.user)
        Family.objects.get(id=family_id).bump_tree_version()
        log_audit_event(
            action="member.soft_deleted",
            target_type="Member",
            target_id=member.id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class MemberNameListCreateView(generics.ListCreateAPIView):
    serializer_class = MemberNameSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        member_id = self.kwargs["member_id"]
        member = get_object_or_404(Member, id=member_id)
        if not VisibilityPolicyService.can_view_member(self.request.user, member, family_id):
            raise PermissionDenied("Not authorized to view this member's names.")
        return MemberName.objects.filter(member_id=member_id)

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "member.edit"):
            raise PermissionDenied("Not authorized to add alternate names.")
        serializer.save(member_id=self.kwargs["member_id"])


class FamilyMemberTrashListView(APIView):
    """Lists soft-deleted member profiles (30-day recoverable trash) for admins."""

    @extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["Members"])
    def get(self, request, family_id):
        if not has_family_permission(request.user, family_id, "member.delete"):
            raise PermissionDenied("Only admins can view deleted members.")
        member_ids = FamilyMembership.all_objects.filter(
            family_id=family_id, member__isnull=False
        ).values_list("member_id", flat=True)
        deleted = Member.all_objects.filter(id__in=member_ids, is_deleted=True).order_by("-deleted_at")
        return Response(
            {
                "count": deleted.count(),
                "results": [
                    {
                        "id": str(m.id),
                        "display_name": m.display_name,
                        "deleted_at": m.deleted_at.isoformat() if m.deleted_at else None,
                    }
                    for m in deleted
                ],
            }
        )


class FamilyMemberRestoreView(APIView):
    """Restores a soft-deleted member profile back into the family tree."""

    @extend_schema(request=OpenApiTypes.NONE, responses={200: MemberSerializer}, tags=["Members"])
    def post(self, request, family_id, member_id):
        if not has_family_permission(request.user, family_id, "member.delete"):
            raise PermissionDenied("Only admins can restore deleted members.")
        if not FamilyMembership.all_objects.filter(family_id=family_id, member_id=member_id).exists():
            raise PermissionDenied("Member does not belong to this family.")
        member = get_object_or_404(Member.all_objects, id=member_id, is_deleted=True)
        member.restore()
        Family.objects.get(id=family_id).bump_tree_version()
        log_audit_event(
            action="member.restored",
            target_type="Member",
            target_id=member.id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        return Response(MemberSerializer(member).data)


class FamilyMemberMergeView(APIView):
    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "member.merge"):
            raise PermissionDenied("Only admins or owners can approve member merges.")
        keep_id = request.data.get("keep_member_id")
        dup_id = request.data.get("duplicate_member_id")
        keep = get_object_or_404(Member, id=keep_id)
        dup = get_object_or_404(Member, id=dup_id)
        try:
            kept = merge_members(
                family_id=family_id,
                keep_member=keep,
                duplicate_member=dup,
                actor=request.user,
                request=request,
            )
        except ValueError as exc:
            return Response(
                {"error": {"code": "MERGE_INVALID", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(MemberSerializer(kept).data)


class MemberGuardianshipListCreateView(APIView):
    """Manage adult guardians for minor members (admins only for mutations)."""

    @extend_schema(responses={200: GuardianshipSerializer(many=True)}, tags=["Members"])
    def get(self, request, family_id, member_id):
        if not FamilyMembership.objects.filter(family_id=family_id, member_id=member_id).exists():
            raise PermissionDenied("Member does not belong to this family.")
        member = get_object_or_404(Member, id=member_id)
        if not VisibilityPolicyService.can_view_member(request.user, member, family_id):
            raise PermissionDenied("Not authorized to view this member.")
        qs = Guardianship.objects.filter(ward_member_id=member_id).select_related("guardian_user")
        return Response(GuardianshipSerializer(qs, many=True).data)

    @extend_schema(request=GuardianshipSerializer, responses={201: GuardianshipSerializer}, tags=["Members"])
    def post(self, request, family_id, member_id):
        from apps.accounts.models import User

        if not has_family_permission(request.user, family_id, "family.manage"):
            raise PermissionDenied("Only family owners or admins can assign guardians.")
        if not FamilyMembership.objects.filter(family_id=family_id, member_id=member_id).exists():
            raise PermissionDenied("Member does not belong to this family.")
        member = get_object_or_404(Member, id=member_id)
        if not member.is_minor:
            return Response(
                {"error": {"code": "NOT_A_MINOR", "message": "Guardianships apply only to minor members."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        email = str(request.data.get("guardian_email", "")).lower().strip()
        guardian_user = User.objects.filter(email=email, is_active=True).first()
        if not guardian_user:
            return Response(
                {"error": {"code": "GUARDIAN_NOT_FOUND", "message": "No active user found with that email."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not get_active_membership(guardian_user, family_id):
            return Response(
                {"error": {"code": "GUARDIAN_NOT_MEMBER", "message": "Guardian must be an active member of this family."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        relation_label = str(request.data.get("relation_label", "Parent / Legal Guardian"))[:60]
        g, _ = Guardianship.objects.update_or_create(
            ward_member=member,
            guardian_user=guardian_user,
            defaults={"relation_label": relation_label, "is_verified": True},
        )
        log_audit_event(
            action="member.guardian_assigned",
            target_type="Guardianship",
            target_id=g.id,
            family_id=family_id,
            actor=request.user,
            metadata={"ward_member_id": str(member.id), "guardian_email": guardian_user.email},
            request=request,
        )
        return Response(GuardianshipSerializer(g).data, status=status.HTTP_201_CREATED)


class MemberGuardianshipDeleteView(APIView):
    def delete(self, request, family_id, member_id, guardianship_id):
        if not has_family_permission(request.user, family_id, "family.manage"):
            raise PermissionDenied("Only family owners or admins can remove guardians.")
        g = get_object_or_404(Guardianship, id=guardianship_id, ward_member_id=member_id)
        g.delete()
        log_audit_event(
            action="member.guardian_removed",
            target_type="Guardianship",
            target_id=guardianship_id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class PublicDeceasedSearchView(APIView):
    """Strict allowlist public search: NEVER exposes living members or minors."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "public_search"

    @extend_schema(responses={200: PublicDeceasedMemberSerializer(many=True)}, tags=["Public Search"])
    def get(self, request):
        q = normalize_search_text(request.query_params.get("q", ""))
        if len(q) < 2:
            return Response({"count": 0, "results": []})

        qs = (
            Member.objects.filter(
                is_living=False,
                is_minor=False,
                is_anonymized=False,
                default_visibility=Member.Visibility.PUBLIC,
            )
            .filter(Q(search_normalized__icontains=q) | Q(names__search_normalized__icontains=q))
            .select_related("native_place")
            .distinct()[:25]
        )
        data = PublicDeceasedMemberSerializer(qs, many=True).data
        return Response({"count": len(data), "results": data})
