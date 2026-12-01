import os

os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("USER_SERVICE_URL", "http://users.test")
os.environ.setdefault("PRODUCT_SERVICE_URL", "http://products.test")

import pytest
import respx
from fastapi.testclient import TestClient

from app.db import engine
from app.main import app
from app.models import Base


@pytest.fixture
def upstream():
    """Fakes the user and product services. Calls to anything else fail the test."""
    with respx.mock(assert_all_called=False) as mock:
        mock.route(host="testserver").pass_through()
        yield mock


@pytest.fixture
def client(upstream):
    Base.metadata.drop_all(engine)
    with TestClient(app) as test_client:
        yield test_client
