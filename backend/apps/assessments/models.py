from django.db import models


class Assessment(models.Model):
    STATUS_DRAFT = "draft"
    STATUS_IN_PROGRESS = "in_progress"
    STATUS_COMPLETED = "completed"
    STATUS_CHOICES = (
        (STATUS_DRAFT, "Borrador"),
        (STATUS_IN_PROGRESS, "En progreso"),
        (STATUS_COMPLETED, "Completada"),
    )

    organization = models.ForeignKey(
        "organizations.Organization", on_delete=models.CASCADE, related_name="assessments"
    )
    title = models.CharField(max_length=160)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_DRAFT)
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-pk")


class ObjectiveEvaluation(models.Model):
    assessment = models.ForeignKey(
        Assessment, on_delete=models.CASCADE, related_name="objective_evaluations"
    )
    objective_code = models.CharField(max_length=10)
    in_scope = models.BooleanField(default=True)
    priority_score = models.IntegerField(default=0)
    target_level = models.PositiveSmallIntegerField(default=3)
    current_level = models.FloatField(default=0.0)
    practice_ratings = models.JSONField(default=dict)
    auditor_notes = models.TextField(blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("assessment", "objective_code")
        ordering = ("-priority_score", "objective_code")
