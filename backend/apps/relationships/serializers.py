from rest_framework import serializers

from .models import Relationship, RelationshipEvidence, RelationshipHistory


class RelationshipSerializer(serializers.ModelSerializer):
    from_member_name = serializers.CharField(source="from_member.display_name", read_only=True)
    to_member_name = serializers.CharField(source="to_member.display_name", read_only=True)

    class Meta:
        model = Relationship
        fields = [
            "id",
            "family",
            "from_member",
            "from_member_name",
            "to_member",
            "to_member_name",
            "relation_type",
            "parent_kind",
            "is_biological",
            "status",
            "start_year",
            "end_year",
            "verification_status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "family", "is_biological", "created_at", "updated_at"]


class RelationshipEvidenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = RelationshipEvidence
        fields = ["id", "relationship", "media", "source_type", "citation_text", "created_at"]
        read_only_fields = ["id", "relationship", "created_at"]


class RelationshipHistorySerializer(serializers.ModelSerializer):
    changed_by_email = serializers.CharField(source="changed_by_user.email", read_only=True, default=None)

    class Meta:
        model = RelationshipHistory
        fields = ["id", "relationship", "action", "before_state", "after_state", "changed_by_email", "created_at"]
        read_only_fields = fields
