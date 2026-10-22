"""Тесты раздела «Управление доступами»: справочник ролей и прав."""

from __future__ import annotations

import uuid

from app.main import app
from fastapi.testclient import TestClient

from tests import helpers

client = TestClient(app)


def _role_id(token: str, code: str) -> str:
    roles = client.get("/api/v1/admin/access/roles", headers=helpers.auth(token))
    assert roles.status_code == 200, roles.text
    return next(r["id"] for r in roles.json() if r["code"] == code)


def test_superadmin_lists_roles_and_permissions() -> None:
    sa = helpers.superadmin_token(client)

    roles = client.get("/api/v1/admin/access/roles", headers=helpers.auth(sa))
    assert roles.status_code == 200, roles.text
    assert {"superadmin", "owner", "admin", "user"} <= {r["code"] for r in roles.json()}

    perms = client.get("/api/v1/admin/access/permissions", headers=helpers.auth(sa))
    assert perms.status_code == 200, perms.text
    codes = {p["code"] for p in perms.json()}
    assert {"resource.view", "resource.edit"} <= codes
    assert not any(c.startswith("mail.") or c.startswith("admin.") for c in codes)


def test_update_role_rights_normalizes_edit_implies_view() -> None:
    sa = helpers.superadmin_token(client)
    role_id = _role_id(sa, "admin")

    response = client.patch(
        f"/api/v1/admin/access/roles/{role_id}",
        json={"can_view": False, "can_edit": True},
        headers=helpers.auth(sa),
    )
    assert response.status_code == 200, response.text
    assert response.json()["can_view"] is True
    assert response.json()["can_edit"] is True

    restore = client.patch(
        f"/api/v1/admin/access/roles/{role_id}",
        json={"can_view": True, "can_edit": True},
        headers=helpers.auth(sa),
    )
    assert restore.status_code == 200, restore.text


def test_superadmin_role_rights_are_protected() -> None:
    sa = helpers.superadmin_token(client)
    role_id = _role_id(sa, "superadmin")

    response = client.patch(
        f"/api/v1/admin/access/roles/{role_id}",
        json={"can_view": False, "can_edit": False},
        headers=helpers.auth(sa),
    )
    assert response.status_code == 400, response.text
    assert response.json()["code"] == "protected_role"


def test_update_missing_role_returns_404() -> None:
    sa = helpers.superadmin_token(client)
    response = client.patch(
        f"/api/v1/admin/access/roles/{uuid.uuid4()}",
        json={"can_view": True, "can_edit": False},
        headers=helpers.auth(sa),
    )
    assert response.status_code == 404
    assert response.json()["code"] == "role_not_found"


def test_access_requires_superadmin() -> None:
    helpers.register(client, "access-user@test.local", "Access User")
    user = helpers.login(client, "access-user@test.local")

    denied = client.get("/api/v1/admin/access/roles", headers=helpers.auth(user))
    assert denied.status_code == 403

    anon = client.get("/api/v1/admin/access/permissions")
    assert anon.status_code == 401
