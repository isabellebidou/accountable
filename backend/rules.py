import os
from datetime import date

STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
OPEN_STAGES = STAGES[:4]
PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}


def today() -> date:
    fixed = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(fixed) if fixed else date.today()


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return is_open(stage) and close_date is not None and close_date < today


def needs_contact(contact_id: int | None) -> bool:
    return contact_id is None


def stage_change_text(old: str, new: str) -> str:
    return f"Moved from {old} to {new}"


def apply_stage(
    old_stage: str | None,
    new_stage: str,
    probability: int | None,
    close_date: date | None,
    today: date,
) -> tuple[int, date | None]:
    """Return the probability and close date a deal should have after it is saved.

    A new stage brings its usual probability. Won and Lost set the close date to today.
    A probability set by hand survives while the stage stays the same.
    """
    changed = (
        old_stage is not None and old_stage != new_stage
    )  # None means the deal is being created
    if changed or probability is None:
        probability = PROBABILITY[new_stage]
    if not is_open(new_stage) and (changed or close_date is None):
        close_date = today
    return probability, close_date


def is_overdue(follow_up_date: date | None, done: bool, today: date) -> bool:
    """A follow-up is overdue when it is not done and its date is before today."""
    return follow_up_date is not None and not done and follow_up_date < today
