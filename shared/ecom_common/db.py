"""Database engine and session setup. Each service passes its own DATABASE_URL."""

import os
from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Annotated

from pydantic import AfterValidator
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

# Timestamps are stored in UTC. SQLite drops the zone on read, so put it back before responding.
UtcDatetime = Annotated[
    datetime, AfterValidator(lambda d: d if d.tzinfo else d.replace(tzinfo=UTC))
]


def make_engine() -> Engine:
    url = os.environ["DATABASE_URL"]  # required: no silent fallback to another database
    if url.startswith("sqlite"):
        # Tests use one in-memory SQLite database shared across threads.
        return create_engine(url, connect_args={"check_same_thread": False}, poolclass=StaticPool)
    return create_engine(url, pool_pre_ping=True)


def make_session_dependency(engine: Engine):
    factory = sessionmaker(engine, expire_on_commit=False)

    def get_session() -> Iterator[Session]:
        with factory() as session:
            yield session

    return get_session
