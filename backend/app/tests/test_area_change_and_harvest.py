import pytest

def validate_area_balance(previous_area: float, proposed_active: float, reported_failed: float) -> bool:
    """Verifies area balance conservation rule."""
    if proposed_active < 0 or reported_failed < 0:
        return False
    return abs((proposed_active + reported_failed) - previous_area) <= 0.01

def test_area_conservation_success():
    # 5.0 acres previous: 3.5 active + 1.5 failed = 5.0
    assert validate_area_balance(5.0, 3.5, 1.5) is True

def test_area_conservation_failure():
    # 5.0 acres previous: 4.0 active + 2.0 failed = 6.0 != 5.0
    assert validate_area_balance(5.0, 4.0, 2.0) is False

def test_negative_area_rejected():
    assert validate_area_balance(5.0, 6.0, -1.0) is False

