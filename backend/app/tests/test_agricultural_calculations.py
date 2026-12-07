import pytest
from datetime import datetime, date, timedelta

def calculate_approved_dosage(active_area: float, recommended_rate_per_unit: float) -> float:
    """Calculates approved chemical dosage strictly based on active cultivated area."""
    if active_area <= 0:
        raise ValueError("Active cultivated area must be positive")
    if recommended_rate_per_unit <= 0:
        raise ValueError("Recommended label rate must be positive")
    return round(active_area * recommended_rate_per_unit, 4)

def check_dosage_limit(proposed_quantity: float, active_area: float, max_label_rate: float) -> bool:
    """Checks if proposed quantity exceeds the maximum allowable CIB&RC rate."""
    max_allowable = active_area * max_label_rate
    return proposed_quantity <= max_allowable

def check_pre_harvest_interval(application_date_str: str, phi_days: int, planned_harvest_str: str) -> bool:
    """
    Returns True if planned harvest date complies with Pre-Harvest Interval (PHI).
    Returns False if planned harvest date is before the safe harvest date.
    """
    app_date = datetime.strptime(application_date_str, "%Y-%m-%d").date()
    harvest_date = datetime.strptime(planned_harvest_str, "%Y-%m-%d").date()
    earliest_safe_date = app_date + timedelta(days=phi_days)
    return harvest_date >= earliest_safe_date

def test_dosage_calculation_on_active_area():
    # 2.5 acres, 250 ml/acre
    dosage = calculate_approved_dosage(2.5, 250.0)
    assert dosage == 625.0

    # Negative or 0 active area must raise error
    with pytest.raises(ValueError):
        calculate_approved_dosage(0, 100.0)

def test_dosage_limit_validation():
    active_area = 2.0  # 2 acres
    label_max_rate = 200.0  # 200 ml / acre -> max 400 ml
    
    assert check_dosage_limit(350.0, active_area, label_max_rate) is True
    assert check_dosage_limit(400.0, active_area, label_max_rate) is True
    assert check_dosage_limit(450.0, active_area, label_max_rate) is False  # Excess

def test_phi_safe_harvest():
    # Application on 2026-04-01 with 15-day PHI -> Earliest safe harvest is 2026-04-16
    app_date = "2026-04-01"
    phi_days = 15
    
    assert check_pre_harvest_interval(app_date, phi_days, "2026-04-16") is True
    assert check_pre_harvest_interval(app_date, phi_days, "2026-04-20") is True
    # Violation: harvest on 2026-04-10 is within the 15-day restriction
    assert check_pre_harvest_interval(app_date, phi_days, "2026-04-10") is False

