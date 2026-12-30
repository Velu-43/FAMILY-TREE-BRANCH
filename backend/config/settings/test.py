import os

from .base import *  # noqa: F401, F403
from .base import _parse_database_url

DEBUG = False
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]  # Fast tests only
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "ftb-test-cache",
    }
}
CELERY_TASK_ALWAYS_EAGER = True

if os.environ.get("TEST_DATABASE_URL"):
    DATABASES = {"default": _parse_database_url(os.environ["TEST_DATABASE_URL"])}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": ":memory:",
        }
    }
