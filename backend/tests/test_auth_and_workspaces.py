# Authentication and workspace ownership regression tests.


def register(client, email):
    # Create a test user and return its bearer header.
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "password123", "full_name": "Test Student"},
    )
    assert response.status_code == 201
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_authentication_flow(client):
    # Verify registration, login, current-user lookup, and invalid credentials.
    headers = register(client, "auth@example.com")
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json()["email"] == "auth@example.com"
    assert client.post(
        "/api/auth/login",
        json={"email": "auth@example.com", "password": "wrong-password"},
    ).status_code == 401


def test_workspace_isolation(client):
    # Verify that users cannot view another user's workspace.
    owner_headers = register(client, "owner@example.com")
    other_headers = register(client, "other@example.com")
    workspace = client.post(
        "/api/workspaces",
        headers=owner_headers,
        json={"name": "Private Notes", "description": "Owner only"},
    ).json()
    assert client.get(f"/api/workspaces/{workspace['id']}", headers=other_headers).status_code == 404
