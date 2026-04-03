from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator
from app.core.trade_taxonomy import SETUP_OPTIONS, TAG_OPTIONS


class TradeBase(BaseModel):
    symbol: str = Field(min_length=1, max_length=20)
    side: Literal["long", "short"]
    status: Literal["open", "closed"]
    entry_date: date
    exit_date: date | None = None
    entry_price: Decimal = Field(gt=0)
    exit_price: Decimal | None = Field(default=None, gt=0)
    quantity: Decimal = Field(gt=0)
    fees: Decimal = Field(default=Decimal("0"), ge=0)
    setup: str | None = Field(default=None, max_length=100)
    tags: list[str] = Field(default_factory=list, max_length=10)
    notes: str | None = None

    @model_validator(mode="after")
    def validate_closed_trade_fields(self):
        self.symbol = self.symbol.upper().strip()
        if self.setup:
            normalized_setup = self.setup.strip().lower().replace(" ", "_")
            if normalized_setup not in SETUP_OPTIONS:
                raise ValueError(f"setup must be one of: {', '.join(SETUP_OPTIONS)}")
            self.setup = normalized_setup
        cleaned_tags: list[str] = []
        seen_tags: set[str] = set()
        for tag in self.tags:
            normalized_tag = tag.strip().lower().replace(" ", "_")
            if not normalized_tag:
                continue
            if normalized_tag not in TAG_OPTIONS:
                raise ValueError(f"tag must be one of: {', '.join(TAG_OPTIONS)}")
            if normalized_tag not in seen_tags:
                seen_tags.add(normalized_tag)
                cleaned_tags.append(normalized_tag)
        self.tags = cleaned_tags
        if self.status == "closed" and (self.exit_date is None or self.exit_price is None):
            raise ValueError("Closed trades require exit_date and exit_price")
        if self.status == "open":
            self.exit_date = None
            self.exit_price = None
        if self.exit_date and self.exit_date < self.entry_date:
            raise ValueError("exit_date must be on or after entry_date")
        return self


class TradeCreate(TradeBase):
    pass


class TradeUpdate(BaseModel):
    symbol: str | None = Field(default=None, min_length=1, max_length=20)
    side: Literal["long", "short"] | None = None
    status: Literal["open", "closed"] | None = None
    entry_date: date | None = None
    exit_date: date | None = None
    entry_price: Decimal | None = Field(default=None, gt=0)
    exit_price: Decimal | None = Field(default=None, gt=0)
    quantity: Decimal | None = Field(default=None, gt=0)
    fees: Decimal | None = Field(default=None, ge=0)
    setup: str | None = Field(default=None, max_length=100)
    tags: list[str] | None = Field(default=None, max_length=10)
    notes: str | None = None

    @model_validator(mode="after")
    def validate_taxonomy_fields(self):
        if self.symbol:
            self.symbol = self.symbol.upper().strip()
        if self.setup is not None:
            normalized_setup = self.setup.strip().lower().replace(" ", "_")
            if normalized_setup not in SETUP_OPTIONS:
                raise ValueError(f"setup must be one of: {', '.join(SETUP_OPTIONS)}")
            self.setup = normalized_setup
        if self.tags is not None:
            cleaned_tags: list[str] = []
            seen_tags: set[str] = set()
            for tag in self.tags:
                normalized_tag = tag.strip().lower().replace(" ", "_")
                if not normalized_tag:
                    continue
                if normalized_tag not in TAG_OPTIONS:
                    raise ValueError(f"tag must be one of: {', '.join(TAG_OPTIONS)}")
                if normalized_tag not in seen_tags:
                    seen_tags.add(normalized_tag)
                    cleaned_tags.append(normalized_tag)
            self.tags = cleaned_tags
        return self


class TradeRead(TradeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime


class TradeListResponse(BaseModel):
    items: list[TradeRead]
    total: int
    limit: int
    offset: int


class TradeFilterParams(BaseModel):
    symbol: str | None = None
    status: Literal["open", "closed"] | None = None
    side: Literal["long", "short"] | None = None
    start_date: date | None = None
    end_date: date | None = None
    limit: int = 20
    offset: int = 0

    @model_validator(mode="after")
    def normalize_filters(self):
        if self.symbol is not None:
            cleaned_symbol = self.symbol.strip().upper()
            self.symbol = cleaned_symbol or None
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self
