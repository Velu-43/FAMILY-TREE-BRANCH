from .models import AuditLog

_SENSITIVE_KEYS = {"password", "token", "refresh", "access", "secret", "authorization", "cookie"}


def _scrub(data):
    if isinstance(data, dict):
        return {
            k: ("[REDACTED]" if str(k).lower() in _SENSITIVE_KEYS else _scrub(v))
            for k, v in data.items()
        }
    if isinstance(data, list):
        return [_scrub(i) for i in data]
    return data


def get_client_ip(request):
    if not request:
        return None
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def log_audit_event(
    *,
    action: str,
    target_type: str,
    actor=None,
    family_id=None,
    target_id=None,
    metadata: dict | None = None,
    request=None,
) -> AuditLog:
    return AuditLog.objects.create(
        actor_user=actor if getattr(actor, "is_authenticated", False) else None,
        family_id=family_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        metadata=_scrub(metadata or {}),
        ip_address=get_client_ip(request),
    )
