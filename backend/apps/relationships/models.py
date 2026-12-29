from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from apps.core.models import BaseUUIDModel, SoftDeleteModel


class Relationship(SoftDeleteModel):
    class RelationType(models.TextChoices):
        PARENT_OF = "PARENT_OF", "Parent of"
        PARTNER_OF = "PARTNER_OF", "Spouse / Partner of"

    class ParentKind(models.TextChoices):
        BIOLOGICAL = "BIOLOGICAL", "Biological"
        ADOPTIVE = "ADOPTIVE", "Adoptive"
        STEP = "STEP", "Step"
        FOSTER = "FOSTER", "Foster"
        GUARDIAN = "GUARDIAN", "Guardian"

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        MARRIED = "MARRIED", "Married"
        DIVORCED = "DIVORCED", "Divorced"
        WIDOWED = "WIDOWED", "Widowed"
        SEPARATED = "SEPARATED", "Separated"

    class VerificationStatus(models.TextChoices):
        UNVERIFIED = "UNVERIFIED", "Unverified"
        VERIFIED = "VERIFIED", "Verified"
        DISPUTED = "DISPUTED", "Disputed"

    family = models.ForeignKey(
        "families.Family", on_delete=models.CASCADE, related_name="relationships"
    )
    from_member = models.ForeignKey(
        "members.Member", on_delete=models.CASCADE, related_name="outgoing_relationships"
    )
    to_member = models.ForeignKey(
        "members.Member", on_delete=models.CASCADE, related_name="incoming_relationships"
    )
    relation_type = models.CharField(max_length=20, choices=RelationType.choices, db_index=True)
    parent_kind = models.CharField(
        max_length=20, choices=ParentKind.choices, default=ParentKind.BIOLOGICAL
    )
    is_biological = models.BooleanField(default=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    start_year = models.PositiveIntegerField(null=True, blank=True)
    end_year = models.PositiveIntegerField(null=True, blank=True)
    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.UNVERIFIED,
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=~Q(from_member=models.F("to_member")),
                name="ck_rel_no_self_loop",
            ),
            models.UniqueConstraint(
                fields=["family", "from_member", "to_member", "relation_type"],
                condition=Q(is_deleted=False),
                name="uq_rel_edge_active",
            ),
        ]
        indexes = [
            models.Index(fields=["family", "from_member", "relation_type"], name="idx_rel_from"),
            models.Index(fields=["family", "to_member", "relation_type"], name="idx_rel_to"),
            models.Index(fields=["family", "verification_status"], name="idx_rel_verify"),
        ]

    def clean(self):
        if self.from_member_id == self.to_member_id:
            raise ValidationError("A person cannot have a relationship with themselves.")
        if self.start_year and self.end_year and self.end_year < self.start_year:
            raise ValidationError("End year cannot be earlier than start year.")

    def save(self, *args, **kwargs):
        # Canonical ordering for symmetric PARTNER_OF edges prevents duplicate reverse rows
        if (
            self.relation_type == self.RelationType.PARTNER_OF
            and self.from_member_id
            and self.to_member_id
            and str(self.from_member_id) > str(self.to_member_id)
        ):
            self.from_member_id, self.to_member_id = self.to_member_id, self.from_member_id
        self.is_biological = self.parent_kind == self.ParentKind.BIOLOGICAL
        super().save(*args, **kwargs)


class RelationshipEvidence(BaseUUIDModel):
    relationship = models.ForeignKey(
        Relationship, on_delete=models.CASCADE, related_name="evidence_items"
    )
    media = models.ForeignKey(
        "media_archive.Media", null=True, blank=True, on_delete=models.SET_NULL
    )
    source_type = models.CharField(
        max_length=40,
        choices=[
            ("ORAL_HISTORY", "Oral History / Elder Confirmation"),
            ("FAMILY_RECORD", "Family Notebook / Horoscope / Record"),
            ("PHOTO", "Photograph"),
            ("CERTIFICATE", "Birth / Marriage Certificate (non-ID)"),
            ("PUBLIC_ARCHIVE", "Public Archive"),
        ],
        default="ORAL_HISTORY",
    )
    citation_text = models.TextField(blank=True, default="")
    submitted_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )


class RelationshipHistory(BaseUUIDModel):
    relationship = models.ForeignKey(
        Relationship, on_delete=models.CASCADE, related_name="history"
    )
    action = models.CharField(max_length=32)
    before_state = models.JSONField(default=dict, blank=True)
    after_state = models.JSONField(default=dict, blank=True)
    changed_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )

    class Meta:
        ordering = ["-created_at"]
