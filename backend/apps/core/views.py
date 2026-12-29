from django.core.cache import cache
from django.db import connection
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthLiveView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["System"])
    def get(self, request):
        return Response({"status": "ok", "service": "family-tree-branch-api"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses={200: OpenApiTypes.OBJECT, 503: OpenApiTypes.OBJECT}, tags=["System"])
    def get(self, request):
        checks = {"database": "error", "cache": "error"}
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            checks["database"] = "ok"
        except Exception:
            checks["database"] = "unavailable"

        try:
            cache.set("ftb_health_ping", "1", timeout=5)
            checks["cache"] = "ok" if cache.get("ftb_health_ping") == "1" else "unavailable"
        except Exception:
            checks["cache"] = "unavailable"

        all_ok = all(v == "ok" for v in checks.values())
        return Response(
            {"status": "ready" if all_ok else "degraded", "checks": checks},
            status=200 if all_ok else 503,
        )
