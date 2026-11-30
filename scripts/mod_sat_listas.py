import pandas as pd
import requests
from io import StringIO
from datetime import datetime
from pathlib import Path
from mod_denue_inegi import buscar_contacto_denue

URL_69B = "http://omawww.sat.gob.mx/cifras_sat/Documents/Listado_Completo_69-B.csv"
URL_EXIGIBLES = "http://omawww.sat.gob.mx/cifras_sat/Documents/Exigibles.csv"

REGEX_TABASCO = "TABASCO|TABASQUE|VILLAHERMOSA|PARAISO|COMALCALCO|CARDENAS|MACUSPANA|TENOSIQUE|BALANCAN|OLMECA|CHONTALPA"
REGEX_QROO = "QUINTANA|Q\\.\\s*ROO|Q\\sROO|CANCUN|CANCÚN|PLAYA DEL CARMEN|RIVIERA|CARIBE|CHETUMAL|COZUMEL|TULUM|ISLA MUJERES|MAYA"
REGEX_SURESTE = f"{REGEX_TABASCO}|{REGEX_QROO}|SURESTE|PENINSULA|GOLFO"

def descargar_csv(url: str, skiprows: int = 0) -> pd.DataFrame:
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    resp = requests.get(url, headers=headers, timeout=45)
    resp.raise_for_status()
    contenido = resp.content.decode("latin-1", errors="ignore")
    df = pd.read_csv(StringIO(contenido), skiprows=skiprows)
    df.columns = [str(c).strip() for c in df.columns]
    return df

def asignar_plaza(texto: str) -> tuple:
    t = str(texto).upper()
    if any(k in t for k in ["QUINTANA", "Q. ROO", "Q ROO", "CANCUN", "CANCÚN", "PLAYA", "RIVIERA", "CARIBE", "CHETUMAL", "COZUMEL", "TULUM", "MAYA"]):
        return "Cancún", "23"
    return "Villahermosa", "27"

def obtener_datos_sat(ruta_public_data: Path) -> list:
    prospectos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    # 1. Lista 69-B (Catálogo completo + Presuntos del Sureste)
    try:
        print("[SAT] Descargando Lista 69-B...")
        df_69b = descargar_csv(URL_69B, skiprows=2)
        col_rfc = [c for c in df_69b.columns if "RFC" in c.upper()][0]
        col_nom = [c for c in df_69b.columns if "NOMBRE" in c.upper()][0]
        col_sit = [c for c in df_69b.columns if "SITUACI" in c.upper()][0]
        col_oficio = df_69b.columns[4] if len(df_69b.columns) > 4 else ""
        col_pub_sat = df_69b.columns[5] if len(df_69b.columns) > 5 else ""
        col_pub_dof = df_69b.columns[7] if len(df_69b.columns) > 7 else ""

        catalogo = df_69b[[col_rfc, col_nom, col_sit, col_oficio]].fillna("")
        catalogo.columns = ["rfc", "nombre", "situacion", "fecha"]
        catalogo.to_json(ruta_public_data / "lista_69b.json", orient="records", force_ascii=False)

        presuntos = df_69b[
            df_69b[col_sit].str.contains("Presunto", case=False, na=False) &
            df_69b[col_nom].str.contains(REGEX_SURESTE, case=False, na=False)
        ].head(40)

        for idx, row in presuntos.iterrows():
            nombre = str(row[col_nom]).strip()
            plaza, entidad = asignar_plaza(nombre)
            contacto = buscar_contacto_denue(nombre, entidad)
            oficio = str(row[col_oficio]).strip() if col_oficio else "N/D"
            pub_sat = str(row[col_pub_sat]).strip() if col_pub_sat else "N/D"
            pub_dof = str(row[col_pub_dof]).strip() if col_pub_dof else "Pendiente"
            dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

            prospectos.append({
                "id": f"69B-{row[col_rfc]}-{idx}",
                "empresa": nombre,
                "rfc": str(row[col_rfc]).strip(),
                "plaza": plaza,
                "fuente": "69-B Presunto",
                "urgencia": "Alta",
                "detalle": f"PRESUNTO EFOS (15 días hábiles). Oficio: {oficio} | Pub. SAT: {pub_sat} | DOF: {pub_dof}{dir_txt}",
                "fecha_deteccion": fecha_hoy,
                "telefono": contacto.get("telefono", ""),
                "correo": contacto.get("correo", "")
            })
    except Exception as e:
        print(f"[SAT 69-B] Error: {e}")

    # 2. Art. 69 Créditos Exigibles (Filtrado por Tabasco y Q. Roo)
    try:
        print("[SAT] Descargando Créditos Exigibles (Art. 69)...")
        df_exig = descargar_csv(URL_EXIGIBLES, skiprows=0)
        col_rfc = [c for c in df_exig.columns if "RFC" in c.upper()][0]
        col_nom = [c for c in df_exig.columns if "RAZON" in c.upper() or "NOMBRE" in c.upper()][0]
        cols_ent = [c for c in df_exig.columns if "ENTIDAD" in c.upper()]
        cols_fecha = [c for c in df_exig.columns if "FECHA" in c.upper() or "PUBLICA" in c.upper()]

        if cols_ent:
            filtro = df_exig[cols_ent[0]].astype(str).str.contains("TABASCO|QUINTANA", case=False, na=False)
            exigibles = df_exig[filtro].head(40)
        else:
            exigibles = df_exig[df_exig[col_nom].str.contains(REGEX_SURESTE, case=False, na=False)].head(40)

        for idx, row in exigibles.iterrows():
            nombre = str(row[col_nom]).strip()
            texto_zona = f"{nombre} {row[cols_ent[0]]}" if cols_ent else nombre
            plaza, entidad = asignar_plaza(texto_zona)
            contacto = buscar_contacto_denue(nombre, entidad)
            fecha_pub = str(row[cols_fecha[0]]).strip() if cols_fecha else "Vigente"
            dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

            prospectos.append({
                "id": f"ART69-{row[col_rfc]}-{idx}",
                "empresa": nombre,
                "rfc": str(row[col_rfc]).strip(),
                "plaza": plaza,
                "fuente": "Art. 69 Exigible",
                "urgencia": "Alta",
                "detalle": f"Crédito fiscal exigible (Art. 69 CFF). Pub: {fecha_pub}. Riesgo de PAE/embargo{dir_txt}",
                "fecha_deteccion": fecha_hoy,
                "telefono": contacto.get("telefono", ""),
                "correo": contacto.get("correo", "")
            })
    except Exception as e:
        print(f"[SAT Art. 69] Error: {e}")

    return prospectos
