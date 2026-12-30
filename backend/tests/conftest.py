import pytest
from django.core.cache import cache


@pytest.fixture(autouse=True)
def _isolate_cache():
    """Keep real DRF throttles active while isolating cache state between tests."""
    cache.clear()
    yield
    cache.clear()
