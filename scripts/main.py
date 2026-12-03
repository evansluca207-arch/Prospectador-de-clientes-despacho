import json
from datetime import datetime
from pathlib import Path

import pandas as pd

from mod_dof_periodicos import obtener_avisos_dof_periodicos
from mod_estrados import monitorear_estrados
from mod_sat_listas import obtener_datos_sat


def es_tarjeta_acceso_directo(prospecto: dict) -> bool:
    """Identifica tarjetas informativas de acceso directo (Portal Oficial / Consulta Estatal)."""
    rfc = str(prospecto.get("rfc", "")).strip().lower()
    pid = str(prospecto.get("id", "")).strip().upper()
    return (
        rfc in {"portal oficial", "consulta estatal"}
        or pid.startswith("EST-DIR-")
        or pid.startswith("PO-DIR-")
    )


def normalizar_etapa_impugnable(prospecto: dict) -> dict:
    """Asegura que cada registro incluya 'impugnable' y 'etapa_procesal' respetando el semáforo de origen."""
    fuente = str(prospecto.get("fuente", "")).strip()

    if es_tarjeta_acceso_directo(prospecto):
        prospecto["impugnable"] = False
        prospecto.setdefault("etapa_procesal", "Acceso directo a portal oficial")
        return prospecto

    if fuente == "69-B Presunto":
        if "impugnable" not in prospecto:
            prospecto["impugnable"] = True
        prospecto.setdefault(
            "etapa_procesal",
            "Semáforo Verde · 69-B Plazo activo (15 días hábiles)",
        )
    elif fuente == "Estrados":
        prospecto["impugnable"] = bool(prospecto.get("impugnable", True))
        prospecto.setdefault(
            "etapa_procesal",
            "Impugnable · Notificación por estrados activa",
        )
    elif fuente == "DOF / Periódicos Oficiales":
        prospecto["impugnable"] = bool(prospecto.get("impugnable", True))
        prospecto.setdefault(
            "etapa_procesal",
            "Impugnable · Publicación oficial activa",
        )
    elif fuente == "Art. 69 Exigible":
        prospecto["impugnable"] = False
        prospecto.setdefault(
            "etapa_procesal",
            "En cobro / Revisar notificación PAE",
        )
    else:
        prospecto["impugnable"] = bool(prospecto.get("impugnable", False))
        prospecto.setdefault("etapa_procesal", "Revisión preliminar")

    return prospecto


def es_plaza_regional(prospecto: dict) -> bool:
    """Determina si el prospecto corresponde directamente a Tabasco (Villahermosa) o Quintana Roo (Cancún)."""
    plaza = str(prospecto.get("plaza", "")).strip().lower()
    return any(k in plaza for k in ("villahermosa", "tabasco", "cancún", "cancun", "quintana"))


def prioridad_orden(prospecto: dict) -> tuple:
    """
    Orden inteligente en radar_prospectos.json:
    0) Prospectos reales impugnables de Villahermosa / Cancún.
    1) Otros prospectos reales impugnables (ej. DOF nacional / 69-B plazo activo nacional).
    2) Art. 69 Exigibles y presuntos rezagados (no impugnables reales).
    3) Tarjetas de acceso directo ('Portal Oficial' / 'Consulta Estatal') al final.
    """
    es_directo = es_tarjeta_acceso_directo(prospecto)
    es_imp = prospecto.get("impugnable") is True
    es_reg = es_plaza_regional(prospecto)

    if es_directo:
        nivel = 3
    elif es_imp and es_reg:
        nivel = 0
    elif es_imp:
        nivel = 1
    else:
        nivel = 2

    urgencia = str(prospecto.get("urgencia", "")).strip().lower()
    rank_urgencia = 0 if urgencia == "alta" else (1 if urgencia == "media" else 2)
    return (nivel, 0 if es_reg else 1, rank_urgencia)


def main():
    raiz = Path(__file__).resolve().parent.parent
    ruta_public_data = raiz / "public" / "data"
    ruta_public_data.mkdir(parents=True, exist_ok=True)

    print("=== Iniciando Radar Fiscal Tabasco & Quintana Roo ===")
    prospectos_totales = []

    prospectos_totales.extend(obtener_datos_sat(ruta_public_data))
    prospectos_totales.extend(obtener_avisos_dof_periodicos())
    prospectos_totales.extend(monitorear_estrados())

    # Eliminar duplicados por ID y etiquetar etapa procesal / impugnabilidad
    vistos = set()
    prospectos_limpios = []
    for p in prospectos_totales:
        if p["id"] not in vistos:
            vistos.add(p["id"])
            prospectos_limpios.append(normalizar_etapa_impugnable(p))

    # Ordenar: primero prospectos reales impugnables de Tabasco/Q. Roo, y al final tarjetas de acceso directo
    prospectos_limpios.sort(key=prioridad_orden)

    # 1. Guardar JSON para la Web App (Panel Privado)
    ruta_json = ruta_public_data / "radar_prospectos.json"
    with open(ruta_json, "w", encoding="utf-8") as f:
        json.dump(prospectos_limpios, f, ensure_ascii=False, indent=2)

    # 2. Guardar respaldo en Excel
    if prospectos_limpios:
        fecha = datetime.now().strftime("%Y-%m-%d")
        ruta_excel = raiz / "scripts" / f"respaldo_prospectos_{fecha}.xlsx"
        pd.DataFrame(prospectos_limpios).to_excel(ruta_excel, index=False)

    print(f"=== Finalizado: {len(prospectos_limpios)} prospectos guardados en {ruta_json} ===")


if __name__ == "__main__":
    main()
