import json
import pandas as pd
from pathlib import Path
from datetime import datetime

from mod_sat_listas import obtener_datos_sat
from mod_denue_inegi import obtener_prospectos_denue
from mod_estrados import monitorear_estrados
from mod_dof_periodicos import obtener_avisos_dof_periodicos


def normalizar_etapa_impugnable(prospecto: dict) -> dict:
    """Asegura que cada registro incluya 'impugnable' y 'etapa_procesal'."""
    fuente = str(prospecto.get("fuente", "")).strip()

    if fuente == "69-B Presunto":
        prospecto["impugnable"] = True
        prospecto.setdefault(
            "etapa_procesal",
            "Impugnable · 69-B Presunto (15 días hábiles)",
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
        prospecto["etapa_procesal"] = "En cobro / Revisar notificación PAE"
    elif fuente == "DENUE Preventivo":
        prospecto["impugnable"] = False
        prospecto["etapa_procesal"] = "Preventivo · Auditoría / Blindaje"
    else:
        prospecto["impugnable"] = bool(prospecto.get("impugnable", False))
        prospecto.setdefault("etapa_procesal", "Revisión preliminar")

    return prospecto


def prioridad_orden(prospecto: dict) -> tuple:
    urgencia = str(prospecto.get("urgencia", "")).strip().lower()
    rank_urgencia = 0 if urgencia == "alta" else (1 if urgencia == "media" else 2)
    return (
        0 if prospecto.get("impugnable") is True else 1,
        rank_urgencia,
    )


def main():
    raiz = Path(__file__).resolve().parent.parent
    ruta_public_data = raiz / "public" / "data"
    ruta_public_data.mkdir(parents=True, exist_ok=True)

    print("=== Iniciando Radar Fiscal Tabasco & Quintana Roo ===")
    prospectos_totales = []

    prospectos_totales.extend(monitorear_estrados())
    prospectos_totales.extend(obtener_avisos_dof_periodicos())
    prospectos_totales.extend(obtener_datos_sat(ruta_public_data))
    prospectos_totales.extend(obtener_prospectos_denue())

    # Eliminar duplicados por ID y etiquetar etapa procesal / impugnabilidad
    vistos = set()
    prospectos_limpios = []
    for p in prospectos_totales:
        if p["id"] not in vistos:
            vistos.add(p["id"])
            prospectos_limpios.append(normalizar_etapa_impugnable(p))

    # Ordenar primero los casos impugnables (no firmes), luego urgencia Alta y después el resto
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
