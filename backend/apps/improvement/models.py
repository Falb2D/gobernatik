from django.db import models


class ImprovementAction(models.Model):
    PRIORITY_CRITICAL = "critical"
    PRIORITY_HIGH = "high"
    PRIORITY_MEDIUM = "medium"
    PRIORITY_LOW = "low"
    PRIORITY_CHOICES = (
        (PRIORITY_CRITICAL, "Crítica"),
        (PRIORITY_HIGH, "Alta"),
        (PRIORITY_MEDIUM, "Media"),
        (PRIORITY_LOW, "Baja"),
    )

    STATUS_PENDING = "pending"
    STATUS_IN_PROGRESS = "in_progress"
    STATUS_COMPLETED = "completed"
    STATUS_CHOICES = (
        (STATUS_PENDING, "Pendiente"),
        (STATUS_IN_PROGRESS, "En curso"),
        (STATUS_COMPLETED, "Completada"),
    )

    assessment = models.ForeignKey(
        "assessments.Assessment",
        on_delete=models.CASCADE,
        related_name="improvement_actions",
    )
    objective_code = models.CharField(max_length=10)
    finding_title = models.CharField(max_length=220)
    finding_detail = models.TextField(blank=True, default="")
    action_title = models.CharField(max_length=220)
    action_description = models.TextField(blank=True, default="")
    priority = models.CharField(max_length=16, choices=PRIORITY_CHOICES, default=PRIORITY_HIGH)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    responsible = models.CharField(max_length=140, blank=True, default="")
    due_date = models.DateField(null=True, blank=True)
    progress = models.PositiveSmallIntegerField(default=0)
    gap_at_creation = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("due_date", "-created_at", "-pk")
