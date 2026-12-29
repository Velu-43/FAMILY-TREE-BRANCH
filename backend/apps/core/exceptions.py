from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class AppAPIError(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "BAD_REQUEST"
    default_detail = "The request could not be processed."

    def __init__(self, detail=None, code=None, status_code=None):
        if status_code is not None:
            self.status_code = status_code
        super().__init__(detail=detail, code=code)


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    request = context.get("request")
    request_id = getattr(request, "request_id", "")

    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        message = str(data["detail"])
        details = {}
    elif isinstance(data, dict):
        message = "Validation or request error."
        details = data
    else:
        message = str(data)
        details = {}

    code = getattr(exc, "default_code", "API_ERROR")
    if hasattr(exc, "get_codes"):
        raw_code = exc.get_codes()
        if isinstance(raw_code, str):
            code = raw_code

    response.data = {
        "error": {
            "code": str(code).upper(),
            "message": message,
            "details": details,
            "request_id": request_id,
        }
    }
    return response
