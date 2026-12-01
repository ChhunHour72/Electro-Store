from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from ecom_common.db import UtcDatetime


class OrderItemIn(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=20)


class OrderCreate(BaseModel):
    user_id: int = Field(gt=0)
    items: list[OrderItemIn] = Field(min_length=1, max_length=20)

    @field_validator("items")
    @classmethod
    def one_line_per_product(cls, items: list[OrderItemIn]) -> list[OrderItemIn]:
        ids = [item.product_id for item in items]
        if len(ids) != len(set(ids)):
            raise ValueError("Each product may appear only once per order")
        return items


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: int
    product_name: str
    unit_price: Decimal
    quantity: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    status: str
    total: Decimal
    created_at: UtcDatetime
    items: list[OrderItemOut]
