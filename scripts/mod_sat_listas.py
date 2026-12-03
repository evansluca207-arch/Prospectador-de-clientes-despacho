import re
from datetime import datetime
from io import StringIO
from pathlib import Path

import pandas as pd
import requests
import urllib3

from mod_denue_inegi import buscar_contacto_denue

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

URLS_69B = [
    "http://omawww.sat.gob.mx/cifras_sat/Documents/Listado_Completo_69-B.csv",
    "https://omawww.sat.gob.mx/cifras_sat/Documents/Listado_Completo_69-B.csv",
]

URLS_EXIGIBLES = [
    "http://omawww.sat.gob.mx/cifras_sat/Documents/Exigibles.csv",
    "https://omawww.sat.gob.mx/cifras_sat/Documents/Exigibles.csv",
]

REGEX_TABASCO = (
    r"TABASCO|TABASQUE|VILLAHERMOSA|PARAISO|PARAÍSO|COMALCALCO|"
    r"MACUSPANA|TENOSIQUE|BALANCAN|BALANCÁN|OLMECA|CHONTALPA|CENTLA|HUIMANGUILLO"
)
REGEX_QROO = (
    r"QUINTANA|Q\.\s*ROO|Q\s+ROO|CANCUN|CANCÚN|PLAYA DEL CARMEN|"
    r"RIVIERA|CARIBE|CHETUMAL|COZUMEL|TULUM|ISLA MUJERES|MAYA|SOLIDARIDAD|PUERTO MORELOS|BACALAR"
)
REGEX_SURESTE = f"{REGEX_TABASCO}|{REGEX_QROO}|SURESTE|PENINSULA|PENÍNSULA|GOLFO"

REGEX_FECHA_DMY = re.compile(r"(\d{1,2})[/-](\d{1,2})[/-](\d{4})")
REGEX_FECHA_YMD = re.compile(r"(\d{4})[/-](\d{1,2})[/-](\d{1,2})")

MAX_DENUE_CALLS = 20


def descargar_csv_dinamico(urls: list) -> pd.DataFrame:
    """Descarga un CSV del SAT con respaldo https/http y detecta dinámicamente la fila de encabezado buscando 'RFC'."""
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        )
    }
    ultimo_error = None
    contenido = None

    for url in urls:
        try:
            resp = requests.get(url, headers=headers, timeout=60, verify=False)
            resp.raise_for_status()
            raw_bytes = resp.content
            try:
                contenido = raw_bytes.decode("utf-8-sig")
            except UnicodeDecodeError:
                contenido = raw_bytes.decode("latin-1", errors="ignore")
            if contenido and len(contenido.strip()) > 50:
                print(f"[SAT] Descargado correctamente desde {url}")
                break
        except Exception as e:
            ultimo_error = e
            print(f"[SAT] Falló descarga desde {url}: {e}")

    if not contenido:
        raise RuntimeError(f"No se pudo descargar el archivo SAT: {ultimo_error}")

    lineas = contenido.splitlines()
    fila_encabezado = 0
    for i, linea in enumerate(lineas[:25]):
        if re.search(r"(^|[,;\t\"'\s])RFC([,;\t\"'\s]|$)", linea, re.IGNORECASE):
            fila_encabezado = i
            break

    df = pd.read_csv(
        StringIO(contenido),
        skiprows=fila_encabezado,
        dtype=str,
        on_bad_lines="skip",
        keep_default_na=False,
    )
    df.columns = [str(c).strip() for c in df.columns]
    return df


def extraer_fecha_orden(texto: str) -> datetime:
    """Extrae fecha DD/MM/AAAA (o AAAA-MM-DD) mediante regex para ordenar sin descartar filas."""
    s = str(texto or "").strip()
    if not s:
        return datetime(1900, 1, 1)

    m = REGEX_FECHA_DMY.search(s)
    if m:
        dia, mes, anio = int(m.group(1)), int(m.group(2)), int(m.group(3))
        try:
            return datetime(anio, mes, dia)
        except ValueError:
            try:
                return datetime(anio, dia, mes)
            except ValueError:
                return datetime(1900, 1, 1)

    m_iso = REGEX_FECHA_YMD.search(s)
    if m_iso:
        anio, mes, dia = int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))
        try:
            return datetime(anio, mes, dia)
        except ValueError:
            return datetime(1900, 1, 1)

    return datetime(1900, 1, 1)


def extraer_texto_fecha(texto: str) -> str:
    """Devuelve la fecha DD/MM/AAAA encontrada en el texto o el texto limpio si no hay coincidencia."""
    s = str(texto or "").strip()
    if not s or s.lower() == "nan":
        return "N/D"
    m = REGEX_FECHA_DMY.search(s)
    if m:
        return f"{int(m.group(1)):02d}/{int(m.group(2)):02d}/{m.group(3)}"
    return s


def asignar_plaza(texto: str) -> tuple:
    t = str(texto or "").upper()
    if re.search(REGEX_QROO, t, re.IGNORECASE):
        return "Cancún", "23"
    if re.search(REGEX_TABASCO, t, re.IGNORECASE):
        return "Villahermosa", "27"
    if re.search(r"SURESTE|PENINSULA|PENÍNSULA|GOLFO", t, re.IGNORECASE):
        return "Villahermosa", "27"
    return "Nacional (Vigilancia EDOS)", "00"


def buscar_columna(columnas: list, patrones: list, fallback_idx: int = -1) -> str:
    for patron in patrones:
        for c in columnas:
            if re.search(patron, c, re.IGNORECASE):
                return c
    if 0 <= fallback_idx < len(columnas):
        return columnas[fallback_idx]
    return ""


def obtener_datos_sat(ruta_public_data: Path) -> list:
    prospectos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")
    denue_calls = 0

    def enriquecer_denue(nombre_empresa: str, entidad: str) -> dict:
        nonlocal denue_calls
        if denue_calls >= MAX_DENUE_CALLS or not nombre_empresa:
            return {}
        denue_calls += 1
        return buscar_contacto_denue(nombre_empresa, entidad)

    # 1. Lista 69-B: Catálogo completo + 25 Presuntos más recientes
    try:
        print("[SAT] Descargando Lista 69-B...")
        df_69b = descargar_csv_dinamico(URLS_69B)
        cols = list(df_69b.columns)

        col_rfc = buscar_columna(cols, [r"\bRFC\b"], 1)
        col_nom = buscar_columna(cols, [r"NOMBRE", r"RAZ[ÓO]N"], 2)
        col_sit = buscar_columna(cols, [r"SITUACI"], 3)
        col_oficio = buscar_columna(cols, [r"OFICIO.*PRESUNCI", r"PRESUNCI.*OFICIO", r"OFICIO"], 4)
        col_pub_sat = buscar_columna(
            cols,
            [r"PUBLICACI.*P[ÁA]GINA.*SAT.*PRESUNT", r"P[ÁA]GINA.*SAT", r"PUBLICACI.*SAT"],
            5,
        )
        col_pub_dof = buscar_columna(
            cols,
            [r"PUBLICACI.*DOF.*PRESUNT", r"\bDOF\b"],
            7,
        )

        # Guardar catálogo completo lista_69b.json para el verificador público
        catalogo_cols = [col_rfc, col_nom, col_sit]
        if col_oficio:
            catalogo_cols.append(col_oficio)
        catalogo = df_69b[catalogo_cols].copy()
        if len(catalogo_cols) == 3:
            catalogo["fecha"] = ""
        catalogo.columns = ["rfc", "nombre", "situacion", "fecha"]
        catalogo = catalogo[catalogo["rfc"].str.strip() != ""]
        catalogo.to_json(
            ruta_public_data / "lista_69b.json",
            orient="records",
            force_ascii=False,
        )
        print(f"[SAT 69-B] Catálogo guardado con {len(catalogo)} registros.")

        presuntos = df_69b[
            df_69b[col_sit].str.contains("Presunto", case=False, na=False)
        ].copy()

        # Extraer fecha más reciente entre Pub. SAT, Oficio y DOF sin descartar ninguna fila
        def fecha_fila_69b(row) -> datetime:
            candidatos = [
                extraer_fecha_orden(row[col_pub_sat]) if col_pub_sat else datetime(1900, 1, 1),
                extraer_fecha_orden(row[col_oficio]) if col_oficio else datetime(1900, 1, 1),
                extraer_fecha_orden(row[col_pub_dof]) if col_pub_dof else datetime(1900, 1, 1),
            ]
            return max(candidatos)

        if not presuntos.empty:
            presuntos["_dt"] = presuntos.apply(fecha_fila_69b, axis=1)
            presuntos["_es_sureste"] = presuntos[col_nom].str.contains(
                REGEX_SURESTE, case=False, na=False, regex=True
            )
            presuntos = presuntos.sort_values(by="_dt", ascending=False)

            regionales = presuntos[presuntos["_es_sureste"]].head(15)
            nacionales = presuntos[~presuntos["_es_sureste"]].head(25)
            seleccion_69b = (
                pd.concat([regionales, nacionales])
                .drop_duplicates(subset=[col_rfc])
                .head(25)
            )

            hoy_dt = datetime.now()
            for idx, row in seleccion_69b.iterrows():
                rfc = str(row[col_rfc]).strip()
                nombre = str(row[col_nom]).strip()
                if not rfc or not nombre:
                    continue

                es_regional = bool(row["_es_sureste"])
                plaza, entidad = asignar_plaza(nombre)
                contacto = {}
                if es_regional:
                    contacto = enriquecer_denue(nombre, entidad)

                oficio = str(row[col_oficio]).strip() if col_oficio else "N/D"
                pub_sat = extraer_texto_fecha(row[col_pub_sat]) if col_pub_sat else "N/D"
                pub_dof_raw = str(row[col_pub_dof]).strip() if col_pub_dof else ""
                pub_dof = extraer_texto_fecha(pub_dof_raw) if col_pub_dof else "N/D"
                sin_dof = (
                    not pub_dof_raw
                    or pub_dof_raw.lower() in {"nan", "n/d", "pendiente", "-", "none", "null"}
                    or extraer_fecha_orden(pub_dof_raw).year == 1900
                )

                dt_ref = row["_dt"]
                dias_desde_pub = (
                    (hoy_dt - dt_ref).days
                    if isinstance(dt_ref, datetime) and dt_ref.year > 1900
                    else 9999
                )

                if dias_desde_pub <= 25:
                    impugnable = True
                    urgencia = "Alta"
                    etapa_procesal = "Semáforo Verde · 69-B Plazo activo (15 días hábiles)"
                elif sin_dof and dias_desde_pub < 365:
                    impugnable = True
                    urgencia = "Alta"
                    etapa_procesal = "Semáforo Verde · 69-B sin DOF (Validar notificación/caducidad)"
                else:
                    impugnable = False
                    urgencia = "Media"
                    etapa_procesal = "Presunto rezagado · Revisar caducidad o amparo"

                dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""
                etiqueta_alcance = (
                    "PRESUNTO EFOS REGIONAL."
                    if es_regional
                    else "PRESUNTO EFOS NACIONAL (Vigilancia EDOS / clientes Sureste)."
                )

                prospectos.append({
                    "id": f"69B-{rfc}-{idx}",
                    "empresa": nombre,
                    "rfc": rfc,
                    "plaza": plaza,
                    "fuente": "69-B Presunto",
                    "urgencia": urgencia,
                    "impugnable": impugnable,
                    "etapa_procesal": etapa_procesal,
                    "detalle": (
                        f"{etiqueta_alcance} Oficio: {oficio or 'N/D'} | "
                        f"Pub. SAT: {pub_sat} | DOF: {pub_dof}{dir_txt}"
                    ),
                    "fecha_deteccion": fecha_hoy,
                    "telefono": contacto.get("telefono", ""),
                    "correo": contacto.get("correo", ""),
                })
            print(f"[SAT 69-B] {len(seleccion_69b)} Presuntos 69-B agregados.")
    except Exception as e:
        print(f"[SAT 69-B] Error: {e}")

    # 2. Art. 69 Créditos Exigibles: 20 más recientes de Tabasco y Quintana Roo
    try:
        print("[SAT] Descargando Créditos Exigibles (Art. 69)...")
        df_exig = descargar_csv_dinamico(URLS_EXIGIBLES)
        cols = list(df_exig.columns)

        col_rfc = buscar_columna(cols, [r"\bRFC\b"], 0)
        col_nom = buscar_columna(cols, [r"RAZ[ÓO]N", r"NOMBRE"], 1)
        col_ent = buscar_columna(cols, [r"ENTIDAD", r"ESTADO"], -1)
        col_fecha = buscar_columna(cols, [r"FECHA", r"PUBLICA"], -1)

        if col_ent:
            exigibles = df_exig[
                df_exig[col_ent].astype(str).str.contains(
                    r"TABASCO|QUINTANA", case=False, na=False, regex=True
                )
            ].copy()
        else:
            exigibles = df_exig[
                df_exig[col_nom].astype(str).str.contains(
                    REGEX_SURESTE, case=False, na=False, regex=True
                )
            ].copy()

        if not exigibles.empty:
            if col_fecha:
                exigibles["_dt"] = exigibles[col_fecha].apply(extraer_fecha_orden)
            else:
                # Si no hay columna de fecha explícita, buscar fecha en toda la fila
                exigibles["_dt"] = exigibles.apply(
                    lambda r: extraer_fecha_orden(" ".join(r.astype(str).tolist())),
                    axis=1,
                )

            exigibles = (
                exigibles.sort_values(by="_dt", ascending=False)
                .drop_duplicates(subset=[col_rfc])
                .head(20)
            )

            for idx, row in exigibles.iterrows():
                rfc = str(row[col_rfc]).strip()
                nombre = str(row[col_nom]).strip()
                if not rfc or not nombre:
                    continue

                texto_zona = f"{nombre} {row[col_ent]}" if col_ent else nombre
                plaza, entidad = asignar_plaza(texto_zona)
                if entidad == "00":
                    plaza, entidad = "Villahermosa", "27"

                contacto = enriquecer_denue(nombre, entidad)
                fecha_pub = (
                    extraer_texto_fecha(row[col_fecha])
                    if col_fecha
                    else (
                        row["_dt"].strftime("%d/%m/%Y")
                        if row["_dt"].year > 1900
                        else "N/D"
                    )
                )
                dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

                prospectos.append({
                    "id": f"ART69-{rfc}-{idx}",
                    "empresa": nombre,
                    "rfc": rfc,
                    "plaza": plaza,
                    "fuente": "Art. 69 Exigible",
                    "urgencia": "Alta",
                    "impugnable": False,
                    "etapa_procesal": "En cobro / Revisar notificación PAE",
                    "detalle": (
                        f"Crédito fiscal exigible (Art. 69 CFF). Pub: {fecha_pub}. "
                        f"Revisar legalidad de notificación y riesgo de embargo/PAE{dir_txt}"
                    ),
                    "fecha_deteccion": fecha_hoy,
                    "telefono": contacto.get("telefono", ""),
                    "correo": contacto.get("correo", ""),
                })
            print(
                f"[SAT Art. 69] {len(exigibles)} créditos exigibles de Tabasco/Q. Roo agregados "
                f"(consultas DENUE usadas: {denue_calls}/{MAX_DENUE_CALLS})."
            )
    except Exception as e:
        print(f"[SAT Art. 69] Error: {e}")

    return prospectos
