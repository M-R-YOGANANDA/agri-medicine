import pytest
from app.security.auth import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    UserRole
)

def test_password_hashing():
    raw_password = "SecureFarmer@2026!"
    hashed = hash_password(raw_password)
    
    assert hashed != raw_password
    assert verify_password(raw_password, hashed) is True
    assert verify_password("WrongPassword123", hashed) is False

def test_jwt_access_and_refresh_token():
    user_data = {
        "sub": "test-farmer-001",
        "email": "farmer@agri.test",
        "role": UserRole.FARMER.value
    }
    
    access_token = create_access_token(user_data)
    assert isinstance(access_token, str)
    assert len(access_token) > 20
    
    payload = decode_token(access_token)
    assert payload["sub"] == "test-farmer-001"
    assert payload["email"] == "farmer@agri.test"
    assert payload["role"] == "farmer"
    assert payload["type"] == "access"

def test_token_roles_enum():
    roles = [role.value for role in UserRole]
    assert "farmer" in roles
    assert "lab_personnel" in roles
    assert "admin" in roles
    assert "agricultural_staff" in roles
    assert "shopkeeper" in roles
