from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]


def _blank_to_none(v):
    return None if isinstance(v, str) and not v.strip() else v


class Body(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    @field_validator("*", mode="before")
    @classmethod
    def blanks(cls, v):
        return _blank_to_none(v)


class OrganizationIn(Body):
    name: str = Field(min_length=1)
    website: str | None = None
    industry: str | None = None
    notes: str | None = None


class ContactIn(Body):
    name: str = Field(min_length=1)
    email: EmailStr | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int | None = None
    status: Status


class DealIn(Body):
    name: str = Field(min_length=1)
    organization_id: int
    contact_id: int | None = None
    stage: Stage
    value: int = Field(ge=0, le=1_000_000_000_000)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class MoveIn(BaseModel):
    stage: Stage
    position: int = Field(ge=0)


class ActivityIn(Body):
    type: ActivityType
    contact_id: int | None = None
    deal_id: int | None = None
    description: str = Field(min_length=1)
    occurred_at: date
    follow_up_date: date | None = None
    done: bool = False


class DoneIn(BaseModel):
    done: bool
