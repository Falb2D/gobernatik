"""Catálogo maestro oficial COBIT 2019 en español.

Incluye:
- 5 Dominios (EDM, APO, BAI, DSS, MEA)
- 40 Objetivos de Gobierno y Gestión con prácticas clave y métricas
- 13 Metas Empresariales (EG01-EG13)
- 13 Metas de Alineamiento (AG01-AG13)
- Matriz de Cascada de Metas (EG -> AG -> Objetivos)
- 10 Factores de Diseño (DF1-DF10) y motor de priorización COBIT 2019
- Escala de Niveles de Capacidad (0-5) y valoración N/P/L/F
- Glosario de conceptos y Guías prácticas para GOBERNAPEDIA
"""

from __future__ import annotations

from typing import Any

DOMAINS: list[dict[str, str]] = [
    {
        "code": "EDM",
        "name": "Evaluar, Dirigir y Monitorear",
        "area": "Gobierno de TI",
        "description": (
            "Dominio de gobierno donde el directorio evalúa opciones estratégicas, dirige a la "
            "alta dirección y monitorea el logro de la estrategia y los objetivos."
        ),
    },
    {
        "code": "APO",
        "name": "Alinear, Planificar y Organizar",
        "area": "Gestión de TI",
        "description": (
            "Aborda la organización general, la estrategia y las actividades de soporte para "
            "Información y Tecnología (I&T)."
        ),
    },
    {
        "code": "BAI",
        "name": "Construir, Adquirir e Implementar",
        "area": "Gestión de TI",
        "description": (
            "Trata sobre la definición, adquisición e implementación de soluciones de I&T y su "
            "integración en los procesos del negocio."
        ),
    },
    {
        "code": "DSS",
        "name": "Entregar, Dar Servicio y Soporte",
        "area": "Gestión de TI",
        "description": (
            "Aborda la entrega operativa y el soporte de los servicios de I&T, incluida la "
            "seguridad y la continuidad operativa."
        ),
    },
    {
        "code": "MEA",
        "name": "Monitorear, Evaluar y Valorar",
        "area": "Gestión de TI",
        "description": (
            "Aborda la evaluación del desempeño y la conformidad de I&T con objetivos internos, "
            "controles internos y requisitos externos."
        ),
    },
]

CAPABILITY_LEVELS: list[dict[str, Any]] = [
    {
        "level": 0,
        "name": "Incompleto",
        "short": "Nivel 0",
        "description": (
            "Falta de capacidad básica o enfoque incompleto para abordar el propósito del objetivo "
            "de gobierno o gestión."
        ),
    },
    {
        "level": 1,
        "name": "Inicial / Ejecutado",
        "short": "Nivel 1",
        "description": (
            "El proceso logra más o menos su propósito mediante un conjunto incompleto o ad-hoc de "
            "actividades poco organizadas."
        ),
    },
    {
        "level": 2,
        "name": "Gestionado",
        "short": "Nivel 2",
        "description": (
            "El proceso se ejecuta de forma más organizada, planificada y monitoreada, con "
            "productos de trabajo establecidos y controlados."
        ),
    },
    {
        "level": 3,
        "name": "Establecido",
        "short": "Nivel 3",
        "description": (
            "El proceso alcanza su propósito de forma organizada utilizando activos y estándares "
            "organizacionales definidos y consistentes."
        ),
    },
    {
        "level": 4,
        "name": "Predecible",
        "short": "Nivel 4",
        "description": (
            "El proceso alcanza su propósito de forma bien definida, su desempeño se mide "
            "cuantitativamente y opera dentro de límites predecibles."
        ),
    },
    {
        "level": 5,
        "name": "Optimizado",
        "short": "Nivel 5",
        "description": (
            "El proceso logra su propósito de manera bien definida, su rendimiento se mide para "
            "mejorar continuamente e impulsar innovación."
        ),
    },
]

RATING_SCALE: list[dict[str, Any]] = [
    {
        "code": "N",
        "name": "No logrado",
        "range": "0% – 15%",
        "score": 0.0,
        "description": "Existe poca o ninguna evidencia de logro del atributo o práctica definida.",
    },
    {
        "code": "P",
        "name": "Parcialmente logrado",
        "range": "15% – 50%",
        "score": 0.35,
        "description": "Existe alguna evidencia de enfoque y logro parcial; aspectos impredecibles.",
    },
    {
        "code": "L",
        "name": "Ampliamente logrado",
        "range": "50% – 85%",
        "score": 0.72,
        "description": "Enfoque sistemático y logro significativo con debilidades menores.",
    },
    {
        "code": "F",
        "name": "Totalmente logrado",
        "range": "85% – 100%",
        "score": 1.0,
        "description": "Enfoque completo, sistemático y totalmente evidenciado sin debilidades.",
    },
]

ENTERPRISE_GOALS: list[dict[str, Any]] = [
    {"code": "EG01", "dimension": "Financiera", "name": "Portafolio de productos y servicios competitivos"},
    {"code": "EG02", "dimension": "Financiera", "name": "Riesgos de negocio gestionados"},
    {"code": "EG03", "dimension": "Financiera", "name": "Cumplimiento con leyes y regulaciones externas"},
    {"code": "EG04", "dimension": "Financiera", "name": "Calidad de la información financiera"},
    {"code": "EG05", "dimension": "Cliente", "name": "Cultura de servicio orientada al cliente"},
    {"code": "EG06", "dimension": "Cliente", "name": "Continuidad y disponibilidad del servicio de negocio"},
    {"code": "EG07", "dimension": "Cliente", "name": "Calidad de la información de gestión"},
    {"code": "EG08", "dimension": "Interna", "name": "Optimización de la funcionalidad de procesos internos"},
    {"code": "EG09", "dimension": "Interna", "name": "Optimización de los costos de procesos de negocio"},
    {"code": "EG10", "dimension": "Interna", "name": "Habilidades, motivación y productividad del personal"},
    {"code": "EG11", "dimension": "Interna", "name": "Cumplimiento con políticas internas"},
    {"code": "EG12", "dimension": "Crecimiento", "name": "Programas de transformación digital gestionados"},
    {"code": "EG13", "dimension": "Crecimiento", "name": "Innovación en productos y negocios"},
]

ALIGNMENT_GOALS: list[dict[str, Any]] = [
    {"code": "AG01", "dimension": "Financiera", "name": "Cumplimiento y soporte de I&T para el cumplimiento regulatorio del negocio"},
    {"code": "AG02", "dimension": "Financiera", "name": "Riesgo gestionado relacionado con I&T"},
    {"code": "AG03", "dimension": "Financiera", "name": "Beneficios realizados del portafolio de inversiones y servicios de I&T"},
    {"code": "AG04", "dimension": "Financiera", "name": "Calidad de la información financiera relacionada con tecnología"},
    {"code": "AG05", "dimension": "Cliente", "name": "Entrega de servicios de I&T en línea con los requisitos del negocio"},
    {"code": "AG06", "dimension": "Cliente", "name": "Agilidad para convertir requisitos de negocio en soluciones operativas"},
    {"code": "AG07", "dimension": "Interna", "name": "Seguridad de la información, infraestructura de procesamiento y aplicaciones, y privacidad"},
    {"code": "AG08", "dimension": "Interna", "name": "Habilitación y soporte de procesos de negocio mediante integración de aplicaciones y tecnología"},
    {"code": "AG09", "dimension": "Interna", "name": "Entrega de programas a tiempo, dentro del presupuesto y cumpliendo estándares de calidad"},
    {"code": "AG10", "dimension": "Interna", "name": "Calidad de la información de gestión de I&T"},
    {"code": "AG11", "dimension": "Interna", "name": "Cumplimiento de I&T con políticas internas"},
    {"code": "AG12", "dimension": "Crecimiento", "name": "Personal competente y motivado con entendimiento mutuo de tecnología y negocio"},
    {"code": "AG13", "dimension": "Crecimiento", "name": "Conocimiento, experiencia e iniciativas para innovación de negocio"},
]

# Cascada oficial resumida: EG -> AG primarias
EG_TO_AG: dict[str, list[str]] = {
    "EG01": ["AG03", "AG05", "AG06", "AG13"],
    "EG02": ["AG02", "AG07", "AG11"],
    "EG03": ["AG01", "AG02", "AG07", "AG11"],
    "EG04": ["AG04", "AG10"],
    "EG05": ["AG05", "AG06", "AG08"],
    "EG06": ["AG02", "AG05", "AG07"],
    "EG07": ["AG04", "AG10"],
    "EG08": ["AG06", "AG08", "AG09"],
    "EG09": ["AG03", "AG04", "AG08"],
    "EG10": ["AG12"],
    "EG11": ["AG01", "AG11"],
    "EG12": ["AG03", "AG06", "AG08", "AG09", "AG13"],
    "EG13": ["AG06", "AG12", "AG13"],
}


def _obj(
    code: str,
    domain: str,
    name: str,
    purpose: str,
    description: str,
    alignment_goals: list[str],
    practices: list[tuple[str, str]],
    metrics: list[str],
) -> dict[str, Any]:
    return {
        "code": code,
        "domain": domain,
        "area": "Gobierno" if domain == "EDM" else "Gestión",
        "name": name,
        "purpose": purpose,
        "description": description,
        "alignment_goals": alignment_goals,
        "practices": [{"code": p_code, "name": p_name} for p_code, p_name in practices],
        "metrics": metrics,
    }


OBJECTIVES: list[dict[str, Any]] = [
    # --- EDM (5) ---
    _obj(
        "EDM01",
        "EDM",
        "Asegurar el establecimiento y mantenimiento del marco de gobierno",
        "Proporcionar un enfoque consistente integrado y alineado con el enfoque de gobierno corporativo.",
        "Analizar y articular los requisitos para el gobierno de la I&T empresarial y establecer estructuras, principios, procesos y prácticas con claridad de responsabilidades y autoridad.",
        ["AG01", "AG03", "AG11"],
        [
            ("EDM01.01", "Evaluar el sistema de gobierno"),
            ("EDM01.02", "Dirigir el sistema de gobierno"),
            ("EDM01.03", "Monitorear el sistema de gobierno"),
        ],
        [
            "Porcentaje de principios de gobierno de TI aprobados y revisados anualmente",
            "Nivel de cumplimiento de acuerdos del Comité de Gobierno de TI",
        ],
    ),
    _obj(
        "EDM02",
        "EDM",
        "Asegurar la entrega de beneficios",
        "Asegurar el valor óptimo de las iniciativas, servicios y activos habilitados por I&T a un costo óptimo.",
        "Optimizar la contribución de valor al negocio desde los procesos de negocio, servicios y activos de I&T resultantes de las inversiones tecnológicas.",
        ["AG03", "AG04", "AG05"],
        [
            ("EDM02.01", "Establecer el sistema de gestión de valor objetivo"),
            ("EDM02.02", "Evaluar la optimización del valor"),
            ("EDM02.03", "Dirigir la optimización del valor"),
            ("EDM02.04", "Monitorear la optimización del valor"),
        ],
        [
            "Porcentaje de inversiones de TI que alcanzan los beneficios esperados",
            "Retorno de inversión (ROI) del portafolio de proyectos digitales",
        ],
    ),
    _obj(
        "EDM03",
        "EDM",
        "Asegurar la optimización del riesgo",
        "Asegurar que el riesgo empresarial relacionado con I&T no exceda el apetito y la tolerancia al riesgo.",
        "Asegurar que el apetito y la tolerancia al riesgo de la empresa sean comprendidos, articulados y comunicados, y que los riesgos de valor de I&T sean identificados y gestionados.",
        ["AG02", "AG07", "AG11"],
        [
            ("EDM03.01", "Evaluar la gestión del riesgo"),
            ("EDM03.02", "Dirigir la gestión del riesgo"),
            ("EDM03.03", "Monitorear la gestión del riesgo"),
        ],
        [
            "Porcentaje de riesgos críticos de TI dentro del apetito de riesgo aprobado",
            "Frecuencia de revisión de riesgos de TI por el directorio",
        ],
    ),
    _obj(
        "EDM04",
        "EDM",
        "Asegurar la optimización de recursos",
        "Asegurar que las necesidades de recursos de la empresa se satisfagan de forma óptima y eficiente.",
        "Asegurar que capacidades adecuadas y suficientes relacionadas con I&T (personas, procesos y tecnología) estén disponibles para apoyar eficazmente los objetivos empresariales.",
        ["AG03", "AG04", "AG12"],
        [
            ("EDM04.01", "Evaluar la gestión de recursos"),
            ("EDM04.02", "Dirigir la gestión de recursos"),
            ("EDM04.03", "Monitorear la gestión de recursos"),
        ],
        [
            "Porcentaje de asignación de recursos críticos según plan estratégico",
            "Desviación presupuestal de recursos y capacidades de TI",
        ],
    ),
    _obj(
        "EDM05",
        "EDM",
        "Asegurar el compromiso de las partes interesadas",
        "Asegurar que las partes interesadas apoyen la estrategia de I&T y que la comunicación sea transparente.",
        "Asegurar que la medición e informes de desempeño y conformidad de I&T sean transparentes, con aprobación de metas, métricas y acciones correctivas por las partes interesadas.",
        ["AG01", "AG05", "AG10"],
        [
            ("EDM05.01", "Evaluar los requisitos de compromiso de las partes interesadas"),
            ("EDM05.02", "Dirigir el compromiso, comunicación e informes a partes interesadas"),
            ("EDM05.03", "Monitorear el compromiso de las partes interesadas"),
        ],
        [
            "Índice de satisfacción de stakeholders con la transparencia de reportes de TI",
            "Cumplimiento del calendario de informes al directorio y reguladores",
        ],
    ),
    # --- APO (14) ---
    _obj(
        "APO01",
        "APO",
        "Gestionar el marco de gestión de I&T",
        "Implementar un enfoque de gestión consistente que permita cumplir los requisitos de gobierno.",
        "Diseñar el sistema de gestión de I&T empresarial basándose en los objetivos empresariales y en estructuras organizativas, políticas, roles, responsabilidades y cultura.",
        ["AG01", "AG11", "AG12"],
        [
            ("APO01.01", "Diseñar el sistema de gestión de I&T empresarial"),
            ("APO01.02", "Comunicar objetivos, dirección y decisiones de gestión"),
            ("APO01.03", "Implementar procesos de gestión y matrices RACI"),
            ("APO01.04", "Definir e implementar estructuras organizacionales"),
            ("APO01.05", "Establecer roles y responsabilidades de I&T"),
        ],
        [
            "Porcentaje de políticas de TI vigentes y aprobadas",
            "Porcentaje de roles críticos con responsabilidades RACI definidas",
        ],
    ),
    _obj(
        "APO02",
        "APO",
        "Gestionar la estrategia",
        "Apoyar la estrategia de transformación digital de la organización y entregar el valor deseado mediante una hoja de ruta.",
        "Proporcionar una visión holística del entorno actual de negocio e I&T, la dirección futura y las iniciativas requeridas para migrar al entorno futuro deseado.",
        ["AG03", "AG05", "AG06", "AG13"],
        [
            ("APO02.01", "Entender el contexto y dirección empresarial"),
            ("APO02.02", "Evaluar las capacidades actuales y el desempeño"),
            ("APO02.03", "Definir las capacidades digitales objetivo"),
            ("APO02.04", "Realizar análisis de brechas y definir la hoja de ruta estratégica"),
        ],
        [
            "Grado de cumplimiento de la hoja de ruta estratégica de TI",
            "Alineamiento de iniciativas digitales con metas estratégicas del negocio",
        ],
    ),
    _obj(
        "APO03",
        "APO",
        "Gestionar la arquitectura empresarial",
        "Representar los diferentes bloques de construcción que conforman la empresa y sus interrelaciones.",
        "Establecer una arquitectura común compuesta por procesos de negocio, información, datos, aplicaciones y capas de arquitectura tecnológica para realizar estrategias empresariales y de I&T.",
        ["AG06", "AG08", "AG13"],
        [
            ("APO03.01", "Desarrollar la visión de arquitectura empresarial"),
            ("APO03.02", "Definir la arquitectura de referencia"),
            ("APO03.03", "Seleccionar oportunidades y soluciones arquitectónicas"),
            ("APO03.04", "Definir la implementación de la arquitectura"),
        ],
        [
            "Porcentaje de proyectos evaluados contra estándares de arquitectura empresarial",
            "Reducción de redundancia tecnológica y deuda arquitectónica",
        ],
    ),
    _obj(
        "APO04",
        "APO",
        "Gestionar la innovación",
        "Lograr ventaja competitiva, innovación empresarial, mejor experiencia de cliente y eficacia operativa explotando desarrollos de I&T.",
        "Mantener conocimiento sobre tendencias tecnológicas, identificar oportunidades de innovación y planificar cómo beneficiarse de ellas en relación con las necesidades del negocio.",
        ["AG06", "AG13"],
        [
            ("APO04.01", "Crear un entorno propicio para la innovación"),
            ("APO04.02", "Mantener entendimiento del entorno empresarial y tecnológico"),
            ("APO04.03", "Monitorear y explorar el entorno tecnológico"),
            ("APO04.04", "Evaluar el potencial de tecnologías emergentes e ideas innovadoras"),
        ],
        [
            "Número de pruebas de concepto (PoC) convertidas en soluciones productivas",
            "Porcentaje de presupuesto asignado a iniciativas de innovación",
        ],
    ),
    _obj(
        "APO05",
        "APO",
        "Gestionar el portafolio",
        "Optimizar el desempeño del portafolio general de programas en respuesta al desempeño y cambios de prioridades.",
        "Ejecutar la dirección estratégica establecida para las inversiones en línea con la visión de arquitectura empresarial y las características deseadas de los portafolios de inversión y servicios.",
        ["AG03", "AG08", "AG09"],
        [
            ("APO05.01", "Determinar la disponibilidad y fuentes de financiamiento"),
            ("APO05.02", "Evaluar y seleccionar programas para financiar"),
            ("APO05.03", "Monitorear, optimizar e informar el desempeño del portafolio de inversiones"),
            ("APO05.04", "Mantener portafolios de programas, servicios y activos"),
        ],
        [
            "Porcentaje de iniciativas con caso de negocio formal y seguimiento de beneficios",
            "Nivel de ejecución presupuestal del portafolio de TI",
        ],
    ),
    _obj(
        "APO06",
        "APO",
        "Gestionar el presupuesto y los costos",
        "Fomentar la colaboración entre TI y partes interesadas para permitir el uso eficaz y transparente de los recursos relacionados con TI.",
        "Gestionar las actividades financieras relacionadas con I&T tanto en el negocio como en las funciones de TI, abarcando presupuesto, gestión de costos y beneficios y priorización del gasto.",
        ["AG03", "AG04"],
        [
            ("APO06.01", "Gestionar finanzas y contabilidad de I&T"),
            ("APO06.02", "Priorizar fondos de acuerdo con metas del negocio"),
            ("APO06.03", "Crear y mantener presupuestos de I&T"),
            ("APO06.04", "Modelar y asignar costos de servicios"),
        ],
        [
            "Variación entre presupuesto planificado y gasto real de TI (%)",
            "Porcentaje de servicios de TI con modelo de costeo definido",
        ],
    ),
    _obj(
        "APO07",
        "APO",
        "Gestionar los recursos humanos",
        "Optimizar las capacidades de los recursos humanos para cumplir los objetivos empresariales.",
        "Proporcionar un enfoque estructurado para asegurar reclutamiento, desarrollo de habilidades, evaluación, retención y sucesión óptima del personal de TI.",
        ["AG12"],
        [
            ("APO07.01", "Adquirir y mantener personal adecuado y apropiado"),
            ("APO07.02", "Identificar personal clave de TI y planes de sucesión"),
            ("APO07.03", "Mantener las habilidades y competencias del personal"),
            ("APO07.04", "Evaluar el desempeño del personal y contratistas"),
        ],
        [
            "Tasa de rotación de personal clave de TI",
            "Porcentaje de cumplimiento del plan anual de capacitación técnica y COBIT/seguridad",
        ],
    ),
    _obj(
        "APO08",
        "APO",
        "Gestionar las relaciones",
        "Habilitar el conocimiento correcto, las habilidades y comportamientos para crear mejores resultados, mayor confianza y uso efectivo de recursos.",
        "Gestionar la relación entre el negocio y TI de forma formal y transparente asegurando un enfoque común hacia la entrega de resultados exitosos.",
        ["AG05", "AG06", "AG08"],
        [
            ("APO08.01", "Entender las expectativas del negocio"),
            ("APO08.02", "Alinear estrategia de I&T con expectativas del negocio e identificar oportunidades"),
            ("APO08.03", "Gestionar la relación de negocio y canales de comunicación"),
            ("APO08.04", "Coordinar y comunicar mejoras continuas de servicios"),
        ],
        [
            "Índice de satisfacción de áreas usuarias con la gestión de TI",
            "Frecuencia de comités de alineamiento Negocio–TI",
        ],
    ),
    _obj(
        "APO09",
        "APO",
        "Gestionar los acuerdos de servicio",
        "Asegurar que los productos, servicios y niveles de servicio de I&T cumplan las necesidades actuales y futuras de la empresa.",
        "Alinear los servicios habilitados por I&T y los niveles de servicio con las necesidades y expectativas de la empresa, incluyendo catálogo, definición de SLA, monitoreo y revisión.",
        ["AG05", "AG08"],
        [
            ("APO09.01", "Identificar los servicios de I&T"),
            ("APO09.02", "Catalogar servicios habilitados por I&T"),
            ("APO09.03", "Definir y preparar acuerdos de nivel de servicio (SLA)"),
            ("APO09.04", "Monitorear e informar niveles de servicio"),
        ],
        [
            "Porcentaje de servicios críticos cubiertos por SLA formales",
            "Porcentaje de cumplimiento de acuerdos de nivel de servicio (SLA)",
        ],
    ),
    _obj(
        "APO10",
        "APO",
        "Gestionar los proveedores",
        "Optimizar las capacidades de I&T disponibles para soportar la estrategia de I&T, minimizar riesgos asociados con proveedores y asegurar precios competitivos.",
        "Gestionar los servicios relacionados con I&T proporcionados por todo tipo de proveedores para cumplir los requisitos empresariales, incluyendo selección, contratos, desempeño y riesgo.",
        ["AG01", "AG02", "AG05"],
        [
            ("APO10.01", "Identificar y evaluar relaciones y contratos con proveedores"),
            ("APO10.02", "Seleccionar proveedores mediante criterios formales"),
            ("APO10.03", "Gestionar relaciones, contratos y cláusulas de seguridad"),
            ("APO10.04", "Gestionar riesgos y desempeño de proveedores críticos"),
        ],
        [
            "Porcentaje de proveedores críticos con SLA y cláusulas de seguridad auditadas",
            "Número de incidentes atribuibles a incumplimientos de terceros",
        ],
    ),
    _obj(
        "APO11",
        "APO",
        "Gestionar la calidad",
        "Asegurar la entrega consistente de soluciones y servicios tecnológicos para satisfacer requisitos de calidad de la empresa y partes interesadas.",
        "Definir y comunicar requisitos de calidad en todos los procesos, procedimientos y resultados empresariales relacionados, incluyendo controles, monitoreo y mejora continua.",
        ["AG05", "AG09", "AG11"],
        [
            ("APO11.01", "Establecer un sistema de gestión de calidad (SGC)"),
            ("APO11.02", "Definir y gestionar estándares, prácticas y procedimientos de calidad"),
            ("APO11.03", "Enfocar la gestión de calidad en clientes y entregables"),
            ("APO11.04", "Realizar monitoreo, revisión y mejora continua de calidad"),
        ],
        [
            "Porcentaje de entregables que pasan controles de calidad al primer intento",
            "Tasa de defectos detectados en producción",
        ],
    ),
    _obj(
        "APO12",
        "APO",
        "Gestionar el riesgo",
        "Integrar la gestión de los riesgos empresariales relacionados con I&T con la gestión de riesgos empresariales (ERM) global y equilibrar costos y beneficios.",
        "Identificar, evaluar y reducir continuamente los riesgos relacionados con I&T dentro de los niveles de tolerancia establecidos por la dirección ejecutiva.",
        ["AG01", "AG02", "AG07"],
        [
            ("APO12.01", "Recopilar datos de eventos y escenarios de riesgo"),
            ("APO12.02", "Analizar riesgos de I&T"),
            ("APO12.03", "Mantener un perfil de riesgo actualizado"),
            ("APO12.04", "Articular el riesgo y definir planes de respuesta"),
            ("APO12.05", "Responder al riesgo y monitorear mitigación"),
        ],
        [
            "Porcentaje de activos críticos con análisis de riesgos actualizado",
            "Porcentaje de planes de mitigación de riesgos ejecutados en plazo",
        ],
    ),
    _obj(
        "APO13",
        "APO",
        "Gestionar la seguridad",
        "Mantener el impacto y ocurrencia de incidentes de seguridad de la información dentro de los niveles de apetito de riesgo de la empresa.",
        "Definir, operar y monitorear un Sistema de Gestión de Seguridad de la Información (SGSI) alineado con estándares internacionales y requisitos regulatorios.",
        ["AG01", "AG02", "AG07", "AG11"],
        [
            ("APO13.01", "Establecer y mantener un Sistema de Gestión de Seguridad de la Información (SGSI)"),
            ("APO13.02", "Definir y gestionar un plan de tratamiento de riesgos de seguridad"),
            ("APO13.03", "Monitorear y revisar la eficacia del SGSI"),
        ],
        [
            "Porcentaje de controles críticos de ciberseguridad implementados y probados",
            "Número de incidentes graves de seguridad con impacto operativo o regulatorio",
        ],
    ),
    _obj(
        "APO14",
        "APO",
        "Gestionar los datos",
        "Asegurar la utilización eficaz de los activos de datos críticos para lograr metas y objetivos empresariales.",
        "Lograr y mantener la gestión eficaz de los activos de datos empresariales a lo largo de su ciclo de vida, desde la creación hasta el archivo y eliminación segura.",
        ["AG01", "AG04", "AG07", "AG10"],
        [
            ("APO14.01", "Definir y comunicar estrategia y gobierno de datos"),
            ("APO14.02", "Definir y mantener un glosario de negocio y metadatos"),
            ("APO14.03", "Establecer procesos e infraestructura de calidad de datos"),
            ("APO14.04", "Gestionar ciclo de vida, retención y respaldo de datos"),
        ],
        [
            "Índice de calidad, integridad y completitud de datos críticos",
            "Porcentaje de repositorios críticos clasificados y con dueño de datos",
        ],
    ),
    # --- BAI (11) ---
    _obj(
        "BAI01",
        "BAI",
        "Gestionar los programas",
        "Realizar el valor de negocio deseado y reducir el riesgo de retrasos inesperados, costos y erosión del valor.",
        "Gestionar todos los programas del portafolio de inversiones en alineamiento con la estrategia empresarial de forma coordinada basada en metodologías estándar.",
        ["AG03", "AG08", "AG09"],
        [
            ("BAI01.01", "Mantener un enfoque estándar para la gestión de programas"),
            ("BAI01.02", "Iniciar programas y confirmar casos de negocio"),
            ("BAI01.03", "Gestionar el compromiso de partes interesadas y calidad del programa"),
            ("BAI01.04", "Monitorear, controlar y cerrar programas"),
        ],
        [
            "Porcentaje de programas entregados en plazo y dentro del presupuesto",
            "Grado de realización de beneficios declarados al cierre",
        ],
    ),
    _obj(
        "BAI02",
        "BAI",
        "Gestionar la definición de requisitos",
        "Crear soluciones óptimas factibles que satisfagan las necesidades de la empresa minimizando el riesgo.",
        "Identificar soluciones y analizar requisitos antes de la adquisición o creación para asegurar que estén alineados con los requisitos estratégicos empresariales.",
        ["AG05", "AG06", "AG08", "AG09"],
        [
            ("BAI02.01", "Definir y mantener requisitos funcionales y técnicos del negocio"),
            ("BAI02.02", "Realizar estudio de factibilidad y formular soluciones alternativas"),
            ("BAI02.03", "Gestionar el riesgo de los requisitos"),
            ("BAI02.04", "Obtener aprobación de requisitos y soluciones"),
        ],
        [
            "Porcentaje de cambios de alcance atribuibles a requisitos ambiguos",
            "Porcentaje de proyectos con requisitos aprobados formalmente antes de construir",
        ],
    ),
    _obj(
        "BAI03",
        "BAI",
        "Gestionar la identificación y construcción de soluciones",
        "Asegurar la entrega ágil y escalable de productos y servicios digitales rentables.",
        "Establecer y mantener productos y servicios identificados en línea con requisitos empresariales cubriendo diseño, desarrollo, aprovisionamiento, pruebas y mantenimiento.",
        ["AG06", "AG08", "AG09"],
        [
            ("BAI03.01", "Diseñar soluciones de alto nivel y arquitectura detallada"),
            ("BAI03.02", "Desarrollar componentes de solución con estándares de código seguro"),
            ("BAI03.03", "Realizar aseguramiento de calidad y pruebas integrales"),
            ("BAI03.04", "Mantener soluciones y gestionar deuda técnica"),
        ],
        [
            "Tasa de cobertura de pruebas automatizadas y de seguridad antes de pase",
            "Densidad de defectos críticos en liberaciones a producción",
        ],
    ),
    _obj(
        "BAI04",
        "BAI",
        "Gestionar la disponibilidad y la capacidad",
        "Mantener la disponibilidad de los servicios, gestionar eficientemente los recursos y optimizar el desempeño del sistema.",
        "Equilibrar necesidades actuales y futuras de disponibilidad, rendimiento y capacidad con la provisión rentable de servicios.",
        ["AG05", "AG08"],
        [
            ("BAI04.01", "Evaluar disponibilidad, rendimiento y capacidad actuales"),
            ("BAI04.02", "Evaluar impacto en el negocio y planificar capacidad futura"),
            ("BAI04.03", "Monitorear y revisar disponibilidad y capacidad operativa"),
            ("BAI04.04", "Investigar y abordar problemas de disponibilidad y rendimiento"),
        ],
        [
            "Disponibilidad real de servicios críticos frente al objetivo SLA (%)",
            "Incidentes ocasionados por saturación de capacidad",
        ],
    ),
    _obj(
        "BAI05",
        "BAI",
        "Gestionar el cambio organizacional",
        "Preparar y comprometer a las partes interesadas para el cambio del negocio y reducir el riesgo de fracaso.",
        "Maximizar la probabilidad de implementar exitosamente el cambio organizacional habilitado por tecnología de forma rápida y con menor riesgo.",
        ["AG06", "AG08", "AG12"],
        [
            ("BAI05.01", "Establecer el deseo de cambio y patrocinio ejecutivo"),
            ("BAI05.02", "Formar un equipo efectivo de implementación"),
            ("BAI05.03", "Comunicar la visión deseada y empoderar a los actores"),
            ("BAI05.04", "Habilitar operación, uso y sostenimiento del cambio"),
        ],
        [
            "Tasa de adopción de nuevas soluciones digitales por usuarios internos",
            "Porcentaje de iniciativas con plan formal de gestión del cambio",
        ],
    ),
    _obj(
        "BAI06",
        "BAI",
        "Gestionar los cambios de TI",
        "Permitir la entrega rápida y confiable de cambios al negocio mitigando el riesgo de impactar negativamente la estabilidad o integridad.",
        "Gestionar todos los cambios de forma controlada, incluidos cambios estándar y de emergencia, relacionados con procesos de negocio, aplicaciones e infraestructura.",
        ["AG02", "AG05", "AG06", "AG07"],
        [
            ("BAI06.01", "Evaluar, priorizar y autorizar solicitudes de cambio (CAB)"),
            ("BAI06.02", "Gestionar cambios de emergencia con aprobación y revisión posterior"),
            ("BAI06.03", "Rastrear e informar el estado de cambios e historial de pases"),
            ("BAI06.04", "Cerrar y documentar cambios con verificación de reversión (rollback)"),
        ],
        [
            "Porcentaje de cambios fallidos o que requieren reversión (rollback)",
            "Porcentaje de cambios de emergencia respecto al total de cambios",
            "Porcentaje de cambios implementados sin autorización previa (cambios no autorizados)",
        ],
    ),
    _obj(
        "BAI07",
        "BAI",
        "Gestionar la aceptación y transición del cambio de TI",
        "Implementar soluciones de forma segura y en línea con las expectativas y resultados acordados.",
        "Aceptar formalmente y hacer operativas las soluciones nuevas o modificadas, incluyendo planificación de implementación, pruebas de aceptación de usuario (UAT), conversión de datos y soporte post-implementación.",
        ["AG05", "AG06", "AG09"],
        [
            ("BAI07.01", "Establecer un plan de implementación y migración"),
            ("BAI07.02", "Planificar conversión de procesos de negocio, sistemas y datos"),
            ("BAI07.03", "Ejecutar pruebas de aceptación (UAT) y validación de seguridad"),
            ("BAI07.04", "Promover a producción y realizar revisión post-implementación"),
        ],
        [
            "Porcentaje de liberaciones con acta formal de aceptación UAT",
            "Incidentes registrados durante los primeros 15 días post-implementación",
        ],
    ),
    _obj(
        "BAI08",
        "BAI",
        "Gestionar el conocimiento",
        "Proporcionar el conocimiento e información de gestión necesarios para apoyar a todo el personal en gobernanza y gestión de I&T.",
        "Mantener disponibilidad de conocimiento relevante, actual, validado y confiable para soportar actividades de procesos y facilitar la toma de decisiones.",
        ["AG10", "AG12", "AG13"],
        [
            ("BAI08.01", "Identificar y clasificar fuentes de conocimiento de TI"),
            ("BAI08.02", "Organizar y contextualizar conocimiento en repositorios accesibles"),
            ("BAI08.03", "Usar, compartir y actualizar la base de conocimiento"),
        ],
        [
            "Porcentaje de incidentes resueltos consultando la base de conocimiento",
            "Grado de actualización de manuales operativos y técnicos críticos",
        ],
    ),
    _obj(
        "BAI09",
        "BAI",
        "Gestionar los activos",
        "Contabilizar todos los activos de I&T y optimizar el valor proporcionado por su uso.",
        "Gestionar los activos de I&T a lo largo de su ciclo de vida para asegurar que su uso entregue valor a un costo óptimo, permanezcan operativos y cumplan licenciamiento.",
        ["AG02", "AG04", "AG11"],
        [
            ("BAI09.01", "Identificar y registrar activos actuales de hardware y software"),
            ("BAI09.02", "Gestionar activos críticos y su ciclo de vida"),
            ("BAI09.03", "Optimizar costos y gestionar cumplimiento de licencias"),
        ],
        [
            "Porcentaje de exactitud del inventario de activos de TI",
            "Porcentaje de cumplimiento de licenciamiento de software",
        ],
    ),
    _obj(
        "BAI10",
        "BAI",
        "Gestionar la configuración",
        "Proporcionar información suficiente sobre activos de servicio para gestionar el servicio de forma efectiva y evaluar el impacto de los cambios.",
        "Definir y mantener descripciones y relaciones entre recursos y capacidades clave requeridos para entregar servicios habilitados por I&T (CMDB y líneas base).",
        ["AG02", "AG05", "AG07"],
        [
            ("BAI10.01", "Establecer y mantener un modelo de configuración"),
            ("BAI10.02", "Establecer y mantener un repositorio y línea base de configuración (CMDB)"),
            ("BAI10.03", "Mantener y controlar elementos de configuración (CI)"),
            ("BAI10.04", "Verificar y revisar la integridad del repositorio de configuración"),
        ],
        [
            "Porcentaje de servicios críticos mapeados en la CMDB con dependencias",
            "Discrepancias detectadas en auditorías de líneas base de configuración",
        ],
    ),
    _obj(
        "BAI11",
        "BAI",
        "Gestionar los proyectos",
        "Lograr los resultados definidos del proyecto y reducir el riesgo de retrasos inesperados, costos y erosión de valor.",
        "Gestionar todos los proyectos iniciados dentro de la empresa en alineamiento con la estrategia y de manera coordinada, utilizando enfoque estándar de gestión de proyectos.",
        ["AG06", "AG09"],
        [
            ("BAI11.01", "Mantener un enfoque estándar para la gestión de proyectos"),
            ("BAI11.02", "Iniciar, planificar y controlar alcance, cronograma y presupuesto"),
            ("BAI11.03", "Gestionar calidad, riesgos y cierre formal del proyecto"),
        ],
        [
            "Porcentaje de proyectos completados dentro de tiempo, costo y alcance",
            "Porcentaje de proyectos con gestión formal de riesgos y lecciones aprendidas",
        ],
    ),
    # --- DSS (6) ---
    _obj(
        "DSS01",
        "DSS",
        "Gestionar las operaciones",
        "Entregar resultados de productos y servicios operativos de I&T según lo planificado.",
        "Coordinar y ejecutar actividades y procedimientos operativos requeridos para entregar servicios internos y tercerizados de I&T, incluyendo monitoreo de infraestructura y programación de tareas.",
        ["AG05", "AG07", "AG08"],
        [
            ("DSS01.01", "Ejecutar procedimientos operativos estandarizados"),
            ("DSS01.02", "Gestionar servicios de TI tercerizados y nubes"),
            ("DSS01.03", "Monitorear infraestructura de I&T y eventos operativos"),
            ("DSS01.04", "Gestionar el entorno físico y centros de datos"),
        ],
        [
            "Porcentaje de procesos batch y tareas críticas completados sin fallos",
            "Tiempo medio de detección (MTTD) de anomalías en infraestructura",
        ],
    ),
    _obj(
        "DSS02",
        "DSS",
        "Gestionar las solicitudes de servicio y los incidentes",
        "Lograr mayor productividad y minimizar interrupciones mediante la resolución rápida de consultas e incidentes de usuarios.",
        "Proporcionar respuesta oportuna y efectiva a solicitudes de usuarios y resolución de todo tipo de incidentes, restaurando el servicio normal y registrando el ciclo completo.",
        ["AG05", "AG07"],
        [
            ("DSS02.01", "Definir esquemas de clasificación de incidentes y solicitudes"),
            ("DSS02.02", "Registrar, clasificar y priorizar solicitudes e incidentes"),
            ("DSS02.03", "Investigar, diagnosticar y escalar incidentes"),
            ("DSS02.04", "Resolver, recuperar y cerrar incidentes con validación del usuario"),
        ],
        [
            "Tiempo medio de resolución de incidentes críticos (MTTR)",
            "Porcentaje de incidentes resueltos dentro del SLA comprometido",
        ],
    ),
    _obj(
        "DSS03",
        "DSS",
        "Gestionar los problemas",
        "Aumentar la disponibilidad, mejorar niveles de servicio, reducir costos y mejorar la satisfacción reduciendo el número de problemas operativos.",
        "Identificar y clasificar problemas y sus causas raíz y proporcionar resoluciones oportunas para evitar incidentes recurrentes, así como recomendaciones de mejora.",
        ["AG05", "AG08"],
        [
            ("DSS03.01", "Identificar y clasificar problemas recurrentes"),
            ("DSS03.02", "Investigar y diagnosticar causas raíz (RCA)"),
            ("DSS03.03", "Documentar errores conocidos y soluciones temporales"),
            ("DSS03.04", "Resolver, cerrar problemas y ejecutar gestión proactiva"),
        ],
        [
            "Reducción porcentual de incidentes recurrentes",
            "Porcentaje de incidentes mayores con análisis de causa raíz (RCA) cerrado",
        ],
    ),
    _obj(
        "DSS04",
        "DSS",
        "Gestionar la continuidad",
        "Continuar las operaciones críticas del negocio y mantener la disponibilidad de los recursos y la información a un nivel aceptable ante interrupciones significativas.",
        "Establecer y mantener un plan que permita al negocio y a TI responder a incidentes e interrupciones graves para continuar operaciones críticas dentro de RTO y RPO definidos.",
        ["AG01", "AG02", "AG05", "AG07"],
        [
            ("DSS04.01", "Definir política, objetivos y alcance de continuidad del negocio (BIA)"),
            ("DSS04.02", "Mantener estrategias de resiliencia y recuperación ante desastres (DRP)"),
            ("DSS04.03", "Desarrollar e implementar planes de respuesta y continuidad de TI"),
            ("DSS04.04", "Ejecutar pruebas, simulacros y ejercicios periódicos de continuidad"),
            ("DSS04.05", "Gestionar respaldos (backups) y pruebas de restauración verificadas"),
        ],
        [
            "Porcentaje de sistemas críticos con RTO/RPO validados en pruebas anuales",
            "Tasa de éxito en pruebas periódicas de restauración de respaldos",
            "Frecuencia de ejecución de simulacros de contingencia tecnológica",
        ],
    ),
    _obj(
        "DSS05",
        "DSS",
        "Gestionar los servicios de seguridad",
        "Minimizar el impacto en el negocio de las vulnerabilidades e incidentes operativos de seguridad de la información.",
        "Proteger la información empresarial para mantener un nivel aceptable de riesgo mediante controles operativos de red, endpoints, identidad y acceso, cifrado y monitoreo SOC.",
        ["AG01", "AG02", "AG07", "AG11"],
        [
            ("DSS05.01", "Proteger contra malware y amenazas en endpoints"),
            ("DSS05.02", "Gestionar la seguridad de red, conectividad y segmentación"),
            ("DSS05.03", "Gestionar identidad de usuarios, privilegios y acceso lógico (IAM/MFA)"),
            ("DSS05.04", "Monitorear eventos de seguridad, vulnerabilidades y respuesta (SOC/SIEM)"),
            ("DSS05.05", "Proteger información sensible mediante cifrado y control de fuga (DLP)"),
        ],
        [
            "Tiempo medio de remediación de vulnerabilidades críticas",
            "Porcentaje de accesos privilegiados protegidos con MFA y revisión trimestral",
            "Cobertura de monitoreo SIEM/SOC sobre activos críticos (%)",
        ],
    ),
    _obj(
        "DSS06",
        "DSS",
        "Gestionar los controles de procesos de negocio",
        "Mantener la integridad de la información y la seguridad de los activos de información manejados dentro de los procesos de negocio.",
        "Definir y mantener controles apropiados de procesos de negocio para asegurar que la información procesada satisfaga requisitos relevantes de control de información.",
        ["AG01", "AG04", "AG07", "AG11"],
        [
            ("DSS06.01", "Alinear actividades de control integradas en procesos de negocio con objetivos"),
            ("DSS06.02", "Controlar el procesamiento de información y segregación de funciones (SoD)"),
            ("DSS06.03", "Gestionar roles, responsabilidades y privilegios de acceso de negocio"),
            ("DSS06.04", "Asegurar trazabilidad y rendición de cuentas de transacciones"),
        ],
        [
            "Número de conflictos críticos de segregación de funciones (SoD) sin mitigar",
            "Porcentaje de procesos financieros con controles automatizados y pistas de auditoría",
        ],
    ),
    # --- MEA (4) ---
    _obj(
        "MEA01",
        "MEA",
        "Gestionar el monitoreo del desempeño y la conformidad",
        "Proporcionar transparencia sobre el desempeño y la conformidad e impulsar el logro de metas.",
        "Recopilar, validar y evaluar metas y métricas de negocio, TI y procesos; monitorear que los procesos operen contra metas acordadas y proporcionar informes oportunos.",
        ["AG03", "AG05", "AG10", "AG11"],
        [
            ("MEA01.01", "Establecer enfoque y objetivos de monitoreo"),
            ("MEA01.02", "Establecer metas de desempeño y conformidad (KPI/KGI/KRI)"),
            ("MEA01.03", "Recopilar, procesar y analizar datos de desempeño"),
            ("MEA01.04", "Informar desempeño y asegurar implementación de acciones correctivas"),
        ],
        [
            "Porcentaje de procesos críticos con tableros de KPI/KRI actualizados mensualmente",
            "Porcentaje de desviaciones con plan de acción correctiva asignado",
        ],
    ),
    _obj(
        "MEA02",
        "MEA",
        "Gestionar el sistema de control interno",
        "Obtener transparencia para las partes interesadas clave sobre la adecuación del sistema de controles internos proporcionando confianza en las operaciones.",
        "Monitorear y evaluar continuamente el entorno de control, incluyendo autoevaluaciones y revisiones independientes de control interno sobre I&T.",
        ["AG02", "AG04", "AG11"],
        [
            ("MEA02.01", "Monitorear controles internos de I&T"),
            ("MEA02.02", "Revisar eficacia de los controles de procesos de negocio"),
            ("MEA02.03", "Ejecutar autoevaluaciones de control"),
            ("MEA02.04", "Identificar, informar y remediar deficiencias de control"),
        ],
        [
            "Porcentaje de controles internos evaluados como efectivos",
            "Tiempo promedio de cierre de observaciones de control interno",
        ],
    ),
    _obj(
        "MEA03",
        "MEA",
        "Gestionar el cumplimiento con requisitos externos",
        "Asegurar que la empresa cumpla con todos los requisitos externos aplicables (leyes, regulaciones y compromisos contractuales).",
        "Evaluar que los procesos de I&T y los procesos de negocio habilitados cumplan con leyes, regulaciones (ej. SBS, protección de datos personales) y contratos.",
        ["AG01", "AG02", "AG11"],
        [
            ("MEA03.01", "Identificar requisitos de cumplimiento externo y regulatorio"),
            ("MEA03.02", "Optimizar la respuesta a requisitos externos en políticas y controles"),
            ("MEA03.03", "Confirmar cumplimiento externo y obtener aseguramiento"),
        ],
        [
            "Número de sanciones o hallazgos regulatorios graves en TI",
            "Porcentaje de requisitos regulatorios mapeados a controles verificables",
        ],
    ),
    _obj(
        "MEA04",
        "MEA",
        "Gestionar el aseguramiento",
        "Permitir que la organización diseñe y desarrolle iniciativas eficientes y efectivas de aseguramiento proporcionando orientación sobre planificación y ejecución.",
        "Planificar, definir alcance y ejecutar iniciativas de aseguramiento y auditoría de TI independientes para brindar confianza sobre el gobierno, riesgo y control.",
        ["AG01", "AG02", "AG10", "AG11"],
        [
            ("MEA04.01", "Asegurar la independencia y competencias de la función de aseguramiento"),
            ("MEA04.02", "Planificar iniciativas de auditoría y aseguramiento basadas en riesgo"),
            ("MEA04.03", "Ejecutar evaluación de aseguramiento y emitir dictámenes"),
            ("MEA04.04", "Dar seguimiento al cierre de recomendaciones de auditoría"),
        ],
        [
            "Porcentaje de cumplimiento del plan anual de auditoría de TI",
            "Tasa de cierre oportuno de observaciones de auditoría interna y externa",
        ],
    ),
]

OBJECTIVES_BY_CODE: dict[str, dict[str, Any]] = {obj["code"]: obj for obj in OBJECTIVES}

# 10 Factores de Diseño oficiales COBIT 2019 (DF1 - DF10)
DESIGN_FACTORS: list[dict[str, Any]] = [
    {
        "code": "DF1",
        "name": "Estrategia Empresarial",
        "description": "Arquetipos estratégicos prioritarios de la organización (escala 1 a 5).",
        "type": "ratings",
        "items": [
            {"key": "growth", "label": "Crecimiento / Adquisición"},
            {"key": "innovation", "label": "Innovación / Diferenciación"},
            {"key": "cost_leadership", "label": "Liderazgo en Costos"},
            {"key": "client_service", "label": "Servicio al Cliente / Estabilidad"},
        ],
        "defaults": {"growth": 3, "innovation": 3, "cost_leadership": 3, "client_service": 4},
    },
    {
        "code": "DF2",
        "name": "Metas Empresariales",
        "description": "Importancia de las 13 Metas Empresariales de COBIT 2019 (alimenta la Cascada de Metas).",
        "type": "goals_link",
        "items": [{"key": g["code"], "label": f"{g['code']} · {g['name']}"} for g in ENTERPRISE_GOALS],
        "defaults": {g["code"]: 3 for g in ENTERPRISE_GOALS},
    },
    {
        "code": "DF3",
        "name": "Perfil de Riesgo de I&T",
        "description": "Exposición en categorías críticas de riesgo tecnológico (1 = muy bajo, 5 = crítico).",
        "type": "ratings",
        "items": [
            {"key": "security_cyber", "label": "Ciberataques, fuga de datos e incidentes de seguridad"},
            {"key": "service_disruption", "label": "Interrupción de infraestructura y continuidad operativa"},
            {"key": "change_failure", "label": "Fallas en cambios de software, pases y proyectos"},
            {"key": "regulatory_noncompliance", "label": "Incumplimiento regulatorio y sanciones"},
            {"key": "third_party", "label": "Dependencia y fallas de terceros / proveedores"},
        ],
        "defaults": {
            "security_cyber": 4,
            "service_disruption": 4,
            "change_failure": 3,
            "regulatory_noncompliance": 3,
            "third_party": 3,
        },
    },
    {
        "code": "DF4",
        "name": "Problemas Relacionados con I&T",
        "description": "Severidad de problemas actuales percibidos en TI (1 = sin problema, 3 = severo).",
        "type": "severity",
        "items": [
            {"key": "shadow_it", "label": "Falta de alineamiento entre TI y negocio"},
            {"key": "security_incidents", "label": "Incidentes de seguridad o vulnerabilidades recurrentes"},
            {"key": "failed_changes", "label": "Cambios fallidos o inestabilidad tras despliegues"},
            {"key": "service_outages", "label": "Caídas de servicio o tiempos de recuperación altos"},
            {"key": "audit_findings", "label": "Observaciones recurrentes de auditoría o regulador"},
        ],
        "defaults": {
            "shadow_it": 2,
            "security_incidents": 2,
            "failed_changes": 2,
            "service_outages": 2,
            "audit_findings": 2,
        },
    },
    {
        "code": "DF5",
        "name": "Panorama de Amenazas",
        "description": "Nivel de amenazas geopolíticas, del sector o cibernéticas al que opera la empresa.",
        "type": "choice",
        "options": [
            {"value": "normal", "label": "Normal (amenazas estándar de industria)"},
            {"value": "high", "label": "Alto (sector regulado, blanco frecuente de ciberataques)"},
        ],
        "default": "normal",
    },
    {
        "code": "DF6",
        "name": "Requisitos de Cumplimiento",
        "description": "Grado de exigencia regulatoria, legal y normativa aplicable a TI.",
        "type": "choice",
        "options": [
            {"value": "low", "label": "Bajo (requisitos mínimos generales)"},
            {"value": "normal", "label": "Normal (leyes estándar de datos y comercio)"},
            {"value": "high", "label": "Alto (regulación estricta: SBS, banca, salud, gobierno)"},
        ],
        "default": "normal",
    },
    {
        "code": "DF7",
        "name": "Rol de TI en la Organización",
        "description": "Importancia estratégica de la tecnología para el funcionamiento y diferenciación.",
        "type": "choice",
        "options": [
            {"value": "support", "label": "Soporte (TI no es crítica para operación ni innovación)"},
            {"value": "factory", "label": "Fábrica (crítica para operación actual, baja innovación)"},
            {"value": "turnaround", "label": "Cambio / Transformación (clave para innovación futura)"},
            {"value": "strategic", "label": "Estratégico (crítica tanto para operación como para innovación)"},
        ],
        "default": "strategic",
    },
    {
        "code": "DF8",
        "name": "Modelo de Abastecimiento de TI",
        "description": "Cómo la empresa adquiere y opera sus servicios tecnológicos.",
        "type": "choice",
        "options": [
            {"value": "insourced", "label": "Interno (equipo y operación propios)"},
            {"value": "hybrid", "label": "Híbrido (combinación interno + proveedores y nube)"},
            {"value": "outsourced", "label": "Tercerizado / Nube intensiva"},
        ],
        "default": "hybrid",
    },
    {
        "code": "DF9",
        "name": "Métodos de Implementación de TI",
        "description": "Enfoque predominante de desarrollo y despliegue de soluciones.",
        "type": "choice",
        "options": [
            {"value": "traditional", "label": "Tradicional / Cascada"},
            {"value": "hybrid", "label": "Híbrido (Tradicional + Ágil)"},
            {"value": "agile_devops", "label": "Ágil / DevOps continuo"},
        ],
        "default": "hybrid",
    },
    {
        "code": "DF10",
        "name": "Estrategia de Adopción Tecnológica",
        "description": "Velocidad con la que la organización adopta nuevas tecnologías.",
        "type": "choice",
        "options": [
            {"value": "slow_adopter", "label": "Adoptador tardío (tecnologías maduras y probadas)"},
            {"value": "follower", "label": "Seguidor (adopta tras validación en el mercado)"},
            {"value": "first_mover", "label": "Pionero (adopción temprana para diferenciación)"},
        ],
        "default": "follower",
    },
]


def default_design_factors() -> dict[str, Any]:
    return {
        "DF1": dict(DESIGN_FACTORS[0]["defaults"]),
        "DF2": dict(DESIGN_FACTORS[1]["defaults"]),
        "DF3": dict(DESIGN_FACTORS[2]["defaults"]),
        "DF4": dict(DESIGN_FACTORS[3]["defaults"]),
        "DF5": DESIGN_FACTORS[4]["default"],
        "DF6": DESIGN_FACTORS[5]["default"],
        "DF7": DESIGN_FACTORS[6]["default"],
        "DF8": DESIGN_FACTORS[7]["default"],
        "DF9": DESIGN_FACTORS[8]["default"],
        "DF10": DESIGN_FACTORS[9]["default"],
    }


def _add_impact(scores: dict[str, float], drivers: dict[str, list[str]], codes: list[str], delta: float, label: str) -> None:
    if delta == 0:
        return
    for code in codes:
        if code in scores:
            scores[code] += delta
            if delta >= 4 and label not in drivers[code]:
                drivers[code].append(label)


def compute_cobit_prioritization(raw_factors: dict[str, Any] | None) -> dict[str, Any]:
    """Calcula la Cascada de Metas y la priorización COBIT 2019 de los 40 objetivos."""
    factors = default_design_factors()
    if isinstance(raw_factors, dict):
        for key, val in raw_factors.items():
            if key in factors:
                if isinstance(factors[key], dict) and isinstance(val, dict):
                    merged = dict(factors[key])
                    merged.update(val)
                    factors[key] = merged
                else:
                    factors[key] = val

    scores: dict[str, float] = {obj["code"]: 0.0 for obj in OBJECTIVES}
    drivers: dict[str, list[str]] = {obj["code"]: [] for obj in OBJECTIVES}

    # --- 1. Cascada de Metas (DF2: Metas Empresariales -> Metas de Alineamiento -> Objetivos) ---
    df2: dict[str, Any] = factors["DF2"]
    ag_weights: dict[str, float] = {ag["code"]: 0.0 for ag in ALIGNMENT_GOALS}
    ag_sources: dict[str, list[str]] = {ag["code"]: [] for ag in ALIGNMENT_GOALS}

    for eg in ENTERPRISE_GOALS:
        eg_code = eg["code"]
        weight = float(df2.get(eg_code, 3))
        if weight <= 0:
            continue
        for ag_code in EG_TO_AG.get(eg_code, []):
            ag_weights[ag_code] += weight
            if weight >= 4:
                ag_sources[ag_code].append(eg_code)

    max_ag = max(ag_weights.values()) or 1.0
    cascade_alignment: list[dict[str, Any]] = []
    for ag in ALIGNMENT_GOALS:
        code = ag["code"]
        norm = round((ag_weights[code] / max_ag) * 100)
        cascade_alignment.append(
            {
                "code": code,
                "name": ag["name"],
                "dimension": ag["dimension"],
                "weight": round(ag_weights[code], 1),
                "relative_score": norm,
                "driven_by_enterprise_goals": ag_sources[code],
            }
        )
    cascade_alignment.sort(key=lambda item: (-item["relative_score"], item["code"]))

    for obj in OBJECTIVES:
        obj_code = obj["code"]
        for ag_code in obj["alignment_goals"]:
            contribution = (ag_weights.get(ag_code, 0.0) / max_ag) * 14.0
            scores[obj_code] += contribution
        if scores[obj_code] >= 22:
            drivers[obj_code].append("Cascada de Metas (DF2)")

    # --- 2. DF1 Estrategia Empresarial ---
    df1 = factors["DF1"]
    if float(df1.get("innovation", 3)) >= 4:
        _add_impact(scores, drivers, ["APO02", "APO04", "BAI02", "BAI03", "BAI05", "EDM02"], 12, "DF1: Innovación")
    if float(df1.get("client_service", 3)) >= 4:
        _add_impact(scores, drivers, ["APO08", "APO09", "APO11", "DSS01", "DSS02", "DSS04"], 11, "DF1: Servicio al cliente")
    if float(df1.get("growth", 3)) >= 4:
        _add_impact(scores, drivers, ["APO02", "APO03", "APO05", "BAI01", "BAI11", "EDM02"], 10, "DF1: Crecimiento")
    if float(df1.get("cost_leadership", 3)) >= 4:
        _add_impact(scores, drivers, ["APO06", "APO10", "BAI09", "EDM04", "MEA01"], 10, "DF1: Liderazgo en costos")

    # --- 3. DF3 Perfil de Riesgo ---
    df3 = factors["DF3"]
    sec_risk = float(df3.get("security_cyber", 3))
    if sec_risk >= 4:
        _add_impact(scores, drivers, ["APO12", "APO13", "DSS05", "EDM03", "BAI10"], (sec_risk - 2) * 9, "DF3: Riesgo cibernético")
    cont_risk = float(df3.get("service_disruption", 3))
    if cont_risk >= 4:
        _add_impact(scores, drivers, ["DSS04", "BAI04", "DSS01", "DSS02", "DSS03"], (cont_risk - 2) * 8, "DF3: Riesgo de continuidad")
    chg_risk = float(df3.get("change_failure", 3))
    if chg_risk >= 4:
        _add_impact(scores, drivers, ["BAI06", "BAI07", "BAI10", "BAI03", "APO11"], (chg_risk - 2) * 8, "DF3: Riesgo de cambios")
    reg_risk = float(df3.get("regulatory_noncompliance", 3))
    if reg_risk >= 4:
        _add_impact(scores, drivers, ["MEA03", "MEA02", "MEA04", "EDM01", "APO01", "DSS06"], (reg_risk - 2) * 8, "DF3: Riesgo regulatorio")
    tp_risk = float(df3.get("third_party", 3))
    if tp_risk >= 4:
        _add_impact(scores, drivers, ["APO10", "APO09", "DSS01", "APO12"], (tp_risk - 2) * 7, "DF3: Riesgo de proveedores")

    # --- 4. DF4 Problemas Relacionados con I&T ---
    df4 = factors["DF4"]
    if float(df4.get("security_incidents", 1)) >= 2:
        delta = 10 if float(df4.get("security_incidents", 1)) == 2 else 20
        _add_impact(scores, drivers, ["APO13", "DSS05", "APO12", "MEA02"], delta, "DF4: Incidentes de seguridad")
    if float(df4.get("failed_changes", 1)) >= 2:
        delta = 10 if float(df4.get("failed_changes", 1)) == 2 else 20
        _add_impact(scores, drivers, ["BAI06", "BAI07", "BAI10", "BAI03"], delta, "DF4: Cambios fallidos")
    if float(df4.get("service_outages", 1)) >= 2:
        delta = 10 if float(df4.get("service_outages", 1)) == 2 else 20
        _add_impact(scores, drivers, ["DSS04", "DSS01", "DSS02", "DSS03", "BAI04"], delta, "DF4: Interrupciones de servicio")
    if float(df4.get("audit_findings", 1)) >= 2:
        delta = 9 if float(df4.get("audit_findings", 1)) == 2 else 18
        _add_impact(scores, drivers, ["MEA03", "MEA02", "MEA04", "APO01", "EDM01"], delta, "DF4: Hallazgos de auditoría")
    if float(df4.get("shadow_it", 1)) >= 2:
        delta = 8 if float(df4.get("shadow_it", 1)) == 2 else 15
        _add_impact(scores, drivers, ["APO02", "APO05", "APO08", "EDM01", "EDM05"], delta, "DF4: Desalineamiento TI-Negocio")

    # --- 5. DF5 Panorama de Amenazas ---
    if factors["DF5"] == "high":
        _add_impact(scores, drivers, ["APO13", "DSS05", "DSS04", "APO12", "EDM03", "BAI10"], 14, "DF5: Amenazas altas")

    # --- 6. DF6 Requisitos de Cumplimiento ---
    if factors["DF6"] == "high":
        _add_impact(scores, drivers, ["MEA03", "MEA02", "MEA04", "APO01", "APO12", "APO13", "DSS06", "EDM01", "EDM03"], 15, "DF6: Cumplimiento alto")
    elif factors["DF6"] == "low":
        _add_impact(scores, drivers, ["MEA03", "MEA04"], -8, "DF6: Cumplimiento bajo")

    # --- 7. DF7 Rol de TI ---
    if factors["DF7"] == "strategic":
        _add_impact(scores, drivers, ["EDM01", "EDM02", "EDM03", "APO02", "APO03", "APO05", "BAI02", "DSS04", "MEA01"], 10, "DF7: TI Estratégica")
    elif factors["DF7"] == "turnaround":
        _add_impact(scores, drivers, ["APO02", "APO04", "BAI01", "BAI02", "BAI05", "BAI11"], 10, "DF7: TI en Transformación")
    elif factors["DF7"] == "factory":
        _add_impact(scores, drivers, ["DSS01", "DSS02", "DSS03", "DSS04", "BAI04", "BAI06"], 10, "DF7: TI Fábrica")

    # --- 8. DF8 Modelo de Abastecimiento ---
    if factors["DF8"] in ("hybrid", "outsourced"):
        delta = 8 if factors["DF8"] == "hybrid" else 16
        _add_impact(scores, drivers, ["APO09", "APO10", "DSS01", "MEA01"], delta, "DF8: Abastecimiento con terceros/nube")

    # --- 9. DF9 Métodos de Implementación ---
    if factors["DF9"] == "agile_devops":
        _add_impact(scores, drivers, ["BAI02", "BAI03", "BAI06", "BAI07", "BAI10", "APO04"], 11, "DF9: Ágil / DevOps")
    elif factors["DF9"] == "hybrid":
        _add_impact(scores, drivers, ["BAI01", "BAI06", "BAI07", "BAI11"], 6, "DF9: Implementación Híbrida")

    # --- 10. DF10 Estrategia de Adopción Tecnológica ---
    if factors["DF10"] == "first_mover":
        _add_impact(scores, drivers, ["APO02", "APO04", "APO03", "BAI02", "BAI03"], 10, "DF10: Pionero tecnológico")

    # Normalizar a escala COBIT (-100 a +100 centrada en la media, o 0 a 100 relativa)
    vals = list(scores.values())
    min_s = min(vals)
    max_s = max(vals)
    span = max(max_s - min_s, 1.0)

    prioritized: list[dict[str, Any]] = []
    for obj in OBJECTIVES:
        code = obj["code"]
        raw = scores[code]
        # Importancia relativa de -50 a +100 (estilo COBIT Design Toolkit)
        normalized = round(((raw - min_s) / span) * 100)
        relative_index = round(((raw - (min_s + span * 0.35)) / (span * 0.65)) * 100)
        relative_index = max(-100, min(100, relative_index))

        if normalized >= 78:
            target_level = 4
            priority_label = "Crítica"
        elif normalized >= 55:
            target_level = 3
            priority_label = "Alta"
        elif normalized >= 32:
            target_level = 2
            priority_label = "Media"
        else:
            target_level = 2
            priority_label = "Básica"

        # En entornos de muy alta exigencia, los top 3 objetivos críticos apuntan a nivel 4
        prioritized.append(
            {
                "code": code,
                "domain": obj["domain"],
                "area": obj["area"],
                "name": obj["name"],
                "score": normalized,
                "relative_index": relative_index,
                "priority_level": priority_label,
                "suggested_target_level": target_level,
                "alignment_goals": obj["alignment_goals"],
                "top_drivers": drivers[code][:4],
            }
        )

    prioritized.sort(key=lambda item: (-item["score"], item["code"]))

    return {
        "design_factors": factors,
        "cascade": {
            "enterprise_goals": [
                {
                    **g,
                    "priority": int(factors["DF2"].get(g["code"], 3)),
                    "mapped_alignment_goals": EG_TO_AG.get(g["code"], []),
                }
                for g in ENTERPRISE_GOALS
            ],
            "alignment_goals": cascade_alignment,
        },
        "prioritized_objectives": prioritized,
        "recommended_scope": [item["code"] for item in prioritized[:15]],
    }


GLOSSARY_CONCEPTS: list[dict[str, str]] = [
    {
        "term": "Gobierno de I&T Empresarial (EGIT)",
        "category": "Fundamentos",
        "definition": (
            "Disciplina liderada por el directorio que asegura que las necesidades de las partes "
            "interesadas se evalúen para definir metas equilibradas, se marque la dirección mediante "
            "priorización y toma de decisiones, y se monitoree el desempeño y cumplimiento."
        ),
    },
    {
        "term": "Gestión de I&T",
        "category": "Fundamentos",
        "definition": (
            "Planifica, construye, ejecuta y monitorea las actividades en alineamiento con la "
            "dirección establecida por el órgano de gobierno para alcanzar los objetivos empresariales."
        ),
    },
    {
        "term": "Cascada de Metas",
        "category": "Mecanismo clave",
        "definition": (
            "Mecanismo de COBIT 2019 que traduce las necesidades de las partes interesadas en Metas "
            "Empresariales (13), estas en Metas de Alineamiento (13) y finalmente en los 40 Objetivos "
            "de Gobierno y Gestión."
        ),
    },
    {
        "term": "Factores de Diseño (DF1–DF10)",
        "category": "Personalización",
        "definition": (
            "Variables contextuales que influyen en el diseño del sistema de gobierno de una "
            "organización (estrategia, perfil de riesgo, amenazas, cumplimiento, rol de TI, "
            "abastecimiento, etc.) para priorizar los objetivos COBIT."
        ),
    },
    {
        "term": "Objetivos de Gobierno y Gestión (40)",
        "category": "Modelo Core",
        "definition": (
            "Los 40 objetivos centrales del Modelo Core de COBIT 2019 agrupados en 5 dominios: "
            "EDM (5), APO (14), BAI (11), DSS (6) y MEA (4)."
        ),
    },
    {
        "term": "Componentes del Sistema de Gobierno",
        "category": "Modelo Core",
        "definition": (
            "Siete factores que contribuyen al buen funcionamiento del sistema de gobierno: Procesos, "
            "Estructuras organizativas, Flujos e ítems de información, Personas/habilidades/competencias, "
            "Principios/políticas/marcos, Cultura/ética/comportamiento, y Servicios/infraestructura/aplicaciones."
        ),
    },
    {
        "term": "Nivel de Capacidad (0 a 5)",
        "category": "Evaluación",
        "definition": (
            "Medida basada en CMMI que indica qué tan bien implementado y ejecutado está un proceso "
            "o actividad dentro de un objetivo COBIT, desde Nivel 0 (Incompleto) hasta Nivel 5 (Optimizado)."
        ),
    },
    {
        "term": "Nivel de Madurez",
        "category": "Evaluación",
        "definition": (
            "Medida de desempeño a nivel de área de enfoque o dominio que se alcanza cuando todos los "
            "objetivos contenidos logran el nivel de capacidad correspondiente."
        ),
    },
    {
        "term": "Escala de Calificación N / P / L / F",
        "category": "Evaluación",
        "definition": (
            "Escala estandarizada para evaluar el logro de prácticas: N (No logrado, 0–15%), "
            "P (Parcialmente logrado, 15–50%), L (Ampliamente logrado, 50–85%) y F (Totalmente logrado, 85–100%)."
        ),
    },
    {
        "term": "Brecha de Capacidad (Gap)",
        "category": "Diagnóstico",
        "definition": (
            "Diferencia numérica entre la Capacidad Objetivo definida según el contexto organizacional "
            "y la Capacidad Actual verificada con evidencias. Una brecha positiva origina un hallazgo y "
            "acciones en el Plan de Mejora."
        ),
    },
    {
        "term": "Evidencia de Auditoría",
        "category": "Aseguramiento",
        "definition": (
            "Registro documental, política aprobada, bitácora de sistema, acta o entrevista verificable "
            "que sustenta objetivamente la calificación asignada a una práctica u objetivo COBIT."
        ),
    },
    {
        "term": "Apetito y Tolerancia al Riesgo",
        "category": "Riesgo",
        "definition": (
            "El apetito define la cantidad de riesgo que la organización está dispuesta a aceptar en "
            "busca de valor; la tolerancia define las desviaciones aceptables respecto a dicho nivel."
        ),
    },
]

APPLICATION_GUIDES: list[dict[str, Any]] = [
    {
        "id": "guia-cascada",
        "title": "1. Cómo aplicar la Cascada de Metas COBIT 2019",
        "summary": "Conecta la estrategia del directorio con objetivos concretos de TI.",
        "steps": [
            "Identifica las necesidades de las partes interesadas (directorio, clientes, reguladores).",
            "Pondera las 13 Metas Empresariales (EG01–EG13) según el plan estratégico vigente.",
            "Deriva automáticamente las 13 Metas de Alineamiento (AG01–AG13) de mayor peso.",
            "Identifica qué objetivos de EDM, APO, BAI, DSS y MEA soportan dichas metas.",
        ],
    },
    {
        "id": "guia-factores",
        "title": "2. Diseño del Sistema de Gobierno con Factores de Diseño (DF1–DF10)",
        "summary": "Personaliza COBIT 2019 al tamaño, regulación y riesgo de tu empresa.",
        "steps": [
            "Completa el perfil organizacional y los 10 Factores de Diseño en el módulo de Caracterización.",
            "Analiza la puntuación relativa resultante para los 40 objetivos.",
            "Establece el Nivel de Capacidad Objetivo (usualmente 3 o 4 en objetivos críticos regulatorios).",
            "Selecciona los objetivos priorizados que entrarán en el alcance de la evaluación.",
        ],
    },
    {
        "id": "guia-evaluacion",
        "title": "3. Ejecución de Evaluación por Niveles de Capacidad y Evidencias",
        "summary": "Evalúa con rigor auditable usando la escala N/P/L/F y documentación verificable.",
        "steps": [
            "Para cada objetivo en alcance, revisa sus prácticas clave de gobierno o gestión.",
            "Asigna el grado de cumplimiento (N, P, L o F) y el nivel de capacidad alcanzado (0–5).",
            "Adjunta o referencia evidencias verificables (políticas, actas CAB, reportes DRP, logs SIEM).",
            "Revisa la brecha calculada (Capacidad Actual vs. Capacidad Objetivo) por dominio y objetivo.",
        ],
    },
    {
        "id": "guia-mejora",
        "title": "4. De los Hallazgos al Plan de Mejora y Reporte Ejecutivo",
        "summary": "Convierte las brechas en una hoja de ruta accionable para la alta dirección.",
        "steps": [
            "Genera hallazgos priorizados a partir de los objetivos con mayor brecha negativa.",
            "Define acciones concretas con responsable, plazo objetivo, prioridad y avance.",
            "Presenta el Radar de Madurez por Dominio y el comparativo de brechas en el módulo Reportes.",
            "Exporta el Informe Ejecutivo en Word (.docx) o PDF (.pdf) para el Comité de TI o auditoría.",
        ],
    },
]
