import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_gobernapedia_public_catalog_has_40_objectives_and_search():
    client = APIClient()
    resp = client.get(reverse("gobernapedia-overview"))
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_objectives"] == 40
    assert len(body["objectives"]) == 40
    assert len(body["domains"]) == 5
    assert len(body["enterprise_goals"]) == 13
    assert len(body["alignment_goals"]) == 13
    assert len(body["design_factors_schema"]) == 10
    assert len(body["concepts"]) >= 10
    assert len(body["guides"]) >= 4

    filtered = client.get(reverse("gobernapedia-overview"), {"domain": "DSS", "q": "continuidad"})
    assert filtered.status_code == 200
    assert any(obj["code"] == "DSS04" for obj in filtered.json()["objectives"])

    detail = client.get(reverse("gobernapedia-objective", args=["bai06"]))
    assert detail.status_code == 200
    assert detail.json()["code"] == "BAI06"
    assert len(detail.json()["practices"]) == 4


@pytest.mark.django_db
def test_demo_access_and_full_cobit_workflow_including_docx_and_pdf():
    client = APIClient(enforce_csrf_checks=True)
    token = client.get(reverse("session")).json()["csrfToken"]

    demo = client.post(reverse("demo-access"), {}, format="json", HTTP_X_CSRFTOKEN=token)
    assert demo.status_code == 200
    payload = demo.json()
    assert payload["user"]["username"] == "demo_financiera"
    csrf = payload["csrfToken"]
    headers = {"HTTP_X_CSRFTOKEN": csrf}

    org_id = payload["demo"]["organization_id"]
    assessment_id = payload["demo"]["assessment_id"]
    assert payload["demo"]["organization_name"] == "Financiera Amazónica S.A."

    # 1. Dashboard summary
    dash = client.get(reverse("dashboard"))
    assert dash.status_code == 200
    assert dash.json()["organizations_count"] >= 1
    assert dash.json()["active_assessment"]["kpis"]["in_scope_count"] >= 15

    # 2. Design factors + Goal cascade update
    df_url = reverse("organization-design-factors", args=[org_id])
    df_get = client.get(df_url)
    assert df_get.status_code == 200
    assert len(df_get.json()["prioritized_objectives"]) == 40

    updated_factors = df_get.json()["design_factors"]
    updated_factors["DF5"] = "high"
    df_put = client.put(df_url, {"design_factors": updated_factors}, format="json", **headers)
    assert df_put.status_code == 200
    assert len(df_put.json()["cascade"]["alignment_goals"]) == 13

    # 3. Objective practice evaluation update
    eval_url = reverse("assessment-objective-update", args=[assessment_id, "BAI06"])
    upd = client.put(
        eval_url,
        {
            "in_scope": True,
            "target_level": 4,
            "practice_ratings": {
                "BAI06.01": {"rating": "L", "level": 3, "notes": "CAB activo"},
                "BAI06.02": {"rating": "P", "level": 2, "notes": "Emergencias parciales"},
                "BAI06.03": {"rating": "L", "level": 3, "notes": ""},
                "BAI06.04": {"rating": "P", "level": 2, "notes": ""},
            },
            "auditor_notes": "Avance verificado en auditoría de seguimiento.",
        },
        format="json",
        **headers,
    )
    assert upd.status_code == 200
    bai06 = next(o for o in upd.json()["objectives"] if o["objective_code"] == "BAI06")
    assert 1.5 <= bai06["current_level"] <= 3.0

    # 4. Evidence upload & download
    ev_url = reverse("assessment-evidences", args=[assessment_id])
    sample = SimpleUploadedFile("acta-cab.txt", b"Acta de prueba CAB COBIT 2019", content_type="text/plain")
    ev_created = client.post(
        ev_url,
        {
            "objective_code": "BAI06",
            "title": "Acta de Comité CAB Noviembre 2026",
            "evidence_type": "record",
            "notes": "Evidencia verificada en vivo.",
            "file": sample,
        },
        format="multipart",
        **headers,
    )
    assert ev_created.status_code == 201
    ev_id = ev_created.json()["id"]
    assert ev_created.json()["has_file"] is True
    dl = client.get(reverse("evidence-download", args=[ev_id]))
    assert dl.status_code == 200
    assert client.delete(reverse("evidence-detail", args=[ev_id]), **headers).status_code == 204

    # 5. Improvement Plan auto-generation + update
    gen = client.post(reverse("assessment-actions-generate", args=[assessment_id]), {}, format="json", **headers)
    assert gen.status_code in (200, 201)
    actions = gen.json()["actions"]
    assert len(actions) >= 8

    # 6. Report Summary + Word (.docx) + PDF (.pdf)
    summary = client.get(reverse("assessment-report-summary", args=[assessment_id]))
    assert summary.status_code == 200
    assert summary.json()["organization"]["name"] == "Financiera Amazónica S.A."

    docx_resp = client.get(reverse("assessment-export-docx", args=[assessment_id]))
    assert docx_resp.status_code == 200
    assert docx_resp.content[:2] == b"PK"  # ZIP/DOCX magic header

    pdf_resp = client.get(reverse("assessment-export-pdf", args=[assessment_id]))
    assert pdf_resp.status_code == 200
    assert pdf_resp.content[:5] == b"%PDF-"
