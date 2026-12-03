from unittest.mock import MagicMock, patch

from django.db import OperationalError
from django.urls import reverse


def test_health_reports_available_database(client):
    cursor = MagicMock()
    with patch("config.views.connection.cursor", return_value=cursor):
        response = client.get(reverse("health"))

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    cursor.__enter__.return_value.execute.assert_called_once_with("SELECT 1")


def test_health_reports_unavailable_database(client):
    with patch("config.views.connection.cursor", side_effect=OperationalError):
        response = client.get(reverse("health"))

    assert response.status_code == 503
    assert response.json() == {"status": "unavailable"}
