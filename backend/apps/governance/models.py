from django.conf import settings
from django.db import models

from apps.core.models import BaseUUIDModel


class VerificationRequest(BaseUUIDModel):
    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="verifications")
    target_member = models.ForeignKey("members.Member", null=True, blank=True, on_delete=models.CASCADE)
    relationship = models.ForeignKey(
        "relationships.Relationship", null=True, blank=True, on_delete=models.CASCADE
    )
    requester_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    request_type = models.CharField(max_length=40, default="RELATIONSHIP_VERIFY")
    reason = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=[("PENDING", "Pending"), ("APPROVED", "Approved"), ("REJECTED", "Rejected")],
        default="PENDING",
    )
    reviewed_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )


class Report(BaseUUIDModel):
    family = models.ForeignKey("families.Family", null=True, blank=True, on_delete=models.CASCADE)
    reporter_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    target_type = models.CharField(max_length=40)
    target_id = models.UUIDField()
    reason_code = models.CharField(max_length=40)
    details = models.TextField(blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=[("OPEN", "Open"), ("REVIEWED", "Reviewed"), ("RESOLVED", "Resolved")],
        default="OPEN",
    )


class DataJob(BaseUUIDModel):
    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="data_jobs")
    requested_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    job_type = models.CharField(max_length=20, choices=[("EXPORT", "Export"), ("IMPORT", "Import")])
    format = models.CharField(max_length=16, choices=[("JSON", "JSON"), ("GEDCOM", "GEDCOM"), ("CSV", "CSV")])
    status = models.CharField(max_length=20, default="COMPLETED")
    output_summary = models.JSONField(default=dict, blank=True)
