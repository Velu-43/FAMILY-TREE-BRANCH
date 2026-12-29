import re
import unicodedata

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from apps.core.models import BaseUUIDModel, SoftDeleteModel


def normalize_search_text(text: str) -> str:
    """Normalize names across scripts/accents/initials for fuzzy Indian & global search."""
    if not text:
        return ""
    text = unicodedata.normalize("NFKC", text).casefold()
    text = re.sub(r"[.\-_,/]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


class Place(BaseUUIDModel):
    parent_place = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="children"
    )
    name = models.CharField(max_length=160, db_index=True)
    local_name = models.CharField(max_length=160, blank=True, default="")
    place_type = models.CharField(
        max_length=32,
        choices=[
            ("VILLAGE", "Village / Town"),
            ("TALUK", "Taluk / Sub-district"),
            ("DISTRICT", "District"),
            ("STATE", "State / Province"),
            ("COUNTRY", "Country"),
        ],
        default="VILLAGE",
    )
    country_code = models.CharField(max_length=8, default="IN")
    search_normalized = models.CharField(max_length=200, db_index=True, editable=False, default="")

    def save(self, *args, **kwargs):
        self.search_normalized = normalize_search_text(f"{self.name} {self.local_name}")
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.name


class Member(SoftDeleteModel):
    class Visibility(models.TextChoices):
        PUBLIC = "PUBLIC", "Public (Deceased Non-Minors Only)"
        CONNECTED_FAMILIES = "CONNECTED_FAMILIES", "Connected Families"
        FAMILY_ONLY = "FAMILY_ONLY", "Family Only"
        BRANCH_ONLY = "BRANCH_ONLY", "Branch Only"
        PRIVATE = "PRIVATE", "Private"

    class DatePrecision(models.TextChoices):
        EXACT = "EXACT", "Exact"
        MONTH = "MONTH", "Month & Year"
        YEAR = "YEAR", "Year Only"
        CIRCA = "CIRCA", "Approximate (Circa)"
        BEFORE = "BEFORE", "Before Year"
        AFTER = "AFTER", "After Year"
        UNKNOWN = "UNKNOWN", "Unknown"

    claimed_by_user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="claimed_member",
    )
    native_place = models.ForeignKey(
        Place, null=True, blank=True, on_delete=models.SET_NULL, related_name="native_members"
    )
    merged_into_member = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="merged_sources"
    )

    # India-first naming: surname is optional; initials are supported.
    display_name = models.CharField(max_length=200, db_index=True)
    given_name = models.CharField(max_length=120, blank=True, default="")
    family_name = models.CharField(max_length=120, blank=True, default="")
    initials = models.CharField(max_length=24, blank=True, default="")
    gender = models.CharField(
        max_length=24,
        choices=[
            ("MALE", "Male"),
            ("FEMALE", "Female"),
            ("OTHER", "Other"),
            ("UNKNOWN", "Prefer not to say / Unknown"),
        ],
        default="UNKNOWN",
    )

    # Living by default & strict minor safety
    is_living = models.BooleanField(default=True, db_index=True)
    is_minor = models.BooleanField(default=False, db_index=True)
    default_visibility = models.CharField(
        max_length=24, choices=Visibility.choices, default=Visibility.FAMILY_ONLY
    )

    # Approximate / historical dates
    birth_year = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    birth_month = models.PositiveSmallIntegerField(null=True, blank=True)
    birth_day = models.PositiveSmallIntegerField(null=True, blank=True)
    birth_date_precision = models.CharField(
        max_length=16, choices=DatePrecision.choices, default=DatePrecision.UNKNOWN
    )
    death_year = models.PositiveIntegerField(null=True, blank=True)
    death_month = models.PositiveSmallIntegerField(null=True, blank=True)
    death_day = models.PositiveSmallIntegerField(null=True, blank=True)
    death_date_precision = models.CharField(
        max_length=16, choices=DatePrecision.choices, default=DatePrecision.UNKNOWN
    )
    calendar_note = models.CharField(max_length=160, blank=True, default="")  # e.g., Nakshatra/Thithi

    occupation = models.CharField(max_length=160, blank=True, default="")
    biography = models.TextField(blank=True, default="")
    cultural_metadata = models.JSONField(default=dict, blank=True)  # Optional Gotra/Kula/Kuladevata
    search_normalized = models.CharField(max_length=255, db_index=True, editable=False, default="")
    is_anonymized = models.BooleanField(default=False)

    class Meta:
        ordering = ["display_name"]
        constraints = [
            models.CheckConstraint(
                condition=Q(birth_year__isnull=True) | (Q(birth_year__gte=1000) & Q(birth_year__lte=2100)),
                name="ck_member_birth_year_range",
            ),
            models.CheckConstraint(
                condition=Q(death_year__isnull=True)
                | Q(birth_year__isnull=True)
                | Q(death_year__gte=models.F("birth_year")),
                name="ck_member_death_after_birth",
            ),
            models.CheckConstraint(
                condition=~(Q(is_minor=True) & Q(default_visibility="PUBLIC")),
                name="ck_minor_never_public",
            ),
            models.CheckConstraint(
                condition=~(Q(is_living=True) & Q(default_visibility="PUBLIC")),
                name="ck_living_never_public",
            ),
        ]

    def clean(self):
        if self.is_minor and self.default_visibility == self.Visibility.PUBLIC:
            raise ValidationError("Minors can never have PUBLIC visibility.")
        if self.is_living and self.default_visibility == self.Visibility.PUBLIC:
            raise ValidationError("Living members are protected and cannot have PUBLIC visibility.")

    def save(self, *args, **kwargs):
        # Auto-downgrade safety net so accidental saves never leak living/minors publicly
        if (self.is_living or self.is_minor) and self.default_visibility == self.Visibility.PUBLIC:
            self.default_visibility = self.Visibility.FAMILY_ONLY
        parts = [self.initials, self.given_name, self.family_name, self.display_name]
        self.search_normalized = normalize_search_text(" ".join(p for p in parts if p))
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.display_name


class MemberName(BaseUUIDModel):
    """Multi-script, transliterated, maiden, nickname, or alias names for a member."""

    member = models.ForeignKey(Member, on_delete=models.CASCADE, related_name="names")
    lang_code = models.CharField(max_length=12, default="en")
    script_code = models.CharField(max_length=16, default="Latn")
    name_type = models.CharField(
        max_length=24,
        choices=[
            ("PRIMARY", "Primary"),
            ("NATIVE_SCRIPT", "Native Script"),
            ("MAIDEN", "Maiden Name"),
            ("ALIAS", "Nickname / Alias"),
            ("TRANSLITERATION", "Transliteration"),
        ],
        default="NATIVE_SCRIPT",
    )
    full_name = models.CharField(max_length=200)
    search_normalized = models.CharField(max_length=220, db_index=True, editable=False, default="")
    is_primary = models.BooleanField(default=False)

    def save(self, *args, **kwargs):
        self.search_normalized = normalize_search_text(self.full_name)
        super().save(*args, **kwargs)


class Guardianship(BaseUUIDModel):
    """Links minors to verified adult guardians for privacy and consent management."""

    ward_member = models.ForeignKey(
        Member, on_delete=models.CASCADE, related_name="guardianships"
    )
    guardian_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wards"
    )
    relation_label = models.CharField(max_length=60, default="Parent / Legal Guardian")
    is_verified = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["ward_member", "guardian_user"], name="uq_ward_guardian"
            )
        ]
