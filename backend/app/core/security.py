"""Argon2id password hashing and token hashing helpers."""

import hashlib

import argon2
from argon2 import PasswordHasher

ph = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)


def hash_password(password: str) -> str:
    return ph.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return ph.verify(password_hash, password)
    except argon2.exceptions.VerificationError:
        return False
    except argon2.exceptions.InvalidHashError:
        return False


def hash_token(token: str) -> str:
    """Return a stable SHA-256 hex digest for storing refresh tokens safely."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
