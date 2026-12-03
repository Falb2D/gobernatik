from django.conf import settings
from django.db import models


class Organization(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=160)
    sector = models.CharField(max_length=120)
    scope = models.TextField()
    context = models.TextField(blank=True)

    class Meta:
        ordering = ("name", "pk")
