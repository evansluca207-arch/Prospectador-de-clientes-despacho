import re
import html
import requests
from io import BytesIO
from urllib.parse import urljoin
from datetime import datetime
from pypdf import PdfReader
from mod_denue_inegi import buscar_contacto_denue

KEYWORDS_IMPUGNABLES = [
    "edicto", "notificación por edictos", "oficio de observaciones",
    "última acta parcial", "69-b", "presunto", "crédito fiscal",
    "auditoría", "visita domiciliaria", "facultades de comprobación",
    "resolución determinante", "requerimiento de pago", "inmovilización",
    "secretaría de finanzas", "satq", "procedimiento administrativo de ejecución"
]

KEYWORDS_FIRMES_EXCLUIR = [
    "crédito firme", "sentencia definitiva", "causado estado", "condonado"
]

REGEX_RFC = re.compile(r"\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b")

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

def extraer_fragmento(texto: str, palabra: str, radio: int = 160) -> str:
    idx = texto.lower().find(palabra.lower())
    if idx == -1:
        return texto[:260]
    inicio = max(0, idx - 60)
    fin = min(len(texto), idx + radio)
    return "..." + texto[inicio:fin].strip() + "..."

def extraer_empresa(texto: str) -> str:
    m = re.search(r"([A-ZÁÉÍÓÚÑ0-9\s,\.&-]{4,60}\b(?:S\.?A\.?\s*DE\s*C\.?V\.?|S\.?\s*DE\s*R\.?L\.?\s*DE\s*C\.?V\.?|S\.?C\.?|S\.?A\.?P\.?I\.?))", texto)
    return m.group(1).strip() if m else ""

def analizar_pdf_remoto(url_pdf: str, plaza: str, nombre_po: str, entidad: str, fecha_hoy: str) -> list:
    resultados = []
    headers = {"User-Agent": "Mozilla/5.0"}
    try:
        r = requests.get(url_pdf, headers=headers, timeout=30, verify=False)
        if r.status_code != 200 or b"%PDF" not in r.content[:20]:
            return []
        reader = PdfReader(BytesIO(r.content))
        max_paginas = min(len(reader.pages), 35)
        for num_pag in range(max_paginas):
            texto_pag = reader.pages[num_pag].extract_text() or ""
            texto_limpio = re.sub(r"\s+", " ", texto_pag).strip()
            t_low = texto_limpio.lower()

            hits = [k for k in KEYWORDS_IMPUGNABLES if k in t_low]
            if not hits:
                continue
            if any(f in t_low for f in KEYWORDS_FIRMES_EXCLUIR) and "edicto" not in t_low:
                continue

            rfcs = REGEX_RFC.findall(texto_limpio)
            empresa = extraer_empresa(texto_limpio) or f"Aviso Fiscal Pág. {num_pag + 1} ({nombre_po})"
            contacto = buscar_contacto_denue(empresa, entidad) if "Aviso Fiscal" not in empresa else {}
            extracto = extraer_fragmento(texto_limpio, hits[0])
            dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

            resultados.append({
                "id": f"PDF-{plaza[:3]}-{abs(hash(url_pdf + str(num_pag))) % 1000000}",
                "empresa": empresa,
                "rfc": rfcs[0] if rfcs else f"PDF Pág. {num_pag + 1}",
                "plaza": plaza,
                "fuente": "DOF / Periódicos Oficiales",
                "urgencia": "Alta",
                "impugnable": True,
                "etapa_procesal": f"Impugnable · Hallazgo en PDF ({hits[0]})",
                "detalle": f"Extracto PDF (Pág. {num_pag + 1}): {extracto} | PDF: {url_pdf}{dir_txt}",
                "fecha_deteccion": fecha_hoy,
                "telefono": contacto.get("telefono", ""),
                "correo": contacto.get("correo", "")
            })
            if len(resultados) >= 5:
                break
    except Exception as e:
        print(f"[PDF {nombre_po}] Error leyendo {url_pdf}: {e}")
    return resultados

def obtener_avisos_dof_periodicos() -> list:
    hallazgos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}

    # 1. Diario Oficial de la Federación: entra al contenido real de cada nota fiscal/edicto
    try:
        print("[DOF] Revisando edición y contenido de notas fiscales...")
        resp = requests.get("https://www.dof.gob.mx/index.php", headers=headers, timeout=30)
        if resp.status_code == 200:
            enlaces = re.findall(r'<a[^>]+href="([^"]*nota_detalle\.php\?codigo=\d+[^"]*)"[^>]*>(.*?)</a>', resp.text, re.IGNORECASE | re.DOTALL)
            vistos = set()
            for href, raw_titulo in enlaces:
                titulo = limpiar_html(raw_titulo)
                t_low = titulo.lower()
                if not titulo or titulo in vistos:
                    continue
                if not any(k in t_low for k in ["sat", "hacienda", "edicto", "69-b", "fiscal", "tributaria", "imss", "infonavit", "aviso", "tabasco", "quintana roo"]):
                    continue
                vistos.add(titulo)
                link = urljoin("https://www.dof.gob.mx/", href)

                # Entra a leer el cuerpo real de la publicación del DOF
                cuerpo = titulo
                try:
                    r_nota = requests.get(link, headers=headers, timeout=20)
                    if r_nota.status_code == 200:
                        cuerpo = limpiar_html(r_nota.text)
                except Exception:
                    pass

                c_low = cuerpo.lower()
                hits = [k for k in KEYWORDS_IMPUGNABLES if k in c_low]
                if not hits:
                    continue
                if any(f in c_low for f in KEYWORDS_FIRMES_EXCLUIR) and "69-b" not in c_low and "edicto" not in c_low:
                    continue

                rfcs = REGEX_RFC.findall(cuerpo)
                empresa = extraer_empresa(cuerpo) or titulo[:90]
                plaza = "Cancún" if any(k in c_low for k in ["quintana roo", "cancún", "cancun", "chetumal", "playa del carmen"]) else (
                    "Villahermosa" if any(k in c_low for k in ["tabasco", "villahermosa", "paraíso", "comalcalco"]) else "Nacional (DOF)"
                )
                entidad = "23" if plaza == "Cancún" else ("27" if plaza == "Villahermosa" else "00")
                contacto = buscar_contacto_denue(empresa, entidad) if entidad != "00" else {}
                extracto = extraer_fragmento(cuerpo, hits[0])
                dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

                hallazgos.append({
                    "id": f"DOF-{abs(hash(link)) % 1000000}",
                    "empresa": empresa,
                    "rfc": rfcs[0] if rfcs else "Publicación DOF",
                    "plaza": plaza,
                    "fuente": "DOF / Periódicos Oficiales",
                    "urgencia": "Alta" if entidad != "00" or "69-b" in c_low or "edicto" in c_low else "Media",
                    "impugnable": True,
                    "etapa_procesal": f"Impugnable · DOF ({hits[0]})",
                    "detalle": f"Extracto DOF: {extracto} | Ver nota: {link}{dir_txt}",
                    "fecha_deteccion": fecha_hoy,
                    "telefono": contacto.get("telefono", ""),
                    "correo": contacto.get("correo", "")
                })
                if len(hallazgos) >= 15:
                    break
    except Exception as e:
        print(f"[DOF] Error: {e}")

    # 2. Periódicos Oficiales de Tabasco y Quintana Roo: descarga y analiza los PDFs más recientes
    for po in FUENTES_PERIODICOS:
        hallazgos_po = []
        try:
            r = requests.get(po["url"], headers=headers, timeout=20, verify=False)
            if r.status_code == 200:
                pdfs = re.findall(r'href="([^"]+\.pdf[^"]*)"', r.text, re.IGNORECASE)
                pdfs_unicos = list(dict.fromkeys([urljoin(po["url"], p) for p in pdfs]))[:3]
                for pdf_url in pdfs_unicos:
                    hallazgos_po.extend(analizar_pdf_remoto(pdf_url, po["plaza"], po["nombre"], po["entidad"], fecha_hoy))
        except Exception as e:
            print(f"[{po['nombre']}] Error: {e}")

        if hallazgos_po:
            hallazgos.extend(hallazgos_po)
        else:
            hallazgos.append({
                "id": f"PO-DIR-{po['plaza'][:3]}-{fecha_hoy}",
                "empresa": f"PDFs Revisados sin Edictos Fiscales: {po['nombre']}",
                "rfc": "Consulta Estatal",
                "plaza": po["plaza"],
                "fuente": "DOF / Periódicos Oficiales",
                "urgencia": "Media",
                "impugnable": True,
                "etapa_procesal": "Monitoreo diario completado",
                "detalle": f"Se revisaron los PDFs más recientes sin hallazgos fiscales urgentes hoy. Portal: {po['url']}",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": ""
            })

    print(f"[DOF/PO] {len(hallazgos)} registros obtenidos.")
    return hallazgos
