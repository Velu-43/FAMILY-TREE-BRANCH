from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.roles.policies import get_active_membership, has_family_permission

from .models import Relationship, RelationshipEvidence, RelationshipHistory
from .selectors import find_relationship_path, get_bounded_tree_viewport
from .serializers import (
    RelationshipEvidenceSerializer,
    RelationshipHistorySerializer,
    RelationshipSerializer,
)
from .services import create_relationship, delete_relationship, update_relationship


class FamilyTreeViewportView(APIView):
    def get(self, request, family_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        root_id = request.query_params.get("root")
        up = request.query_params.get("up", 3)
        down = request.query_params.get("down", 3)
        payload = get_bounded_tree_viewport(
            family_id=family_id,
            root_member_id=root_id,
            max_up=up,
            max_down=down,
            viewer=request.user,
        )
        return Response(payload)


class RelationshipPathView(APIView):
    def get(self, request, family_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        frm = request.query_params.get("from")
        to = request.query_params.get("to")
        if not frm or not to:
            return Response(
                {"error": {"code": "MISSING_PARAMS", "message": "Provide both 'from' and 'to' member UUIDs."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(
            find_relationship_path(
                family_id=family_id, from_member_id=frm, to_member_id=to, viewer=request.user
            )
        )


class RelationshipListCreateView(APIView):
    def get(self, request, family_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        rels = Relationship.objects.filter(family_id=family_id).select_related(
            "from_member", "to_member"
        )
        return Response(RelationshipSerializer(rels, many=True).data)

    def post(self, request, family_id):
        if not has_family_permission(request.user, family_id, "relationship.edit"):
            raise PermissionDenied("You do not have permission to edit relationships.")
        serializer = RelationshipSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            rel = create_relationship(
                family_id=family_id,
                validated_data=serializer.validated_data,
                actor=request.user,
                request=request,
            )
        except ValueError as exc:
            return Response(
                {"error": {"code": "RELATIONSHIP_INVALID", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(RelationshipSerializer(rel).data, status=status.HTTP_201_CREATED)


class RelationshipDetailView(APIView):
    def patch(self, request, family_id, relationship_id):
        if not has_family_permission(request.user, family_id, "relationship.edit"):
            raise PermissionDenied("You do not have permission to edit relationships.")
        rel = get_object_or_404(Relationship, id=relationship_id, family_id=family_id)
        serializer = RelationshipSerializer(rel, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        rel = update_relationship(
            rel=rel, validated_data=serializer.validated_data, actor=request.user, request=request
        )
        return Response(RelationshipSerializer(rel).data)

    def delete(self, request, family_id, relationship_id):
        if not has_family_permission(request.user, family_id, "relationship.edit"):
            raise PermissionDenied("You do not have permission to delete relationships.")
        rel = get_object_or_404(Relationship, id=relationship_id, family_id=family_id)
        delete_relationship(rel=rel, actor=request.user, request=request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class RelationshipEvidenceListCreateView(generics.ListCreateAPIView):
    serializer_class = RelationshipEvidenceSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return RelationshipEvidence.objects.filter(relationship_id=self.kwargs["relationship_id"])

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "content.write"):
            raise PermissionDenied("Not authorized to add evidence.")
        serializer.save(
            relationship_id=self.kwargs["relationship_id"], submitted_by_user=self.request.user
        )


class RelationshipHistoryListView(generics.ListAPIView):
    serializer_class = RelationshipHistorySerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return RelationshipHistory.objects.filter(
            relationship_id=self.kwargs["relationship_id"]
        ).select_related("changed_by_user")
