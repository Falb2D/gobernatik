from django.db import models

from apps.frameworks.cobit2019 import default_design_factors


class DesignProfile(models.Model):
    organization = models.OneToOneField(
        "organizations.Organization",
        on_delete=models.CASCADE,
        related_name="design_profile",
    )
    design_factors = models.JSONField(default=default_design_factors)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("organization_id",)
