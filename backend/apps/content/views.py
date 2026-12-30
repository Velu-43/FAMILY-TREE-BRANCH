from django.db.models import Count, Q
from rest_framework import generics, serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import log_audit_event
from apps.roles.policies import get_active_membership, has_family_permission

from .models import EventRSVP, FamilyEvent, FamilyStory


class FamilyStorySerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author_user.full_name", read_only=True, default="Unknown")

    class Meta:
        model = FamilyStory
        fields = [
            "id",
            "family",
            "author_name",
            "title",
            "body_markdown",
            "lang_code",
            "era_year",
            "visibility",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "family", "author_name", "created_at", "updated_at"]


class FamilyEventSerializer(serializers.ModelSerializer):
    going_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = FamilyEvent
        fields = [
            "id",
            "family",
            "title",
            "event_type",
            "description",
            "starts_at",
            "venue",
            "visibility",
            "going_count",
            "created_at",
        ]
        read_only_fields = ["id", "family", "going_count", "created_at"]


class FamilyStoryListCreateView(generics.ListCreateAPIView):
    serializer_class = FamilyStorySerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyStory.objects.filter(family_id=family_id).select_related("author_user")

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "content.write"):
            raise PermissionDenied("Not authorized to write family stories.")
        serializer.save(family_id=family_id, author_user=self.request.user)


class FamilyEventListCreateView(generics.ListCreateAPIView):
    serializer_class = FamilyEventSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyEvent.objects.filter(family_id=family_id).annotate(
            going_count=Count("rsvps", filter=Q(rsvps__response="GOING"))
        )

    def perform_create(self, serializer):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "content.write"):
            raise PermissionDenied("Not authorized to create family events.")
        serializer.save(family_id=family_id, created_by_user=self.request.user)


class FamilyStoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FamilyStorySerializer
    lookup_url_kwarg = "story_id"

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyStory.objects.filter(family_id=family_id).select_related("author_user")

    def _check_mutate(self, story: FamilyStory):
        is_author = story.author_user_id == self.request.user.id
        if not (is_author or has_family_permission(self.request.user, story.family_id, "content.moderate")):
            raise PermissionDenied("Only the author or a family admin can modify this story.")

    def perform_update(self, serializer):
        self._check_mutate(serializer.instance)
        story = serializer.save()
        log_audit_event(
            action="story.updated",
            target_type="FamilyStory",
            target_id=story.id,
            family_id=story.family_id,
            actor=self.request.user,
            request=self.request,
        )

    def perform_destroy(self, instance):
        self._check_mutate(instance)
        instance.soft_delete(actor=self.request.user)
        log_audit_event(
            action="story.deleted",
            target_type="FamilyStory",
            target_id=instance.id,
            family_id=instance.family_id,
            actor=self.request.user,
            request=self.request,
        )


class FamilyEventDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FamilyEventSerializer
    lookup_url_kwarg = "event_id"

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not get_active_membership(self.request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        return FamilyEvent.objects.filter(family_id=family_id).annotate(
            going_count=Count("rsvps", filter=Q(rsvps__response="GOING"))
        )

    def _check_mutate(self, event: FamilyEvent):
        is_creator = event.created_by_user_id == self.request.user.id
        if not (is_creator or has_family_permission(self.request.user, event.family_id, "content.moderate")):
            raise PermissionDenied("Only the organizer or a family admin can modify this event.")

    def perform_update(self, serializer):
        self._check_mutate(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        self._check_mutate(instance)
        instance.soft_delete(actor=self.request.user)


class EventRSVPView(APIView):
    def post(self, request, family_id, event_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        choice = request.data.get("response", "GOING")
        if choice not in ("GOING", "MAYBE", "DECLINED"):
            return Response({"error": {"code": "INVALID_RSVP", "message": "Invalid RSVP choice."}}, status=400)
        rsvp, _ = EventRSVP.objects.update_or_create(
            event_id=event_id, user=request.user, defaults={"response": choice}
        )
        return Response({"event_id": str(event_id), "response": rsvp.response})
