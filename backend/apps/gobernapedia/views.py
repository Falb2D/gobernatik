"""Vistas públicas de GOBERNAPEDIA (enciclopedia COBIT 2019)."""

from __future__ import annotations

import unicodedata

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.frameworks.cobit2019 import (
    ALIGNMENT_GOALS,
    APPLICATION_GUIDES,
    CAPABILITY_LEVELS,
    DESIGN_FACTORS,
    DOMAINS,
    EG_TO_AG,
    ENTERPRISE_GOALS,
    GLOSSARY_CONCEPTS,
    OBJECTIVES,
    OBJECTIVES_BY_CODE,
    RATING_SCALE,
)


def _norm(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text.lower())
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


class GobernapediaOverviewView(APIView):
    """Resumen maestro del catálogo COBIT 2019 para GOBERNAPEDIA y el resto de la app."""

    authentication_classes = ()
    permission_classes = (AllowAny,)

    def get(self, request):
        domain = (request.query_params.get("domain") or "").strip().upper()
        query = _norm((request.query_params.get("q") or "").strip())

        filtered_objectives = []
        for obj in OBJECTIVES:
            if domain and obj["domain"] != domain:
                continue
            if query:
                haystack = _norm(
                    " ".join(
                        [
                            obj["code"],
                            obj["name"],
                            obj["purpose"],
                            obj["description"],
                            " ".join(p["name"] for p in obj["practices"]),
                        ]
                    )
                )
                if query not in haystack:
                    continue
            filtered_objectives.append(obj)

        filtered_concepts = [
            c
            for c in GLOSSARY_CONCEPTS
            if not query or query in _norm(f"{c['term']} {c['category']} {c['definition']}")
        ]

        return Response(
            {
                "framework": "COBIT 2019",
                "total_objectives": len(OBJECTIVES),
                "domains": DOMAINS,
                "capability_levels": CAPABILITY_LEVELS,
                "rating_scale": RATING_SCALE,
                "enterprise_goals": [
                    {**eg, "mapped_alignment_goals": EG_TO_AG.get(eg["code"], [])}
                    for eg in ENTERPRISE_GOALS
                ],
                "alignment_goals": ALIGNMENT_GOALS,
                "design_factors_schema": DESIGN_FACTORS,
                "objectives": filtered_objectives,
                "concepts": filtered_concepts,
                "guides": APPLICATION_GUIDES,
            }
        )


class GobernapediaObjectiveDetailView(APIView):
    """Ficha técnica completa de un objetivo COBIT 2019."""

    authentication_classes = ()
    permission_classes = (AllowAny,)

    def get(self, request, code: str):
        obj = OBJECTIVES_BY_CODE.get(code.upper())
        if not obj:
            return Response(
                {"detail": f"Objetivo COBIT '{code}' no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )

        ag_map = {ag["code"]: ag for ag in ALIGNMENT_GOALS}
        eg_map = {eg["code"]: eg for eg in ENTERPRISE_GOALS}
        related_ags = [ag_map[c] for c in obj["alignment_goals"] if c in ag_map]
        related_egs = [
            eg_map[eg_code]
            for eg_code, ags in EG_TO_AG.items()
            if any(ag in obj["alignment_goals"] for ag in ags)
        ]

        return Response(
            {
                **obj,
                "domain_info": next((d for d in DOMAINS if d["code"] == obj["domain"]), None),
                "related_alignment_goals": related_ags,
                "related_enterprise_goals": related_egs,
                "capability_levels": CAPABILITY_LEVELS,
            }
        )
