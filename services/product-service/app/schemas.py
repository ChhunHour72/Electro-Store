from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _clean_url_image(value: object) -> object:
    if isinstance(value, str):
        cleaned = value.strip()
        return cleaned or None
    return value


class ProductCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=200)
    brand: str = Field(min_length=1, max_length=100)
    category: str = Field(min_length=1, max_length=50)
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(ge=0)
    url_image: str | None = Field(default=None, max_length=500)

    @field_validator("url_image", mode="before")
    @classmethod
    def normalize_url_image(cls, value: object) -> object:
        return _clean_url_image(value)


class ProductUpdate(BaseModel):
    sku: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    brand: str | None = Field(default=None, min_length=1, max_length=100)
    category: str | None = Field(default=None, min_length=1, max_length=50)
    price: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    stock: int | None = Field(default=None, ge=0)
    url_image: str | None = Field(default=None, max_length=500)

    @field_validator("url_image", mode="before")
    @classmethod
    def normalize_url_image(cls, value: object) -> object:
        return _clean_url_image(value)


class ProductOut(ProductCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reserved_stock: int


class StockChange(BaseModel):
    quantity: int = Field(gt=0)
