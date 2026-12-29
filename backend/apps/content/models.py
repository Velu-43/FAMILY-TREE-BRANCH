from django.conf import settings
from django.db import models

from apps.core.models import BaseUUIDModel, SoftDeleteModel


class FamilyStory(SoftDeleteModel):
    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="stories")
    author_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="stories"
    )
    title = models.CharField(max_length=200)
    body_markdown = models.TextField()
    lang_code = models.CharField(max_length=12, default="en")
    era_year = models.PositiveIntegerField(null=True, blank=True)
    visibility = models.CharField(max_length=24, default="FAMILY_ONLY")
    status = models.CharField(
        max_length=16,
        choices=[("DRAFT", "Draft"), ("PUBLISHED", "Published")],
        default="PUBLISHED",
    )

    class Meta:
        ordering = ["-created_at"]


class FamilyEvent(SoftDeleteModel):
    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="events")
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    title = models.CharField(max_length=200)
    event_type = models.CharField(
        max_length=32,
        choices=[
            ("REUNION", "Family Reunion"),
            ("WEDDING", "Wedding"),
            ("MEMORIAL", "Memorial / Anniversary"),
            ("BIRTHDAY", "Birthday"),
            ("FESTIVAL", "Festival Gathering"),
            ("OTHER", "Other"),
        ],
        default="REUNION",
    )
    description = models.TextField(blank=True, default="")
    starts_at = models.DateTimeField()
    venue = models.CharField(max_length=255, blank=True, default="")
    visibility = models.CharField(max_length=24, default="FAMILY_ONLY")

    class Meta:
        ordering = ["starts_at"]


class EventRSVP(BaseUUIDModel):
    event = models.ForeignKey(FamilyEvent, on_delete=models.CASCADE, related_name="rsvps")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    response = models.CharField(
        max_length=16,
        choices=[("GOING", "Going"), ("MAYBE", "Maybe"), ("DECLINED", "Declined")],
        default="GOING",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["event", "user"], name="uq_event_user_rsvp")
        ]
