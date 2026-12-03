import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

PASSWORD = "test-Arbol40.Pabellon"
PROFILE = {
    "name": "Organización de prueba",
    "sector": "Servicios",
    "scope": "Mesa de ayuda y gestión de activos",
    "context": "Cobertura de la sede principal",
}


@pytest.mark.django_db
def test_session_requires_csrf_and_rotates_token():
    client = APIClient(enforce_csrf_checks=True)
    register = reverse("registration")
    session = reverse("session")
    credentials = {"username": "analista", "password1": PASSWORD, "password2": PASSWORD}

    assert client.post(register, credentials, format="json").status_code == 403
    token = client.get(session).json()["csrfToken"]
    weak = client.post(
        register,
        {**credentials, "password1": "12345678", "password2": "12345678"},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert weak.status_code == 400
    created = client.post(register, credentials, format="json", HTTP_X_CSRFTOKEN=token)
    assert created.status_code == 201
    assert created.json()["user"]["username"] == "analista"
    assert "no-store" in created.headers["Cache-Control"]
    assert get_user_model().objects.get(username="analista").check_password(PASSWORD)
    assert client.get(session).json()["user"] == created.json()["user"]
    assert (
        client.post(
            reverse("organizations"), PROFILE, format="json", HTTP_X_CSRFTOKEN=token
        ).status_code
        == 403
    )

    exited = client.delete(session, HTTP_X_CSRFTOKEN=created.json()["csrfToken"])
    assert exited.status_code == 200
    assert exited.json()["user"] is None
    sign_in = client.post(
        session,
        {"username": "analista", "password": PASSWORD},
        format="json",
        HTTP_X_CSRFTOKEN=exited.json()["csrfToken"],
    )
    assert sign_in.status_code == 200
    assert sign_in.json()["user"] == created.json()["user"]


@pytest.mark.django_db
def test_characterization_and_draft_persist_per_owner():
    client = APIClient(enforce_csrf_checks=True)
    organizations = reverse("organizations")
    assert client.get(organizations).status_code == 403

    owner = get_user_model().objects.create_user("owner")
    other = get_user_model().objects.create_user("other")
    client.force_login(owner)
    token = client.get(reverse("session")).json()["csrfToken"]
    headers = {"HTTP_X_CSRFTOKEN": token}
    created = client.post(organizations, {**PROFILE, "owner": other.pk}, format="json", **headers)
    assert created.status_code == 201
    organization_id = created.json()["id"]
    detail = reverse("organization", args=[organization_id])
    drafts = reverse("assessments", args=[organization_id])

    invalid = client.put(detail, {**PROFILE, "scope": " "}, format="json", **headers)
    assert invalid.status_code == 400
    updated = client.put(detail, {**PROFILE, "sector": "Educación"}, format="json", **headers)
    assert updated.status_code == 200
    assert client.get(detail).json()["sector"] == "Educación"
    assert client.get(organizations).json() == [updated.json()]
    assert client.get(drafts).json() == []
    draft = client.post(drafts, {"title": "Evaluación inicial"}, format="json", **headers)
    assert draft.status_code == 201
    assert client.get(drafts).json() == [draft.json()]

    client.force_login(other)
    headers = {"HTTP_X_CSRFTOKEN": client.get(reverse("session")).json()["csrfToken"]}
    assert client.get(organizations).json() == []
    assert client.get(detail).status_code == 404
    assert client.put(detail, PROFILE, format="json", **headers).status_code == 404
    assert client.get(drafts).status_code == 404
    assert (
        client.post(drafts, {"title": "Fuera del alcance"}, format="json", **headers).status_code
        == 404
    )
