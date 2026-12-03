"""Cálculos COBIT 2019 para evaluaciones, capacidad, brechas y madurez por dominio."""

from __future__ import annotations

from typing import Any

from apps.frameworks.cobit2019 import (
    DOMAINS,
    OBJECTIVES,
    OBJECTIVES_BY_CODE,
    compute_cobit_prioritization,
    default_design_factors,
)

from .models import Assessment, ObjectiveEvaluation

RATING_WEIGHTS = {"N": 0.0, "P": 0.35, "L": 0.72, "F": 1.0}


def compute_current_level_from_practices(
    objective_code: str,
    practice_ratings: dict[str, Any],
    explicit_level: float | None = None,
) -> float:
    """Calcula el nivel de capacidad actual (0.0 a 5.0) desde las valoraciones de prácticas."""
    obj = OBJECTIVES_BY_CODE.get(objective_code.upper())
    if not obj:
        return round(float(explicit_level or 0.0), 2)

    practices = obj["practices"]
    if not practice_ratings or not isinstance(practice_ratings, dict):
        if explicit_level is not None:
            return round(max(0.0, min(5.0, float(explicit_level))), 2)
        return 0.0

    scored_levels: list[float] = []
    for practice in practices:
        p_code = practice["code"]
        entry = practice_ratings.get(p_code)
        if not isinstance(entry, dict):
            continue
        rating = str(entry.get("rating", "N")).upper()
        weight = RATING_WEIGHTS.get(rating, 0.0)
        raw_level = entry.get("level")
        if raw_level is not None and raw_level != "":
            lvl = max(0.0, min(5.0, float(raw_level)))
            # Modulación COBIT: si la práctica es 'N', su nivel efectivo no supera 0.5;
            # si es 'P', modula proporcionalmente; 'L' y 'F' consolidan el nivel reportado.
            if rating == "N":
                effective = min(lvl, 0.5)
            elif rating == "P":
                effective = round(lvl * 0.65, 2)
            elif rating == "L":
                effective = round(lvl * 0.9, 2)
            else:
                effective = lvl
            scored_levels.append(effective)
        else:
            # Si solo se indica N/P/L/F sin nivel numérico, proyectar sobre escala 0..4
            scored_levels.append(round(weight * 4.0, 2))

    if not scored_levels:
        if explicit_level is not None:
            return round(max(0.0, min(5.0, float(explicit_level))), 2)
        return 0.0

    avg = sum(scored_levels) / len(scored_levels)
    return round(max(0.0, min(5.0, avg)), 2)


def ensure_assessment_objectives(
    assessment: Assessment,
    selected_codes: list[str] | None = None,
    replace_scope: bool = False,
) -> list[ObjectiveEvaluation]:
    """Inicializa o sincroniza los objetivos de una evaluación desde los Factores de Diseño."""
    profile = getattr(assessment.organization, "design_profile", None)
    raw_factors = profile.design_factors if profile else default_design_factors()
    prioritization = compute_cobit_prioritization(raw_factors)
    prio_map = {item["code"]: item for item in prioritization["prioritized_objectives"]}
    recommended = set(prioritization["recommended_scope"])

    existing = {ev.objective_code: ev for ev in assessment.objective_evaluations.all()}
    target_set = {c.upper() for c in selected_codes} if selected_codes is not None else recommended

    created_or_updated: list[ObjectiveEvaluation] = []
    for obj in OBJECTIVES:
        code = obj["code"]
        prio = prio_map[code]
        if code in existing:
            ev = existing[code]
            changed = False
            if ev.priority_score != prio["score"]:
                ev.priority_score = prio["score"]
                changed = True
            if replace_scope:
                should_include = code in target_set
                if ev.in_scope != should_include:
                    ev.in_scope = should_include
                    changed = True
            if changed:
                ev.save(update_fields=["priority_score", "in_scope", "updated_at"])
            created_or_updated.append(ev)
        else:
            ev = ObjectiveEvaluation.objects.create(
                assessment=assessment,
                objective_code=code,
                in_scope=code in target_set,
                priority_score=prio["score"],
                target_level=prio["suggested_target_level"],
                current_level=0.0,
                practice_ratings={},
            )
            created_or_updated.append(ev)

    return created_or_updated


def build_assessment_analytics(assessment: Assessment) -> dict[str, Any]:
    """Construye métricas completas: capacidades, brechas, radar por dominio, evidencias y plan."""
    evals = list(assessment.objective_evaluations.all())
    if not evals:
        evals = ensure_assessment_objectives(assessment)

    evidences_by_obj: dict[str, int] = {}
    if hasattr(assessment, "evidences"):
        for ev in assessment.evidences.all():
            evidences_by_obj[ev.objective_code] = evidences_by_obj.get(ev.objective_code, 0) + 1

    actions_by_obj: dict[str, int] = {}
    actions_list = list(assessment.improvement_actions.all()) if hasattr(assessment, "improvement_actions") else []
    for act in actions_list:
        actions_by_obj[act.objective_code] = actions_by_obj.get(act.objective_code, 0) + 1

    serialized_evals: list[dict[str, Any]] = []
    in_scope_evals: list[dict[str, Any]] = []

    for item in evals:
        meta = OBJECTIVES_BY_CODE.get(item.objective_code, {})
        gap = round(item.target_level - item.current_level, 2)
        evaluated_practices = len(item.practice_ratings) if isinstance(item.practice_ratings, dict) else 0
        total_practices = len(meta.get("practices", []))
        row = {
            "id": item.id,
            "objective_code": item.objective_code,
            "domain": meta.get("domain", ""),
            "area": meta.get("area", ""),
            "name": meta.get("name", item.objective_code),
            "purpose": meta.get("purpose", ""),
            "practices": meta.get("practices", []),
            "in_scope": item.in_scope,
            "priority_score": item.priority_score,
            "target_level": item.target_level,
            "current_level": round(item.current_level, 2),
            "gap": gap,
            "gap_status": (
                "critical" if gap >= 1.5 else "warning" if gap > 0.25 else "achieved"
            ),
            "practice_ratings": item.practice_ratings,
            "evaluated_practices": evaluated_practices,
            "total_practices": total_practices,
            "auditor_notes": item.auditor_notes,
            "evidence_count": evidences_by_obj.get(item.objective_code, 0),
            "action_count": actions_by_obj.get(item.objective_code, 0),
            "updated_at": item.updated_at,
        }
        serialized_evals.append(row)
        if item.in_scope:
            in_scope_evals.append(row)

    # Promedios por dominio (solo objetivos en alcance)
    domain_summary: list[dict[str, Any]] = []
    for dom in DOMAINS:
        dom_code = dom["code"]
        dom_items = [r for r in in_scope_evals if r["domain"] == dom_code]
        if dom_items:
            avg_cur = round(sum(r["current_level"] for r in dom_items) / len(dom_items), 2)
            avg_tgt = round(sum(r["target_level"] for r in dom_items) / len(dom_items), 2)
            avg_gap = round(avg_tgt - avg_cur, 2)
        else:
            avg_cur = 0.0
            avg_tgt = 0.0
            avg_gap = 0.0
        domain_summary.append(
            {
                "code": dom_code,
                "name": dom["name"],
                "area": dom["area"],
                "in_scope_count": len(dom_items),
                "average_current": avg_cur,
                "average_target": avg_tgt,
                "average_gap": avg_gap,
            }
        )

    evaluated_in_scope = [r for r in in_scope_evals if r["evaluated_practices"] > 0 or r["current_level"] > 0]
    overall_current = (
        round(sum(r["current_level"] for r in in_scope_evals) / len(in_scope_evals), 2)
        if in_scope_evals
        else 0.0
    )
    overall_target = (
        round(sum(r["target_level"] for r in in_scope_evals) / len(in_scope_evals), 2)
        if in_scope_evals
        else 0.0
    )
    overall_gap = round(overall_target - overall_current, 2)
    critical_gaps = sorted(
        [r for r in in_scope_evals if r["gap"] > 0.25],
        key=lambda r: (-r["gap"], -r["priority_score"]),
    )

    completed_actions = sum(1 for a in actions_list if a.status == "completed")
    avg_action_progress = (
        round(sum(a.progress for a in actions_list) / len(actions_list))
        if actions_list
        else 0
    )

    return {
        "id": assessment.id,
        "organization_id": assessment.organization_id,
        "organization_name": assessment.organization.name,
        "organization_sector": assessment.organization.sector,
        "title": assessment.title,
        "status": assessment.status,
        "notes": assessment.notes,
        "created_at": assessment.created_at,
        "updated_at": assessment.updated_at,
        "kpis": {
            "total_objectives": len(OBJECTIVES),
            "in_scope_count": len(in_scope_evals),
            "evaluated_count": len(evaluated_in_scope),
            "completion_pct": (
                round((len(evaluated_in_scope) / len(in_scope_evals)) * 100)
                if in_scope_evals
                else 0
            ),
            "overall_current_level": overall_current,
            "overall_target_level": overall_target,
            "overall_gap": overall_gap,
            "critical_gaps_count": sum(1 for r in in_scope_evals if r["gap"] >= 1.5),
            "total_gaps_count": len(critical_gaps),
            "total_evidences": sum(evidences_by_obj.values()),
            "total_actions": len(actions_list),
            "completed_actions": completed_actions,
            "improvement_progress_pct": avg_action_progress,
        },
        "domain_summary": domain_summary,
        "top_gaps": critical_gaps[:8],
        "objectives": serialized_evals,
    }
