from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import generics, serializers

from .models import Organization


class OrganizationSerializer(serializers.ModelSerializer):
    scope = serializers.CharField(max_length=4000, label="Alcance de TI")
    context = serializers.CharField(
        max_length=4000, required=False, allow_blank=True, label="Contexto"
    )

    class Meta:
        model = Organization
        fields = ("id", "name", "sector", "scope", "context")


class OwnedOrganizationView:
    serializer_class = OrganizationSerializer

    def get_queryset(self):
        return Organization.objects.filter(owner=self.request.user)


@method_decorator(never_cache, name="dispatch")
class OrganizationListView(OwnedOrganizationView, generics.ListCreateAPIView):
    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


@method_decorator(never_cache, name="dispatch")
class OrganizationDetailView(OwnedOrganizationView, generics.RetrieveUpdateAPIView):
    pass
