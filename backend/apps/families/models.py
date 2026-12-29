from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.core.models import BaseUUIDModel, SoftDeleteModel


class Family(SoftDeleteModel):
    class Visibility(models.TextChoices):
        PRIVATE = "PRIVATE", "Private (Invite Only)"
        CONNECTED = "CONNECTED", "Connected Families"
        PUBLIC_DECEASED = "PUBLIC_DECEASED", "Public Deceased Ancestors Only"

    name = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True, db_index=True)
    description = models.TextField(blank=True, default="")
    origin_region = models.CharField(max_length=160, blank=True, default="")
    visibility = models.CharField(
        max_length=24, choices=Visibility.choices, default=Visibility.PRIVATE
    )
    owner_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="owned_families"
    )
    successor_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="successor_families",
    )
    tree_version = models.PositiveBigIntegerField(default=1)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return self.name

    def bump_tree_version(self):
        self.tree_version = models.F("tree_version") + 1
        self.save(update_fields=["tree_version", "updated_at"])


class FamilyBranch(SoftDeleteModel):
    family = models.ForeignKey(Family, on_delete=models.CASCADE, related_name="branches")
    parent_branch = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="sub_branches"
    )
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255, blank=True, default="")
    color_token = models.CharField(max_length=24, default="emerald")

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["family", "name"],
                condition=Q(is_deleted=False),
                name="uq_branch_name_per_family",
            )
        ]

    def __str__(self) -> str:
        return f"{self.family.name} — {self.name}"


class FamilyMembership(SoftDeleteModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Approval"
        ACTIVE = "ACTIVE", "Active"
        REJECTED = "REJECTED", "Rejected"
        SUSPENDED = "SUSPENDED", "Suspended"

    family = models.ForeignKey(Family, on_delete=models.CASCADE, related_name="memberships")
    branch = models.ForeignKey(
        FamilyBranch, null=True, blank=True, on_delete=models.SET_NULL, related_name="memberships"
    )
    member = models.ForeignKey(
        "members.Member", null=True, blank=True, on_delete=models.CASCADE, related_name="memberships"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="family_memberships",
    )
    role = models.ForeignKey(
        "roles.Role", null=True, blank=True, on_delete=models.SET_NULL, related_name="memberships"
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    visibility_in_family = models.CharField(max_length=24, default="FAMILY_ONLY")
    family_notes = models.TextField(blank=True, default="")  # Strictly isolated per family!
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["family", "user"],
                condition=Q(is_deleted=False) & Q(user__isnull=False),
                name="uq_family_user_membership",
            ),
            models.UniqueConstraint(
                fields=["family", "member"],
                condition=Q(is_deleted=False) & Q(member__isnull=False),
                name="uq_family_member_membership",
            ),
        ]
        indexes = [
            models.Index(fields=["family", "branch", "status"], name="idx_mem_fam_branch_status"),
            models.Index(fields=["user", "status"], name="idx_mem_user_status"),
        ]


class FamilyConnection(BaseUUIDModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Mutual Approval"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    source_family = models.ForeignKey(
        Family, on_delete=models.CASCADE, related_name="outgoing_connections"
    )
    target_family = models.ForeignKey(
        Family, on_delete=models.CASCADE, related_name="incoming_connections"
    )
    bridge_member = models.ForeignKey(
        "members.Member",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="family_bridges",
    )
    connection_type = models.CharField(max_length=40, default="MARRIAGE_BRIDGE")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    note = models.CharField(max_length=255, blank=True, default="")
    requested_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    approved_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=~Q(source_family=models.F("target_family")),
                name="ck_no_self_family_connection",
            )
        ]
