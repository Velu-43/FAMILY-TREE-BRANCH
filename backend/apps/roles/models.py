from django.db import models

from apps.core.models import BaseUUIDModel


class Permission(BaseUUIDModel):
    code = models.CharField(max_length=80, unique=True, db_index=True)
    description = models.CharField(max_length=255, blank=True, default="")

    def __str__(self) -> str:
        return self.code


class Role(BaseUUIDModel):
    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    scope_level = models.CharField(
        max_length=20,
        choices=[
            ("platform", "Platform"),
            ("family", "Family"),
            ("branch", "Branch"),
        ],
        default="family",
    )
    permissions = models.ManyToManyField(Permission, through="RolePermission", related_name="roles")

    def __str__(self) -> str:
        return f"{self.name} ({self.code})"


class RolePermission(models.Model):
    role = models.ForeignKey(Role, on_delete=models.CASCADE)
    permission = models.ForeignKey(Permission, on_delete=models.CASCADE)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["role", "permission"], name="uq_role_permission")
        ]
