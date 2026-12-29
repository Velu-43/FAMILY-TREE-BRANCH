import uuid


class RequestIDMiddleware:
    """Attach a unique request ID for structured tracing and error reporting."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        req_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:16]}"
        request.request_id = req_id
        response = self.get_response(request)
        response["X-Request-ID"] = req_id
        return response
