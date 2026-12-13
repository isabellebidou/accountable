from datetime import date, timedelta

import pytest

from backend import rules

TODAY = date(2027, 1, 15)


@pytest.mark.parametrize(
    "stage,expected",
    [
        ("New", 10),
        ("Qualified", 25),
        ("Proposal", 50),
        ("Negotiation", 75),
        ("Won", 100),
        ("Lost", 0),
    ],
)
def test_probability_per_stage(stage, expected):
    assert rules.PROBABILITY[stage] == expected
    assert rules.apply_stage(None, stage, None, None, TODAY)[0] == expected


def test_open_stages():
    assert [rules.is_open(s) for s in rules.STAGES] == [
        True,
        True,
        True,
        True,
        False,
        False,
    ]


def test_late():
    yesterday, tomorrow = TODAY - timedelta(days=1), TODAY + timedelta(days=1)
    assert rules.is_late("New", yesterday, TODAY)
    assert not rules.is_late("New", TODAY, TODAY)
    assert not rules.is_late("New", tomorrow, TODAY)
    assert not rules.is_late("New", None, TODAY)
    assert not rules.is_late("Won", yesterday, TODAY)
    assert not rules.is_late("Lost", yesterday, TODAY)


def test_needs_contact():
    assert rules.needs_contact(None)
    assert not rules.needs_contact(3)


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_close_date_is_today_when_stage_becomes_closed(stage):
    _, close = rules.apply_stage("Proposal", stage, None, date(2027, 6, 1), TODAY)
    assert close == TODAY


def test_close_date_kept_when_moving_to_open_stage():
    old = date(2027, 1, 10)
    assert rules.apply_stage("Won", "Negotiation", None, old, TODAY)[1] == old


def test_hand_set_probability_survives_same_stage_and_resets_on_change():
    assert rules.apply_stage("Proposal", "Proposal", 60, None, TODAY)[0] == 60
    assert rules.apply_stage("Proposal", "Negotiation", 60, None, TODAY)[0] == 75


def test_stage_change_text():
    assert (
        rules.stage_change_text("Proposal", "Negotiation")
        == "Moved from Proposal to Negotiation"
    )


def test_overdue_follow_up():
    yesterday, tomorrow = TODAY - timedelta(days=1), TODAY + timedelta(days=1)
    assert rules.is_overdue(yesterday, False, TODAY)
    assert not rules.is_overdue(TODAY, False, TODAY)
    assert not rules.is_overdue(tomorrow, False, TODAY)
    assert not rules.is_overdue(yesterday, True, TODAY)
    assert not rules.is_overdue(None, False, TODAY)
