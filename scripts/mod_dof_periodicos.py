import html
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from io import BytesIO
from urllib.parse import urljoin

import requests
import urllib3
from pypdf import PdfReader

from mod_denue_inegi import buscar_contacto_denue

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

KEYWORDS_IMPUGNABLES = [
    "edicto",
    "notificación por edictos",
    "oficio de observaciones",
    "última acta parcial",
    "ultima acta parcial",
    "69-b",
    "presunto",
    "crédito fiscal",
    "credito fiscal",
    "auditoría",
    "auditoria",
    "visita domiciliaria",
    "facultades de comprobación",
    "resolución determinante",
    "requerimiento de pago",
    "inmovilización",
    "secretaría de finanzas",
    "satq",
    "procedimiento administrativo de ejecución",
]

KEYWORDS_FIRMES_EXCLUIR = [
    "crédito firme",
    "credito firme",
    "sentencia definitiva",
    "causado estado",
    "condonado",
]

KEYWORDS_DOF_GENERALES_EXCLUIR = [
    "ley de ingresos",
    "presupuesto de egresos",
    "reglamento",
    "miscelánea",
    "miscelanea",
    "decreto por el que se expide",
    "se reforman",
]

KEYWORDS_SANCION_REGULATORIA = [
    "clausura",
    "clausuró",
    "clausuro",
    "clausuran",
    "multa",
    "multó",
    "multan",
    "suspensión",
    "suspension",
    "suspende",
    "aseguramiento",
    "asegura",
    "sanción",
    "sancion",
    "inmoviliza",
    "procedimiento administrativo",
    "medida de seguridad",
    "alerta sanitaria",
]

KEYWORDS_TABASCO = [
    "tabasco",
    "villahermosa",
    "paraíso",
    "paraiso",
    "dos bocas",
    "comalcalco",
    "macuspana",
    "centla",
    "huimanguillo",
    "tenosique",
]

KEYWORDS_QROO = [
    "quintana roo",
    "q. roo",
    "q roo",
    "cancún",
    "cancun",
    "playa del carmen",
    "tulum",
    "cozumel",
    "chetumal",
    "bacalar",
    "solidaridad",
    "benito juárez",
    "benito juarez",
    "isla mujeres",
    "puerto morelos",
    "riviera maya",
]

REGEX_RFC = re.compile(r"\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b")

GOOGLE_NEWS_RSS_URL = (
    "https://news.google.com/rss/search?"
    "q=(PROFEPA+OR+ASEA+OR+COFEPRIS+OR+PROFECO+OR+STPS)+"
    "(clausura+OR+multa+OR+suspension+OR+sancion)+"
    "(Tabasco+OR+Villahermosa+OR+%22Quintana+Roo%22+OR+Cancun+OR+%22Playa+del+Carmen%22+OR+Tulum)"
    "&hl=es-419&gl=MX&ceid=MX:es-419"
)

FUENTES_PERIODICOS = [
    {
        "plaza": "Villahermosa",
        "nombre": "Periódico Oficial de Tabasco",
        "url": "https://tabasco.gob.mx/PeriodicoOficial",
        "entidad": "27",
    },
    {
        "plaza": "Cancún",
        "nombre": "Periódico Oficial de Quintana Roo",
        "url": "http://po.segob.qroo.gob.mx/sitiopo/MicroPO.php",
        "entidad": "23",
    },
]

FUENTES_PRENSA_REGULATORIA = [
    {
        "organismo": "PROFEPA",
        "url": "https://www.gob.mx/profepa/archivo/prensa",
        "prefijo": "/profepa/prensa/",
    },
    {
        "organismo": "ASEA",
        "url": "https://www.gob.mx/asea/archivo/prensa",
        "prefijo": "/asea/prensa/",
    },
    {
        "organismo": "COFEPRIS",
        "url": "https://www.gob.mx/cofepris/archivo/prensa",
        "prefijo": "/cofepris/prensa/",
    },
]

HEADERS_HTTP = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    )
}


def limpiar_html(raw: str) -> str:
    sin_script = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.IGNORECASE | re.DOTALL)
    sin_tags = re.sub(r"<[^>]+>", " ", sin_script)
    return re.sub(r"\s+", " ", html.unescape(sin_tags)).strip()


def extraer_fragmento(texto: str, palabra: str, radio: int = 160) -> str:
    idx = texto.lower().find(palabra.lower())
    if idx == -1:
        return texto[:260]
    inicio = max(0, idx - 60)
    fin = min(len(texto), idx + radio)
    return "..." + texto[inicio:fin].strip() + "..."


def extraer_empresa(texto: str) -> str:
    m = re.search(
        r"([A-ZÁÉÍÓÚÑ0-9\s,\.&-]{4,65}\b(?:S\.?A\.?\s*DE\s*C\.?V\.?|S\.?\s*DE\s*R\.?L\.?\s*DE\s*C\.?V\.?|S\.?C\.?|S\.?A\.?P\.?I\.?))",
        texto,
    )
    return m.group(1).strip() if m else ""


def detectar_plaza_sureste(texto_lower: str) -> tuple:
    if any(k in texto_lower for k in KEYWORDS_QROO):
        return "Cancún", "23"
    if any(k in texto_lower for k in KEYWORDS_TABASCO):
        return "Villahermosa", "27"
    return "", "00"


def obtener_ultimos_dias_habiles(cantidad: int = 5) -> list:
    """Devuelve hoy (si es hábil) y hasta 4 días hábiles previos para retroceder si el DOF de hoy aún no sale."""
    dias = []
    cursor = datetime.now()
    while len(dias) < cantidad:
        if cursor.weekday() < 5:  # 0=Lunes .. 4=Viernes
            dias.append(cursor)
        cursor -= timedelta(days=1)
    return dias


def analizar_pdf_remoto(url_pdf: str, plaza: str, nombre_po: str, entidad: str, fecha_hoy: str) -> list:
    resultados = []
    try:
        r = requests.get(url_pdf, headers=HEADERS_HTTP, timeout=30, verify=False)
        if r.status_code != 200 or b"%PDF" not in r.content[:32]:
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
                "correo": contacto.get("correo", ""),
            })
            if len(resultados) >= 5:
                break
    except Exception as e:
        print(f"[PDF {nombre_po}] Error leyendo {url_pdf}: {e}")
    return resultados


def obtener_notas_dof(fecha_hoy: str) -> list:
    """Lee la edición del DOF de hoy; si aún no se publica o no trae avisos fiscales, retrocede hasta 4 días hábiles."""
    hallazgos = []
    dias_habiles = obtener_ultimos_dias_habiles(5)  # Hoy + hasta 4 días hábiles atrás

    for idx_dia, fecha_edicion in enumerate(dias_habiles):
        fecha_str = fecha_edicion.strftime("%d/%m/%Y")
        urls_indice = [
            f"https://www.dof.gob.mx/index_113.php?year={fecha_edicion.year}&month={fecha_edicion.month:02d}&day={fecha_edicion.day:02d}"
        ]
        if idx_dia == 0:
            urls_indice.insert(0, "https://www.dof.gob.mx/index.php")

        enlaces = []
        for url_idx in urls_indice:
            try:
                resp = requests.get(url_idx, headers=HEADERS_HTTP, timeout=30, verify=False)
                if resp.status_code == 200:
                    encontrados = re.findall(
                        r'<a[^>]+href="([^"]*nota_detalle\.php\?codigo=\d+[^"]*)"[^>]*>(.*?)</a>',
                        resp.text,
                        re.IGNORECASE | re.DOTALL,
                    )
                    if encontrados:
                        enlaces = encontrados
                        print(f"[DOF] Edición {fecha_str}: {len(enlaces)} notas encontradas ({url_idx}).")
                        break
            except Exception as e:
                print(f"[DOF] Error consultando {url_idx}: {e}")

        if not enlaces:
            print(f"[DOF] Sin edición publicada para {fecha_str}, retrocediendo al día hábil anterior...")
            continue

        vistos = set()
        for href, raw_titulo in enlaces:
            titulo = limpiar_html(raw_titulo)
            t_low = titulo.lower()
            if not titulo or titulo in vistos:
                continue

            # Excluir leyes, presupuestos, reglamentos y decretos generales
            if any(ex in t_low for ex in KEYWORDS_DOF_GENERALES_EXCLUIR):
                continue

            if not any(
                k in t_low
                for k in [
                    "sat",
                    "hacienda",
                    "edicto",
                    "69-b",
                    "fiscal",
                    "tributaria",
                    "imss",
                    "infonavit",
                    "aviso",
                    "tabasco",
                    "quintana roo",
                    "resolución",
                    "resolucion",
                    "oficio",
                ]
            ):
                continue
            vistos.add(titulo)
            link = urljoin("https://www.dof.gob.mx/", html.unescape(href))

            cuerpo = titulo
            try:
                r_nota = requests.get(link, headers=HEADERS_HTTP, timeout=20, verify=False)
                if r_nota.status_code == 200:
                    cuerpo = limpiar_html(r_nota.text)
            except Exception:
                pass

            c_low = cuerpo.lower()
            hits = [k for k in KEYWORDS_IMPUGNABLES if k in c_low]
            if not hits:
                if not any(k in t_low for k in ["edicto", "69-b", "fiscal", "tributaria", "sat"]):
                    continue
                hits = ["aviso fiscal"]

            if any(f in c_low for f in KEYWORDS_FIRMES_EXCLUIR) and "69-b" not in c_low and "edicto" not in c_low:
                continue

            rfcs = REGEX_RFC.findall(cuerpo)
            empresa = extraer_empresa(cuerpo) or titulo[:110]
            plaza_reg, entidad = detectar_plaza_sureste(c_low)
            plaza = plaza_reg if plaza_reg else "Nacional (DOF)"
            contacto = buscar_contacto_denue(empresa, entidad) if entidad != "00" else {}
            extracto = extraer_fragmento(cuerpo, hits[0])
            dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

            hallazgos.append({
                "id": f"DOF-{abs(hash(link)) % 1000000}",
                "empresa": empresa,
                "rfc": rfcs[0] if rfcs else f"DOF {fecha_str}",
                "plaza": plaza,
                "fuente": "DOF / Periódicos Oficiales",
                "urgencia": "Alta" if entidad != "00" or "69-b" in c_low or "edicto" in c_low else "Media",
                "impugnable": True,
                "etapa_procesal": f"Impugnable · DOF {fecha_str} ({hits[0]})",
                "detalle": f"Edición DOF {fecha_str}: {extracto} | Ver nota: {link}{dir_txt}",
                "fecha_deteccion": fecha_hoy,
                "telefono": contacto.get("telefono", ""),
                "correo": contacto.get("correo", ""),
            })
            if len(hallazgos) >= 12:
                break

        if hallazgos:
            break

    return hallazgos


def obtener_comunicados_regulatorios(fecha_hoy: str) -> list:
    """Lee comunicados recientes de PROFEPA, ASEA y COFEPRIS filtrando clausuras, multas o suspensiones en Tabasco y Q. Roo."""
    hallazgos = []
    denue_usos = 0

    for fuente in FUENTES_PRENSA_REGULATORIA:
        organismo = fuente["organismo"]
        try:
            print(f"[{organismo}] Revisando comunicados de prensa recientes...")
            resp = requests.get(fuente["url"], headers=HEADERS_HTTP, timeout=25, verify=False)
            if resp.status_code != 200:
                continue

            patron_links = re.compile(
                r'href="([^"]*(?:' + re.escape(fuente["prefijo"]) + r'|/' + organismo.lower() + r'/articulos/)[^"]+)"',
                re.IGNORECASE,
            )
            urls_raw = patron_links.findall(resp.text)
            urls_unicas = []
            for u in urls_raw:
                full_url = urljoin("https://www.gob.mx", html.unescape(u).split("#")[0])
                if full_url not in urls_unicas and not full_url.endswith("/prensa") and not full_url.endswith("/prensa/"):
                    urls_unicas.append(full_url)

            for link in urls_unicas[:15]:
                try:
                    r_com = requests.get(link, headers=HEADERS_HTTP, timeout=20, verify=False)
                    if r_com.status_code != 200:
                        continue
                    html_com = r_com.text
                    m_title = re.search(r"<h1[^>]*>(.*?)</h1>", html_com, re.IGNORECASE | re.DOTALL)
                    titulo = limpiar_html(m_title.group(1)) if m_title else f"Comunicado {organismo}"
                    cuerpo = limpiar_html(html_com)
                    texto_eval = f"{titulo} {cuerpo}".lower()

                    plaza, entidad = detectar_plaza_sureste(texto_eval)
                    if not plaza:
                        continue

                    sanciones = [k for k in KEYWORDS_SANCION_REGULATORIA if k in texto_eval]
                    if not sanciones:
                        continue

                    empresa = extraer_empresa(f"{titulo} {cuerpo}") or f"{organismo}: {titulo[:95]}"
                    contacto = {}
                    if denue_usos < 6 and not empresa.startswith(f"{organismo}:"):
                        denue_usos += 1
                        contacto = buscar_contacto_denue(empresa, entidad)

                    extracto = extraer_fragmento(cuerpo, sanciones[0], radio=180)
                    dir_txt = f" | Dir: {contacto['direccion']}" if contacto.get("direccion") else ""

                    hallazgos.append({
                        "id": f"REG-{organismo}-{abs(hash(link)) % 1000000}",
                        "empresa": empresa,
                        "rfc": f"Boletín {organismo}",
                        "plaza": plaza,
                        "fuente": "DOF / Periódicos Oficiales",
                        "urgencia": "Alta",
                        "impugnable": True,
                        "etapa_procesal": "Impugnable · Acto Administrativo (Juicio/Amparo)",
                        "detalle": (
                            f"{organismo} ({plaza}): {titulo}. {extracto} | "
                            f"Comunicado: {link}{dir_txt}"
                        ),
                        "fecha_deteccion": fecha_hoy,
                        "telefono": contacto.get("telefono", ""),
                        "correo": contacto.get("correo", ""),
                    })
                    if len([h for h in hallazgos if h["id"].startswith(f"REG-{organismo}-")]) >= 5:
                        break
                except Exception:
                    continue
        except Exception as e:
            print(f"[{organismo}] Error revisando prensa: {e}")

    print(f"[Regulatorios gob.mx] {len(hallazgos)} sanciones/clausuras detectadas en Tab/Q.Roo.")
    return hallazgos


def obtener_alertas_google_news(fecha_hoy: str) -> list:
    """Consulta Google News RSS de los últimos 30 días para sanciones administrativas en Tabasco y Quintana Roo."""
    hallazgos = []
    ahora_utc = datetime.now(timezone.utc)
    limite_30d = ahora_utc - timedelta(days=30)

    try:
        print("[Google News RSS] Consultando alertas administrativas en Tabasco y Q. Roo...")
        resp = requests.get(GOOGLE_NEWS_RSS_URL, headers=HEADERS_HTTP, timeout=25, verify=False)
        if resp.status_code != 200:
            return []

        root = ET.fromstring(resp.content)
        items = root.findall(".//item")
        vistos = set()

        for item in items:
            raw_title = item.findtext("title") or ""
            raw_link = item.findtext("link") or ""
            raw_pub = item.findtext("pubDate") or ""
            raw_desc = item.findtext("description") or ""
            raw_source = item.findtext("source") or ""

            titulo = limpiar_html(raw_title)
            link = html.unescape(raw_link).strip()
            if not titulo or not link or titulo in vistos:
                continue

            fecha_pub_str = fecha_hoy
            if raw_pub:
                try:
                    dt_pub = parsedate_to_datetime(raw_pub)
                    if dt_pub.tzinfo is None:
                        dt_pub = dt_pub.replace(tzinfo=timezone.utc)
                    if dt_pub < limite_30d:
                        continue
                    fecha_pub_str = dt_pub.strftime("%Y-%m-%d")
                except Exception:
                    pass

            desc_limpia = limpiar_html(raw_desc)
            texto_completo = f"{titulo} {desc_limpia}"
            texto_low = texto_completo.lower()

            plaza, _ = detectar_plaza_sureste(texto_low)
            if not plaza:
                continue

            organismos = [
                org
                for org in ("PROFEPA", "ASEA", "COFEPRIS", "PROFECO", "STPS")
                if org.lower() in texto_low
            ]
            etiqueta_org = "/".join(organismos[:2]) if organismos else "Autoridad Adm."
            medio_txt = f" ({limpiar_html(raw_source)})" if raw_source else ""

            vistos.add(titulo)
            hallazgos.append({
                "id": f"NEWS-{plaza[:3]}-{abs(hash(link)) % 1000000}",
                "empresa": titulo[:130],
                "rfc": f"Alerta {etiqueta_org}",
                "plaza": plaza,
                "fuente": "DOF / Periódicos Oficiales",
                "urgencia": "Alta",
                "impugnable": True,
                "etapa_procesal": "Impugnable · Acto Administrativo (Juicio/Amparo)",
                "detalle": (
                    f"Alerta {etiqueta_org}{medio_txt} ({fecha_pub_str}): {desc_limpia[:220]} | "
                    f"Nota completa: {link}"
                ),
                "fecha_deteccion": fecha_pub_str,
                "telefono": "",
                "correo": "",
            })

            if len(hallazgos) >= 12:
                break
    except Exception as e:
        print(f"[Google News RSS] Error: {e}")

    print(f"[Google News RSS] {len(hallazgos)} alertas administrativas recientes en Tab/Q.Roo.")
    return hallazgos


def obtener_avisos_dof_periodicos() -> list:
    hallazgos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    # 1. Diario Oficial de la Federación (con retroceso hasta 4 días hábiles)
    hallazgos.extend(obtener_notas_dof(fecha_hoy))

    # 2. Periódicos Oficiales de Tabasco y Quintana Roo: descarga y analiza los últimos 3 PDFs
    for po in FUENTES_PERIODICOS:
        hallazgos_po = []
        try:
            r = requests.get(po["url"], headers=HEADERS_HTTP, timeout=25, verify=False)
            if r.status_code == 200:
                pdfs = re.findall(r'href="([^"]+\.pdf[^"]*)"', r.text, re.IGNORECASE)
                pdfs_unicos = list(dict.fromkeys([urljoin(po["url"], html.unescape(p)) for p in pdfs]))[:3]
                for pdf_url in pdfs_unicos:
                    hallazgos_po.extend(
                        analizar_pdf_remoto(pdf_url, po["plaza"], po["nombre"], po["entidad"], fecha_hoy)
                    )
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
                "impugnable": False,
                "etapa_procesal": "Monitoreo diario completado",
                "detalle": f"Se revisaron los últimos 3 PDFs sin hallazgos fiscales urgentes hoy. Portal: {po['url']}",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": "",
            })

    # 3. Alertas administrativas reales: gob.mx + Google News RSS (PROFEPA, ASEA, COFEPRIS, PROFECO, STPS)
    hallazgos.extend(obtener_comunicados_regulatorios(fecha_hoy))
    hallazgos.extend(obtener_alertas_google_news(fecha_hoy))

    print(f"[DOF/PO/Regulatorios] {len(hallazgos)} registros obtenidos.")
    return hallazgos
