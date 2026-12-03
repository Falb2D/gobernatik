from django.core.management.base import BaseCommand

from apps.accounts.demo_seed import DEMO_USERNAME, ensure_demo_dataset


class Command(BaseCommand):
    help = "Carga de forma idempotente el caso empresarial demo Financiera Amazónica S.A."

    def handle(self, *args, **options):
        _user, org, assessment = ensure_demo_dataset()
        self.stdout.write(
            self.style.SUCCESS(
                f"Demo lista -> Usuario: {DEMO_USERNAME} | Organización: {org.name} | "
                f"Evaluación #{assessment.id}: {assessment.title}"
            )
        )
