import json
import pandas as pd
from pathlib import Path
from datetime import datetime

from mod_sat_listas import obtener_datos_sat
from mod_denue_inegi import obtener_prospectos_denue
from mod_estrados import monitorear_estrados

def main():
    raiz = Path(__file__).resolve().parent.parent
    ruta_public_data = raiz / "public" / "data"
    ruta_public_data.mkdir(parents=True, exist_ok=True)

    print("=== Iniciando Radar Fiscal Tabasco & Quintana Roo ===")
    prospectos_totales = []

    prospectos_totales.extend(monitorear_estrados())
    prospectos_totales.extend(obtener_datos_sat(ruta_public_data))
    prospectos_totales.extend(obtener_prospectos_denue())

    # Eliminar duplicados por ID
    vistos = set()
    prospectos_limpios = []
    for p in prospectos_totales:
        if p["id"] not in vistos:
            vistos.add(p["id"])
            prospectos_limpios.append(p)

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
