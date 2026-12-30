import csv
import io

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.families.models import Family, FamilyMembership
from apps.members.models import Member
from apps.relationships.models import Relationship
from apps.roles.policies import get_active_membership, has_family_permission

from .gedcom_import import commit_gedcom_import, parse_gedcom_preview
from .models import DataJob, Report, VerificationRequest


class VerificationRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = VerificationRequest
        fields = [
            "id",
            "family",
            "target_member",
            "relationship",
            "request_type",
            "reason",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "family", "status", "created_at"]


class ReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = ["id", "family", "target_type", "target_id", "reason_code", "details", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]


class VerificationListCreateView(generics.ListCreateAPIView):
    serializer_class = VerificationRequestSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return VerificationRequest.objects.filter(family_id=family_id)

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        serializer.save(family_id=family_id, requester_user=self.request.user)


class VerificationReviewView(APIView):
    def post(self, request, family_id, request_id):
        if not has_family_permission(request.user, family_id, "relationship.approve"):
            raise PermissionDenied("Only admins can review verification requests.")
        vr = get_object_or_404(VerificationRequest, id=request_id, family_id=family_id)
        decision = request.data.get("decision", "").upper()
        if decision not in ("APPROVED", "REJECTED"):
            return Response({"error": {"code": "INVALID_DECISION", "message": "Use APPROVED or REJECTED."}}, status=400)
        vr.status = decision
        vr.reviewed_by_user = request.user
        vr.save(update_fields=["status", "reviewed_by_user", "updated_at"])
        if decision == "APPROVED" and vr.relationship:
            vr.relationship.verification_status = "VERIFIED"
            vr.relationship.save(update_fields=["verification_status", "updated_at"])
        return Response(VerificationRequestSerializer(vr).data)


class ReportCreateView(generics.CreateAPIView):
    serializer_class = ReportSerializer

    def perform_create(self, serializer):
        serializer.save(reporter_user=self.request.user)


class FamilyReportListView(generics.ListAPIView):
    serializer_class = ReportSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "content.moderate"):
            raise PermissionDenied("Only admins can review reports.")
        return Report.objects.filter(family_id=family_id)


def _export_gedcom(family: Family, members: list[Member], rels: list[Relationship]) -> str:
    """Minimal valid GEDCOM 5.5.1 export."""
    lines = [
        "0 HEAD",
        "1 SOUR FAMILY_TREE_BRANCH",
        "2 VERS 0.2.0",
        "1 GEDC",
        "2 VERS 5.5.1",
        "2 FORM LINEAGE-LINKED",
        "1 CHAR UTF-8",
        f"1 NOTE Exported from {family.name} on {timezone.now().date().isoformat()}",
    ]
    id_map = {str(m.id): f"@I{idx + 1}@" for idx, m in enumerate(members)}
    for m in members:
        lines.append(f"0 {id_map[str(m.id)]} INDI")
        surname_part = f" /{m.family_name}/" if m.family_name else ""
        lines.append(f"1 NAME {m.given_name or m.display_name}{surname_part}")
        sex = "M" if m.gender == "MALE" else ("F" if m.gender == "FEMALE" else "U")
        lines.append(f"1 SEX {sex}")
        if m.birth_year:
            lines.append("1 BIRT")
            lines.append(f"2 DATE {m.birth_year}")
        if not m.is_living:
            lines.append("1 DEAT Y")
            if m.death_year:
                lines.append(f"2 DATE {m.death_year}")

    # Emit parent-child edges as family records for basic portability
    children_by_parent: dict[str, list[str]] = {}
    for r in rels:
        if r.relation_type == "PARENT_OF" and str(r.from_member_id) in id_map and str(r.to_member_id) in id_map:
            children_by_parent.setdefault(str(r.from_member_id), []).append(id_map[str(r.to_member_id)])

    for fidx, (pid, kids) in enumerate(children_by_parent.items(), start=1):
        lines.append(f"0 @F{fidx}@ FAM")
        lines.append(f"1 HUSB {id_map[pid]}")
        for kid in kids:
            lines.append(f"1 CHIL {kid}")
    lines.append("0 TRLR")
    return "\n".join(lines) + "\n"


def _csv_safe(value) -> str:
    """Prevent CSV formula injection in Excel/Sheets by prefixing risky leading chars."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def _export_csv(members: list[Member]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "id",
            "display_name",
            "given_name",
            "family_name",
            "initials",
            "gender",
            "is_living",
            "is_minor",
            "birth_year",
            "death_year",
            "birth_date_precision",
            "default_visibility",
            "occupation",
        ]
    )
    for m in members:
        writer.writerow(
            [
                _csv_safe(m.id),
                _csv_safe(m.display_name),
                _csv_safe(m.given_name),
                _csv_safe(m.family_name),
                _csv_safe(m.initials),
                _csv_safe(m.gender),
                m.is_living,
                m.is_minor,
                _csv_safe(m.birth_year),
                _csv_safe(m.death_year),
                _csv_safe(m.birth_date_precision),
                _csv_safe(m.default_visibility),
                _csv_safe(m.occupation),
            ]
        )
    return buf.getvalue()


class FamilyExportView(APIView):
    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "export.run"):
            raise PermissionDenied("Only admins or owners can export family data.")
        fmt = str(request.data.get("format", "JSON")).upper()
        if fmt not in ("JSON", "GEDCOM", "CSV"):
            return Response(
                {"error": {"code": "INVALID_FORMAT", "message": "Supported: JSON, GEDCOM, CSV."}},
                status=400,
            )

        family = get_object_or_404(Family, id=family_id)
        member_ids = FamilyMembership.objects.filter(
            family_id=family_id, member__isnull=False
        ).values_list("member_id", flat=True)
        members = list(Member.objects.filter(id__in=member_ids))
        rels = list(Relationship.objects.filter(family_id=family_id))

        DataJob.objects.create(
            family=family,
            requested_by_user=request.user,
            job_type="EXPORT",
            format=fmt,
            status="COMPLETED",
            output_summary={"members": len(members), "relationships": len(rels)},
        )

        if fmt == "GEDCOM":
            ged = _export_gedcom(family, members, rels)
            resp = HttpResponse(ged, content_type="text/plain; charset=utf-8")
            resp["Content-Disposition"] = f'attachment; filename="{family.slug}.ged"'
            return resp

        if fmt == "CSV":
            csv_data = _export_csv(members)
            resp = HttpResponse(csv_data, content_type="text/csv; charset=utf-8")
            resp["Content-Disposition"] = f'attachment; filename="{family.slug}-members.csv"'
            return resp

        return Response(
            {
                "exported_at": timezone.now().isoformat(),
                "family": {"id": str(family.id), "name": family.name, "slug": family.slug},
                "members": [
                    {
                        "id": str(m.id),
                        "display_name": m.display_name,
                        "given_name": m.given_name,
                        "family_name": m.family_name,
                        "initials": m.initials,
                        "gender": m.gender,
                        "is_living": m.is_living,
                        "birth_year": m.birth_year,
                        "death_year": m.death_year,
                    }
                    for m in members
                ],
                "relationships": [
                    {
                        "id": str(r.id),
                        "from_member_id": str(r.from_member_id),
                        "to_member_id": str(r.to_member_id),
                        "relation_type": r.relation_type,
                        "parent_kind": r.parent_kind,
                        "status": r.status,
                    }
                    for r in rels
                ],
            },
            status=status.HTTP_200_OK,
        )


class FamilyGedcomImportPreviewView(APIView):
    """Dry-run GEDCOM import preview: parses individuals, relationships & duplicate warnings."""

    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "member.create"):
            raise PermissionDenied("Not authorized to import into this family.")
        gedcom_text = str(request.data.get("gedcom_text", ""))
        if not gedcom_text.strip():
            return Response(
                {"error": {"code": "EMPTY_GEDCOM", "message": "Provide GEDCOM text content."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(gedcom_text) > 5 * 1024 * 1024:
            return Response(
                {"error": {"code": "FILE_TOO_LARGE", "message": "GEDCOM import limit is 5 MB per batch."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(parse_gedcom_preview(gedcom_text, family_id=family_id))


class FamilyGedcomImportCommitView(APIView):
    """Commits a previously previewed GEDCOM batch inside a safe DB transaction."""

    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "member.create"):
            raise PermissionDenied("Not authorized to import into this family.")
        gedcom_text = str(request.data.get("gedcom_text", ""))
        if not gedcom_text.strip():
            return Response(
                {"error": {"code": "EMPTY_GEDCOM", "message": "Provide GEDCOM text content."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        summary = commit_gedcom_import(
            family_id=family_id, text=gedcom_text, actor=request.user, request=request
        )
        family = get_object_or_404(Family, id=family_id)
        DataJob.objects.create(
            family=family,
            requested_by_user=request.user,
            job_type="IMPORT",
            format="GEDCOM",
            status="COMPLETED",
            output_summary=summary,
        )
        return Response(summary, status=status.HTTP_201_CREATED)
