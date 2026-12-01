"""User service: customer accounts. Owns the `users` database."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from sqlalchemy import select

from app.db import SessionDep, engine
from app.models import Base, User
from app.schemas import UserCreate, UserOut
from ecom_common.web import setup_service

log = logging.getLogger("users")


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="User Service", version="1.0.0", lifespan=lifespan)
setup_service(app, "user-service", engine)


@app.post("/users", status_code=201, response_model=UserOut)
def create_user(body: UserCreate, session: SessionDep) -> User:
    if session.scalar(select(User).where(User.email == body.email)):
        raise HTTPException(409, f"Email {body.email} is already registered")
    user = User(name=body.name, email=body.email)
    session.add(user)
    session.commit()
    log.info("user created", extra={"user_id": user.id})
    return user


@app.get("/users", response_model=list[UserOut])
def list_users(session: SessionDep) -> list[User]:
    return list(session.scalars(select(User).order_by(User.id)))


@app.get("/users/{user_id}", response_model=UserOut)
def get_user(user_id: int, session: SessionDep) -> User:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(404, f"User {user_id} not found")
    return user
