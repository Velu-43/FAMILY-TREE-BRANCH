from rest_framework import serializers

from .models import Guardianship, Member, MemberName, Place


class PlaceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Place
        fields = ["id", "parent_place", "name", "local_name", "place_type", "country_code"]


class MemberNameSerializer(serializers.ModelSerializer):
    class Meta:
        model = MemberName
        fields = ["id", "lang_code", "script_code", "name_type", "full_name", "is_primary"]


class MemberSerializer(serializers.ModelSerializer):
    names = MemberNameSerializer(many=True, read_only=True)
    native_place_name = serializers.CharField(source="native_place.name", read_only=True, default=None)
    branch_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = Member
        fields = [
            "id",
            "display_name",
            "given_name",
            "family_name",
            "initials",
            "gender",
            "is_living",
            "is_minor",
            "default_visibility",
            "birth_year",
            "birth_month",
            "birth_day",
            "birth_date_precision",
            "death_year",
            "death_month",
            "death_day",
            "death_date_precision",
            "calendar_note",
            "native_place",
            "native_place_name",
            "occupation",
            "biography",
            "cultural_metadata",
            "claimed_by_user",
            "is_anonymized",
            "names",
            "branch_id",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "claimed_by_user", "is_anonymized", "created_at", "updated_at"]

    def validate(self, attrs):
        is_living = attrs.get("is_living", getattr(self.instance, "is_living", True))
        is_minor = attrs.get("is_minor", getattr(self.instance, "is_minor", False))
        visibility = attrs.get(
            "default_visibility",
            getattr(self.instance, "default_visibility", Member.Visibility.FAMILY_ONLY),
        )
        if is_living and visibility == Member.Visibility.PUBLIC:
            raise serializers.ValidationError(
                {"default_visibility": "Living members cannot be set to PUBLIC."}
            )
        if is_minor and visibility == Member.Visibility.PUBLIC:
            raise serializers.ValidationError(
                {"default_visibility": "Minor members cannot be set to PUBLIC."}
            )
        birth_year = attrs.get("birth_year", getattr(self.instance, "birth_year", None))
        death_year = attrs.get("death_year", getattr(self.instance, "death_year", None))
        if birth_year and death_year and death_year < birth_year:
            raise serializers.ValidationError(
                {"death_year": "Death year cannot be earlier than birth year."}
            )
        return attrs


class PublicDeceasedMemberSerializer(serializers.ModelSerializer):
    """Strict allowlist serializer for public unauthenticated search."""

    native_place_name = serializers.CharField(source="native_place.name", read_only=True, default=None)

    class Meta:
        model = Member
        fields = [
            "id",
            "display_name",
            "gender",
            "birth_year",
            "death_year",
            "native_place_name",
        ]
        read_only_fields = fields


class GuardianshipSerializer(serializers.ModelSerializer):
    guardian_email = serializers.EmailField(write_only=True, required=False)
    guardian_email_display = serializers.CharField(
        source="guardian_user.email", read_only=True, default=None
    )
    guardian_name = serializers.CharField(
        source="guardian_user.full_name", read_only=True, default=None
    )

    class Meta:
        model = Guardianship
        fields = [
            "id",
            "ward_member",
            "guardian_user",
            "guardian_email",
            "guardian_email_display",
            "guardian_name",
            "relation_label",
            "is_verified",
            "created_at",
        ]
        read_only_fields = ["id", "ward_member", "guardian_user", "is_verified", "created_at"]
