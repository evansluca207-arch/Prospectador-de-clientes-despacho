from datetime import datetime
from playwright.sync_api import sync_playwright

PALABRAS_URGENTES = [
    "crédito fiscal", "determina", "oficio de observaciones",
    "última acta parcial", "mandamiento de ejecución", "embargo"
]

PORTALES_ESTRADOS = [
    {
        "plaza": "Villahermosa",
        "nombre": "Estrados SAT (Tabasco 1) / Finanzas Tabasco",
        "url": "https://www.sat.gob.mx/aplicacion/operacion/77770/consulta-las-notificaciones-por-estrados"
    },
    {
        "plaza": "Cancún",
        "nombre": "Estrados SAT (Quintana Roo 2) / SATQ",
        "url": "https://www.satq.qroo.gob.mx/"
    }
]

def monitorear_estrados() -> list:
    hallazgos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()

            for portal in PORTALES_ESTRADOS:
                try:
                    page.goto(portal["url"], timeout=25000)
                    texto_pagina = page.inner_text("body").lower()

                    # Detectar si hay CAPTCHA o bloqueo
                    if "captcha" in texto_pagina or "no soy un robot" in texto_pagina:
                        hallazgos.append({
                            "id": f"EST-REV-{portal['plaza']}-{fecha_hoy}",
                            "empresa": f"Revisión Manual Requerida: {portal['nombre']}",
                            "rfc": "Portal con CAPTCHA",
                            "plaza": portal["plaza"],
                            "fuente": "Estrados",
                            "urgencia": "Media",
                            "detalle": f"El portal presenta CAPTCHA hoy. Abre el enlace para revisión rápida de acuerdos: {portal['url']}",
                            "fecha_deteccion": fecha_hoy,
                            "telefono": "",
                            "correo": ""
                        })
                        continue

                    # Buscar coincidencias de palabras clave en acuerdos visibles
                    coincidencias = [k for k in PALABRAS_URGENTES if k in texto_pagina]
                    if coincidencias:
                        hallazgos.append({
                            "id": f"EST-HIT-{portal['plaza']}-{fecha_hoy}",
                            "empresa": f"Nuevos Acuerdos en {portal['nombre']}",
                            "rfc": "Revisar listado",
                            "plaza": portal["plaza"],
                            "fuente": "Estrados",
                            "urgencia": "Alta",
                            "detalle": f"Términos detectados hoy: {', '.join(coincidencias)}. Consultar: {portal['url']}",
                            "fecha_deteccion": fecha_hoy,
                            "telefono": "",
                            "correo": ""
                        })
                except Exception as e:
                    print(f"[Estrados {portal['plaza']}] No accesible hoy: {e}")

            browser.close()
    except Exception as e:
        print(f"[Playwright] Error general: {e}")

    return hallazgos
