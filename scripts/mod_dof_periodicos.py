import re
import html
import requests
from datetime import datetime
from mod_denue_inegi import buscar_contacto_denue

KEYWORDS_IMPUGNABLES = [
    "edicto", "notificación por edictos", "oficio de observaciones",
    "última acta parcial", "69-b", "presunto", "crédito fiscal",
    "auditoría", "visita domiciliaria", "facultades de comprobación",
    "resolución determinante", "requerimiento de pago", "inmovilización",
    "servicio de administración tributaria", "sat", "imss", "infonavit", "satq"
]

KEYWORDS_FIRMES_EXCLUIR = [
    "crédito firme", "sentencia definitiva", "causado estado",
    "condonado", "cancelado por incosteabilidad"
]

KEYWORDS_SURESTE = [
    "tabasco", "villahermosa", "quintana roo", "cancún", "cancun",
    "playa del carmen", "chetumal", "cozumel", "tulum", "paraíso",
    "comalcalco", "cárdenas", "sureste", "península"
]

FUENTES_PERIODICOS = [
    {
        "plaza": "Villahermosa",
        "nombre": "Periódico Oficial de Tabasco",
        "url": "https://tabasco.gob.mx/PeriodicoOficial",
        "entidad": "27"
    },
    {
        "plaza": "Cancún",
        "nombre": "Periódico Oficial de Quintana Roo",
        "url": "http://po.segob.qroo.gob.mx/sitiopo/MicroPO.php",
        "entidad": "23"
    }
]

def limpiar_html(raw: str) -> str:
    sin_tags = re.sub(r"<[^>]+>", " ", raw)
    return re.sub(r"\s+", " ", html.unescape(sin_tags)).strip()

def detectar_plaza_texto(texto: str) -> tuple:
    t = texto.lower()
    if any(k in t for k in ["quintana roo", "cancún", "cancun", "playa del carmen", "chetumal", "cozumel", "tulum", "satq"]):
        return "Cancún", "23"
    if any(k in t for k in ["tabasco", "villahermosa", "paraíso", "comalcalco", "cárdenas"]):
        return "Villahermosa", "27"
    return "Nacional (DOF)", "00"

def clasificar_etapa(texto: str) -> tuple:
    t = texto.lower()
    if any(k in t for k in KEYWORDS_FIRMES_EXCLUIR):
        return False, "Crédito firme / Excluido"
    if "69-b" in t or "presunto" in t:
        return True, "Impugnable · 69-B Presunto (15 días hábiles)"
    if "edicto" in t:
        return True, "Impugnable · Notificación por Edictos (Plazo activo)"
    if any(k in t for k in ["oficio de observaciones", "última acta parcial", "visita domiciliaria", "facultades de comprobación", "auditoría"]):
        return True, "Impugnable · Auditoría en curso (Desvirtuar hechos)"
    return True, "Impugnable · Acto fiscal recién publicado (30 días hábiles)"

def extraer_empresa_o_titulo(texto: str) -> str:
    match_sa = re.search(r"([A-ZÁÉÍÓÚÑ0-9\s,\.&-]{4,60}\b(?:S\.?A\.?\s*DE\s*C\.?V\.?|S\.?\s*DE\s*R\.?L\.?\s*DE\s*C\.?V\.?|S\.?C\.?|S\.?A\.?P\.?I\.?))", texto)
    if match_sa:
        return match_sa.group(1).strip()
    return texto[:95].strip()

def obtener_avisos_dof_periodicos() -> list:
    hallazgos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}

    # 1. Diario Oficial de la Federación (Edición del día)
    try:
        print("[DOF] Consultando edición del día...")
        resp = requests.get("https://www.dof.gob.mx/index.php", headers=headers, timeout=30)
        if resp.status_code == 200:
            enlaces = re.findall(r'<a[^>]+href="([^"]*nota_detalle\.php\?codigo=\d+[^"]*)"[^>]*>(.*?)</a>', resp.text, re.IGNORECASE | re.DOTALL)
            vistos = set()
            for href, raw_titulo in enlaces:
                titulo = limpiar_html(raw_titulo)
                t_lower = titulo.lower()
                if not titulo or titulo in vistos:
                    continue
                es_fiscal = any(k in t_lower for k in KEYWORDS_IMPUGNABLES)
                if not es_fiscal:
                    continue
                impugnable, etapa = clasificar_etapa(titulo)
                if not impugnable:
                    continue

                vistos.add(titulo)
                plaza, entidad = detectar_plaza_texto(titulo)
                es_regional = any(k in t_lower for k in KEYWORDS_SURESTE)
                link = href if href.startswith("http") else f"https://www.dof.gob.mx/{href.lstrip('/')}"
                empresa = extraer_empresa_o_titulo(titulo)
                contacto = buscar_contacto_denue(empresa, entidad) if es_regional else {}
                dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

                hallazgos.append({
                    "id": f"DOF-{abs(hash(titulo)) % 1000000}",
                    "empresa": empresa,
                    "rfc": "Publicación DOF",
                    "plaza": plaza,
                    "fuente": "DOF / Periódicos Oficiales",
                    "urgencia": "Alta" if es_regional or "69-b" in t_lower or "edicto" in t_lower else "Media",
                    "impugnable": True,
                    "etapa_procesal": etapa,
                    "detalle": f"DOF hoy: {titulo[:220]} | Enlace: {link}{dir_txt}",
                    "fecha_deteccion": fecha_hoy,
                    "telefono": contacto.get("telefono", ""),
                    "correo": contacto.get("correo", "")
                })
                if len(hallazgos) >= 25:
                    break
    except Exception as e:
        print(f"[DOF] Error: {e}")

    # 2. Periódicos Oficiales de Tabasco y Quintana Roo
    for po in FUENTES_PERIODICOS:
        detectados_po = 0
        try:
            r = requests.get(po["url"], headers=headers, timeout=20, verify=False)
            if r.status_code == 200:
                bloques = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', r.text, re.IGNORECASE | re.DOTALL)
                for href, raw_txt in bloques:
                    txt = limpiar_html(raw_txt)
                    t_low = txt.lower()
                    if len(txt) < 12:
                        continue
                    if any(k in t_low for k in KEYWORDS_IMPUGNABLES):
                        impugnable, etapa = clasificar_etapa(txt)
                        if not impugnable:
                            continue
                        detectados_po += 1
                        empresa = extraer_empresa_o_titulo(txt)
                        contacto = buscar_contacto_denue(empresa, po["entidad"])
                        hallazgos.append({
                            "id": f"PO-{po['plaza'][:3]}-{abs(hash(txt)) % 1000000}",
                            "empresa": empresa,
                            "rfc": po["nombre"],
                            "plaza": po["plaza"],
                            "fuente": "DOF / Periódicos Oficiales",
                            "urgencia": "Alta",
                            "impugnable": True,
                            "etapa_procesal": etapa,
                            "detalle": f"{po['nombre']}: {txt[:200]} | Portal: {po['url']}",
                            "fecha_deteccion": fecha_hoy,
                            "telefono": contacto.get("telefono", ""),
                            "correo": contacto.get("correo", "")
                        })
                        if detectados_po >= 10:
                            break
        except Exception as e:
            print(f"[{po['nombre']}] Error: {e}")

        if detectados_po == 0:
            hallazgos.append({
                "id": f"PO-DIR-{po['plaza'][:3]}-{fecha_hoy}",
                "empresa": f"Edición Reciente: {po['nombre']}",
                "rfc": "Consulta Estatal",
                "plaza": po["plaza"],
                "fuente": "DOF / Periódicos Oficiales",
                "urgencia": "Media",
                "impugnable": True,
                "etapa_procesal": "Monitoreo diario de edictos estatales",
                "detalle": f"Sin avisos fiscales en portada HTML hoy (edictos suelen venir dentro del PDF del suplemento). Revisar en: {po['url']}",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": ""
            })

    print(f"[DOF/PO] {len(hallazgos)} registros obtenidos.")
    return hallazgos
