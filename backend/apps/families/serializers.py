from django.utils.text import slugify
from rest_framework import serializers

from apps.roles.models import Role

from .models import Family, FamilyBranch, FamilyConnection, FamilyMembership


class FamilyBranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = FamilyBranch
        fields = ["id", "family", "parent_branch", "name", "description", "color_token", "created_at"]
        read_only_fields = ["id", "family", "created_at"]


class FamilySerializer(serializers.ModelSerializer):
    member_count = serializers.IntegerField(read_only=True, default=0)
    my_role = serializers.CharField(read_only=True, default=None)

    class Meta:
        model = Family
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "origin_region",
            "visibility",
            "owner_user",
            "successor_user",
            "tree_version",
            "member_count",
            "my_role",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "slug",
            "owner_user",
            "tree_version",
            "member_count",
            "my_role",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        base = slugify(validated_data["name"]) or "family"
        slug = base
        counter = 1
        while Family.all_objects.filter(slug=slug).exists():
            counter += 1
            slug = f"{base}-{counter}"
        validated_data["slug"] = slug
        return super().create(validated_data)


class FamilyMembershipSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True, default=None)
    user_name = serializers.CharField(source="user.full_name", read_only=True, default=None)
    member_name = serializers.CharField(source="member.display_name", read_only=True, default=None)
    role_code = serializers.CharField(source="role.code", read_only=True, default=None)
    role_input = serializers.SlugRelatedField(
        slug_field="code", queryset=Role.objects.all(), source="role", write_only=True, required=False
    )

    class Meta:
        model = FamilyMembership
        fields = [
            "id",
            "family",
            "branch",
            "member",
            "member_name",
            "user",
            "user_email",
            "user_name",
            "role_code",
            "role_input",
            "status",
            "visibility_in_family",
            "joined_at",
        ]
        read_only_fields = ["id", "family", "member", "user", "joined_at"]


class FamilyConnectionSerializer(serializers.ModelSerializer):
    source_family_name = serializers.CharField(source="source_family.name", read_only=True)
    target_family_name = serializers.CharField(source="target_family.name", read_only=True)
    bridge_member_name = serializers.CharField(
        source="bridge_member.display_name", read_only=True, default=None
    )

    class Meta:
        model = FamilyConnection
        fields = [
            "id",
            "source_family",
            "source_family_name",
            "target_family",
            "target_family_name",
            "bridge_member",
            "bridge_member_name",
            "connection_type",
            "status",
            "note",
            "created_at",
        ]
        read_only_fields = ["id", "source_family", "status", "created_at"]
