from decimal import Decimal
from difflib import SequenceMatcher

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import log_audit_event
from apps.families.models import FamilyMembership
from apps.members.models import Member
from apps.members.services import merge_members
from apps.roles.policies import has_family_permission

from .models import AISuggestion


class AISuggestionSerializer(serializers.ModelSerializer):
    source_name = serializers.CharField(source="source_member.display_name", read_only=True)
    candidate_name = serializers.CharField(source="candidate_member.display_name", read_only=True)

    class Meta:
        model = AISuggestion
        fields = [
            "id",
            "family",
            "suggestion_type",
            "source_member",
            "source_name",
            "candidate_member",
            "candidate_name",
            "confidence_score",
            "explanation",
            "status",
            "created_at",
        ]
        read_only_fields = fields


def scan_family_duplicates(family_id) -> list[AISuggestion]:
    """Generate PENDING duplicate suggestions inside one authorized family scope only."""
    member_ids = FamilyMembership.objects.filter(
        family_id=family_id, member__isnull=False
    ).values_list("member_id", flat=True)
    members = list(Member.objects.filter(id__in=member_ids, is_anonymized=False))
    created = []
    for i in range(len(members)):
        for j in range(i + 1, len(members)):
            a, b = members[i], members[j]
            ratio = SequenceMatcher(None, a.search_normalized, b.search_normalized).ratio()
            reasons = []
            score = ratio * 0.7
            if ratio >= 0.75:
                reasons.append(f"Name similarity {int(ratio * 100)}%")
            if a.birth_year and b.birth_year and abs(a.birth_year - b.birth_year) <= 1:
                score += 0.2
                reasons.append("Matching birth year")
            if a.native_place_id and a.native_place_id == b.native_place_id:
                score += 0.1
                reasons.append("Same ancestral place")
            if score >= 0.72 and reasons:
                exists = AISuggestion.objects.filter(
                    family_id=family_id,
                    source_member__in=[a, b],
                    candidate_member__in=[a, b],
                    status="PENDING",
                ).exists()
                if not exists:
                    created.append(
                        AISuggestion.objects.create(
                            family_id=family_id,
                            suggestion_type="DUPLICATE_MEMBER",
                            source_member=a,
                            candidate_member=b,
                            confidence_score=Decimal(str(round(min(score, 0.999), 3))),
                            explanation={"reasons": reasons},
                            status="PENDING",
                        )
                    )
    return created


class AISuggestionListView(APIView):
    @extend_schema(responses={200: AISuggestionSerializer(many=True)}, tags=["AI Suggestions"])
    def get(self, request, family_id):
        if not has_family_permission(request.user, family_id, "ai.review"):
            raise PermissionDenied("Only admins can review AI suggestions.")
        qs = AISuggestion.objects.filter(family_id=family_id).select_related(
            "source_member", "candidate_member"
        )
        return Response(AISuggestionSerializer(qs, many=True).data)

    @extend_schema(
        operation_id="families_ai_suggestions_scan",
        request=OpenApiTypes.NONE,
        responses={200: OpenApiTypes.OBJECT},
        tags=["AI Suggestions"],
    )
    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "ai.review"):
            raise PermissionDenied("Only admins can run duplicate scans.")
        created = scan_family_duplicates(family_id)
        return Response({"created_count": len(created), "results": AISuggestionSerializer(created, many=True).data})


class AISuggestionDecisionView(APIView):
    @extend_schema(
        operation_id="families_ai_suggestions_decision",
        request=OpenApiTypes.NONE,
        responses={200: AISuggestionSerializer},
        tags=["AI Suggestions"],
    )
    def post(self, request, family_id, suggestion_id, decision):
        if not has_family_permission(request.user, family_id, "ai.review"):
            raise PermissionDenied("Only admins can approve or dismiss AI suggestions.")
        s = get_object_or_404(AISuggestion, id=suggestion_id, family_id=family_id)
        if s.status != "PENDING":
            return Response({"error": {"code": "ALREADY_REVIEWED", "message": "Suggestion already reviewed."}}, status=400)

        if decision == "dismiss":
            s.status = "DISMISSED"
            s.reviewed_by_user = request.user
            s.save(update_fields=["status", "reviewed_by_user", "updated_at"])
        elif decision == "approve":
            if s.suggestion_type == "DUPLICATE_MEMBER":
                merge_members(
                    family_id=family_id,
                    keep_member=s.source_member,
                    duplicate_member=s.candidate_member,
                    actor=request.user,
                    request=request,
                )
            s.status = "APPROVED"
            s.reviewed_by_user = request.user
            s.save(update_fields=["status", "reviewed_by_user", "updated_at"])
        else:
            return Response(status=400)

        log_audit_event(
            action=f"ai_suggestion.{decision}d",
            target_type="AISuggestion",
            target_id=s.id,
            family_id=family_id,
            actor=request.user,
            request=request,
        )
        return Response(AISuggestionSerializer(s).data)
