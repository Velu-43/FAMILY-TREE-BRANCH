from rest_framework import generics
from rest_framework.exceptions import PermissionDenied

from apps.roles.policies import has_family_permission

from .models import AuditLog
from .serializers import AuditLogSerializer


class FamilyAuditLogListView(generics.ListAPIView):
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        family_id = self.kwargs["family_id"]
        if not has_family_permission(self.request.user, family_id, "audit.view"):
            raise PermissionDenied("You do not have permission to view this family's audit logs.")
        return AuditLog.objects.filter(family_id=family_id).select_related("actor_user")
