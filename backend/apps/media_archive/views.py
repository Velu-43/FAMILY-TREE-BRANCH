import re
import uuid

from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.roles.policies import get_active_membership, has_family_permission

from .models import Media

ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "application/pdf",
}


class MediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Media
        fields = [
            "id",
            "family",
            "title",
            "media_type",
            "mime_type",
            "file_size_bytes",
            "status",
            "visibility",
            "exif_stripped",
            "created_at",
        ]
        read_only_fields = ["id", "status", "exif_stripped", "created_at"]


def _get_s3_client():
    import boto3

    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT_URL or None,
        aws_access_key_id=settings.S3_ACCESS_KEY or None,
        aws_secret_access_key=settings.S3_SECRET_KEY or None,
        region_name=settings.S3_REGION,
    )


class MediaListView(APIView):
    def get(self, request, family_id):
        if not get_active_membership(request.user, family_id):
            raise PermissionDenied("Not a member of this family.")
        qs = Media.objects.filter(family_id=family_id)
        return Response(MediaSerializer(qs, many=True).data)


class MediaUploadRequestView(APIView):
    """Issues a short-lived presigned S3/MinIO PUT URL (quarantine prefix)."""

    def post(self, request):
        family_id = request.data.get("family_id")
        if not family_id or not has_family_permission(request.user, family_id, "content.write"):
            raise PermissionDenied("Not authorized to upload media to this family.")

        mime_type = str(request.data.get("mime_type", "")).lower().strip()
        if mime_type not in ALLOWED_MIME_TYPES:
            return Response(
                {
                    "error": {
                        "code": "UNSUPPORTED_MEDIA_TYPE",
                        "message": f"Allowed formats: {', '.join(sorted(ALLOWED_MIME_TYPES))}",
                    }
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        file_size = int(request.data.get("file_size_bytes") or 0)
        if file_size <= 0 or file_size > settings.MAX_UPLOAD_SIZE_BYTES:
            return Response(
                {"error": {"code": "INVALID_FILE_SIZE", "message": "File must be between 1 byte and 25 MB."}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        filename = re.sub(r"[^a-zA-Z0-9._-]", "_", str(request.data.get("filename", "upload")))
        object_key = f"quarantine/{family_id}/{uuid.uuid4().hex}_{filename}"
        media_type = "PHOTO" if mime_type.startswith("image/") else ("VIDEO" if mime_type.startswith("video/") else "DOCUMENT")

        media = Media.objects.create(
            family_id=family_id,
            uploaded_by_user=request.user,
            title=str(request.data.get("title", filename))[:200],
            object_key=object_key,
            media_type=media_type,
            mime_type=mime_type,
            file_size_bytes=file_size,
            status=Media.Status.PENDING,
            visibility=request.data.get("visibility", "FAMILY_ONLY"),
        )

        presigned_url = None
        if settings.S3_ACCESS_KEY and settings.S3_SECRET_KEY:
            try:
                client = _get_s3_client()
                presigned_url = client.generate_presigned_url(
                    "put_object",
                    Params={
                        "Bucket": settings.S3_BUCKET_NAME,
                        "Key": object_key,
                        "ContentType": mime_type,
                    },
                    ExpiresIn=300,
                )
            except Exception:
                presigned_url = None

        return Response(
            {
                "media": MediaSerializer(media).data,
                "upload_url": presigned_url,
                "expires_in_seconds": 300,
                "policy_warning": "Do not upload Aadhaar, PAN, Passport, or bank documents.",
            },
            status=status.HTTP_201_CREATED,
        )


class MediaCompleteView(APIView):
    def post(self, request, media_id):
        media = get_object_or_404(Media, id=media_id)
        if not has_family_permission(request.user, media.family_id, "content.write"):
            raise PermissionDenied("Not authorized to finalize this upload.")
        media.status = Media.Status.PROCESSING
        media.save(update_fields=["status", "updated_at"])
        if settings.S3_ACCESS_KEY and settings.S3_SECRET_KEY:
            from .tasks import process_uploaded_media

            try:
                process_uploaded_media.delay(str(media.id))
            except Exception:
                # Broker offline; remains PROCESSING until worker catches up
                pass
        return Response(MediaSerializer(media).data)
