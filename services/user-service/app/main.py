"""User service: authentication and accounts. Owns the `users` database."""

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import SessionDep, engine
from app.models import Base, User
from app.schemas import AuthResponse, LoginIn, RegisterIn, UserOut
from ecom_common.auth import (
    AdminUserDep,
    AuthOrServiceDep,
    CurrentUserDep,
    create_access_token,
    hash_password,
    verify_password,
)
from ecom_common.web import setup_service

log = logging.getLogger("users")


def seed_default_admin() -> None:
    email = os.environ.get("ADMIN_EMAIL", "admin").strip().lower()
    password = os.environ.get("ADMIN_PASSWORD", "admin123")
    name = os.environ.get("ADMIN_NAME", "Store Admin").strip() or "Store Admin"
    with Session(engine) as session:
        if session.scalar(select(User).where(User.email == email)):
            return
        admin = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role="admin",
        )
        session.add(admin)
        session.commit()
        log.info("seeded default admin", extra={"user_id": admin.id, "email": admin.email})


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    seed_default_admin()
    yield


app = FastAPI(title="User Service", version="1.0.0", lifespan=lifespan)
setup_service(app, "user-service", engine)


@app.post("/auth/register", status_code=201, response_model=AuthResponse)
def register(body: RegisterIn, session: SessionDep) -> AuthResponse:
    if session.scalar(select(User).where(User.email == body.email)):
        raise HTTPException(409, f"Email {body.email} is already registered")
    user = User(
        name=body.name,
        email=body.email,
        password_hash=hash_password(body.password),
        role="customer",
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    log.info("user registered", extra={"user_id": user.id})
    token = create_access_token(user.id, user.email, "customer")
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@app.post("/auth/login", response_model=AuthResponse)
def login(body: LoginIn, session: SessionDep) -> AuthResponse:
    user = session.scalar(select(User).where(User.email == body.email))
    if user is None or not verify_password(body.password, user.password_hash):
        log.warning("login failed", extra={"email": body.email})
        raise HTTPException(401, "Invalid email or password")
    log.info("user logged in", extra={"user_id": user.id, "role": user.role})
    role = "admin" if user.role == "admin" else "customer"
    token = create_access_token(user.id, user.email, role)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@app.get("/users/me", response_model=UserOut)
def get_me(current_user: CurrentUserDep, session: SessionDep) -> User:
    user = session.get(User, current_user.user_id)
    if user is None:
        raise HTTPException(404, "User not found")
    return user


@app.get("/users", response_model=list[UserOut])
def list_users(_: AdminUserDep, session: SessionDep) -> list[User]:
    return list(session.scalars(select(User).order_by(User.id)))


@app.get("/users/{user_id}", response_model=UserOut)
def get_user(user_id: int, caller: AuthOrServiceDep, session: SessionDep) -> User:
    if caller is not None and caller.role != "admin" and caller.user_id != user_id:
        raise HTTPException(403, "Not allowed to view this user")
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(404, f"User {user_id} not found")
    return user
