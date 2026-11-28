import json
import pandas as pd
import requests
from io import StringIO
from datetime import datetime
from pathlib import Path

URL_69B = "http://omawww.sat.gob.mx/cifras_sat/Documents/Listado_Completo_69-B.csv"
URL_EXIGIBLES = "http://omawww.sat.gob.mx/cifras_sat/Documents/Exigibles.csv"

PALABRAS_CLAVE = (
    "CONSTRUCTORA|PETROL|ENERG|HOTEL|TURIS|INMOBILIARIA|"
    "COMERCIALIZADORA|LOGISTICA|MEDICA|RESTAURANT|SERVICIOS|INGENIERIA"
)

def descargar_csv(url: str, skiprows: int = 0) -> pd.DataFrame:
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    resp = requests.get(url, headers=headers, timeout=45)
    resp.raise_for_status()
    contenido = resp.content.decode("latin-1", errors="ignore")
    df = pd.read_csv(StringIO(contenido), skiprows=skiprows)
    df.columns = [str(c).strip() for c in df.columns]
    return df

def obtener_datos_sat(ruta_public_data: Path) -> list:
    prospectos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    # 1. Procesar Lista 69-B (para buscador público + prospectos Presuntos)
    try:
        print("[SAT] Descargando Lista 69-B...")
        df_69b = descargar_csv(URL_69B, skiprows=2)
        col_rfc = [c for c in df_69b.columns if "RFC" in c.upper()][0]
        col_nom = [c for c in df_69b.columns if "NOMBRE" in c.upper()][0]
        col_sit = [c for c in df_69b.columns if "SITUACI" in c.upper()][0]
        col_fecha = df_69b.columns[4] if len(df_69b.columns) > 4 else col_sit

        # Exportar catálogo ligero para el buscador público de la Web App
        catalogo = df_69b[[col_rfc, col_nom, col_sit, col_fecha]].fillna("")
        catalogo.columns = ["rfc", "nombre", "situacion", "fecha"]
        ruta_69b = ruta_public_data / "lista_69b.json"
        catalogo.to_json(ruta_69b, orient="records", force_ascii=False)
        print(f"[SAT] Catálogo 69-B guardado ({len(catalogo)} registros).")

        # Filtrar Presuntos en sectores clave para el Panel Privado
        presuntos = df_69b[
            df_69b[col_sit].str.contains("Presunto", case=False, na=False) &
            df_69b[col_nom].str.contains(PALABRAS_CLAVE, case=False, na=False)
        ].head(50)

        for idx, row in presuntos.iterrows():
            prospectos.append({
                "id": f"69B-{row[col_rfc]}-{idx}",
                "empresa": str(row[col_nom]).strip(),
                "rfc": str(row[col_rfc]).strip(),
                "plaza": "Villahermosa",  # Nacional; el panel permite reasignar o buscar en Maps
                "fuente": "69-B Presunto",
                "urgencia": "Alta",
                "detalle": f"Publicado como PRESUNTO EFOS (15 días hábiles para desvirtuar). Ref: {row[col_fecha]}",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": ""
            })
    except Exception as e:
        print(f"[SAT 69-B] Error no crítico: {e}")

    # 2. Procesar Créditos Exigibles (Art. 69 CFF)
    try:
        print("[SAT] Descargando Créditos Exigibles (Art. 69)...")
        df_exig = descargar_csv(URL_EXIGIBLES, skiprows=0)
        col_rfc = [c for c in df_exig.columns if "RFC" in c.upper()][0]
        col_nom = [c for c in df_exig.columns if "RAZON" in c.upper() or "NOMBRE" in c.upper()][0]

        exigibles = df_exig[
            df_exig[col_nom].str.contains(PALABRAS_CLAVE, case=False, na=False)
        ].head(50)

        for idx, row in exigibles.iterrows():
            prospectos.append({
                "id": f"ART69-{row[col_rfc]}-{idx}",
                "empresa": str(row[col_nom]).strip(),
                "rfc": str(row[col_rfc]).strip(),
                "plaza": "Cancún",
                "fuente": "Art. 69 Exigible",
                "urgencia": "Alta",
                "detalle": "Crédito fiscal exigible publicado en Art. 69 CFF. Riesgo inminente de PAE / embargo.",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": ""
            })
    except Exception as e:
        print(f"[SAT Art. 69] Error no crítico: {e}")

    return prospectos
