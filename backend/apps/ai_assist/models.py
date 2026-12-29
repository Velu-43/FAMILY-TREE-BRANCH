from django.conf import settings
from django.db import models

from apps.core.models import BaseUUIDModel


class AISuggestion(BaseUUIDModel):
    """Staging table for AI-assisted duplicate/link suggestions.

    HARD RULE: AI never auto-approves or mutates genealogy data. Human approval is mandatory.
    """

    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="ai_suggestions")
    suggestion_type = models.CharField(
        max_length=32,
        choices=[("DUPLICATE_MEMBER", "Possible Duplicate Member"), ("POSSIBLE_LINK", "Possible Family Link")],
        default="DUPLICATE_MEMBER",
    )
    source_member = models.ForeignKey(
        "members.Member", on_delete=models.CASCADE, related_name="ai_source_suggestions"
    )
    candidate_member = models.ForeignKey(
        "members.Member", on_delete=models.CASCADE, related_name="ai_candidate_suggestions"
    )
    confidence_score = models.DecimalField(max_digits=4, decimal_places=3)
    explanation = models.JSONField(default=dict)
    status = models.CharField(
        max_length=20,
        choices=[("PENDING", "Pending Human Review"), ("APPROVED", "Approved"), ("DISMISSED", "Dismissed")],
        default="PENDING",
    )
    reviewed_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )

    class Meta:
        ordering = ["-confidence_score", "-created_at"]
