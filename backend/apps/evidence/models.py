from django.db import models


class Evidence(models.Model):
    TYPE_DOCUMENT = "document"
    TYPE_POLICY = "policy"
    TYPE_RECORD = "record"
    TYPE_INTERVIEW = "interview"
    TYPE_SYSTEM_LOG = "system_log"
    TYPE_LINK = "link"
    TYPE_CHOICES = (
        (TYPE_DOCUMENT, "Documento / Informe"),
        (TYPE_POLICY, "Política / Procedimiento"),
        (TYPE_RECORD, "Registro / Acta"),
        (TYPE_INTERVIEW, "Entrevista"),
        (TYPE_SYSTEM_LOG, "Bitácora / Log de sistema"),
        (TYPE_LINK, "Enlace / Repositorio"),
    )

    assessment = models.ForeignKey(
        "assessments.Assessment", on_delete=models.CASCADE, related_name="evidences"
    )
    objective_code = models.CharField(max_length=10)
    title = models.CharField(max_length=200)
    evidence_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default=TYPE_DOCUMENT)
    reference_url = models.CharField(max_length=500, blank=True, default="")
    file = models.FileField(upload_to="assessment_evidences/%Y/%m/", blank=True, null=True)
    original_filename = models.CharField(max_length=255, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-pk")
