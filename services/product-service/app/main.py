"""Product service: the catalogue and its stock levels. Owns the `products` database."""

import json
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.db import SessionDep, engine
from app.models import Base, Product
from app.schemas import ProductCreate, ProductOut, StockChange
from ecom_common.auth import AdminOrServiceDep, AdminUserDep
from ecom_common.web import setup_service

SEED_FILE = Path(__file__).with_name("seed_products.json")
log = logging.getLogger("products")


def seed_if_empty() -> None:
    with Session(engine) as session:
        if session.scalar(select(func.count(Product.id))):
            return
        products = [Product(**item) for item in json.loads(SEED_FILE.read_text())]
        session.add_all(products)
        session.commit()
        log.info("seeded catalogue", extra={"products": len(products)})


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    seed_if_empty()
    yield


app = FastAPI(title="Product Service", version="1.0.0", lifespan=lifespan)
setup_service(app, "product-service", engine)


def get_or_404(session: Session, product_id: int) -> Product:
    product = session.get(Product, product_id)
    if product is None:
        raise HTTPException(404, f"Product {product_id} not found")
    return product


@app.get("/products", response_model=list[ProductOut])
def list_products(
    session: SessionDep, category: str | None = None, q: str | None = None
) -> list[Product]:
    query = select(Product).order_by(Product.category, Product.price)
    if category:
        query = query.where(Product.category == category)
    if q:
        query = query.where(Product.name.ilike(f"%{q}%"))
    return list(session.scalars(query))


@app.get("/products/{product_id}", response_model=ProductOut)
def get_product(product_id: int, session: SessionDep) -> Product:
    return get_or_404(session, product_id)


@app.post("/products", status_code=201, response_model=ProductOut)
def create_product(body: ProductCreate, _: AdminUserDep, session: SessionDep) -> Product:
    if session.scalar(select(Product).where(Product.sku == body.sku)):
        raise HTTPException(409, f"SKU {body.sku} already exists")
    product = Product(**body.model_dump())
    session.add(product)
    session.commit()
    session.refresh(product)
    log.info("product created", extra={"product_id": product.id, "sku": product.sku})
    return product


@app.post("/products/{product_id}/reserve", response_model=ProductOut)
def reserve_stock(
    product_id: int, body: StockChange, _: AdminOrServiceDep, session: SessionDep
) -> Product:
    """Move stock from available to reserved. Atomic conditional UPDATE prevents overselling."""
    product = get_or_404(session, product_id)
    result = session.execute(
        update(Product)
        .where(Product.id == product_id, Product.stock >= body.quantity)
        .values(
            stock=Product.stock - body.quantity,
            reserved_stock=Product.reserved_stock + body.quantity,
        )
    )
    if result.rowcount == 0:
        session.rollback()
        session.refresh(product)
        log.warning(
            "insufficient stock",
            extra={
                "product_id": product_id,
                "requested": body.quantity,
                "available": product.stock,
            },
        )
        raise HTTPException(
            409, f"Only {product.stock} of {product.name} left, {body.quantity} requested"
        )
    session.commit()
    session.refresh(product)
    log.info(
        "stock reserved",
        extra={
            "product_id": product_id,
            "quantity": body.quantity,
            "stock": product.stock,
            "reserved_stock": product.reserved_stock,
        },
    )
    return product


@app.post("/products/{product_id}/release", response_model=ProductOut)
def release_stock(
    product_id: int, body: StockChange, _: AdminOrServiceDep, session: SessionDep
) -> Product:
    """Return reserved stock back to available stock."""
    product = get_or_404(session, product_id)
    result = session.execute(
        update(Product)
        .where(Product.id == product_id, Product.reserved_stock >= body.quantity)
        .values(
            stock=Product.stock + body.quantity,
            reserved_stock=Product.reserved_stock - body.quantity,
        )
    )
    if result.rowcount == 0:
        session.rollback()
        session.refresh(product)
        log.warning(
            "insufficient reserved stock",
            extra={
                "product_id": product_id,
                "requested": body.quantity,
                "reserved": product.reserved_stock,
            },
        )
        raise HTTPException(
            409,
            f"Only {product.reserved_stock} of {product.name} reserved, "
            f"{body.quantity} requested to release",
        )
    session.commit()
    session.refresh(product)
    log.info(
        "stock released",
        extra={
            "product_id": product_id,
            "quantity": body.quantity,
            "stock": product.stock,
            "reserved_stock": product.reserved_stock,
        },
    )
    return product
