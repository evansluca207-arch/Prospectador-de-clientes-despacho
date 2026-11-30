from datetime import datetime
from playwright.sync_api import sync_playwright

PALABRAS_URGENTES = [
    "crédito fiscal", "determina", "oficio de observaciones",
    "última acta parcial", "mandamiento de ejecución", "embargo"
]

PORTALES_ESTRADOS = [
    {
        "plaza": "Villahermosa",
        "nombre": "Estrados SAT (Tabasco 1) y Finanzas Tabasco",
        "url": "https://www.sat.gob.mx/aplicacion/operacion/77770/consulta-las-notificaciones-por-estrados"
    },
    {
        "plaza": "Cancún",
        "nombre": "Estrados SAT (Quintana Roo 2) y SATQ",
        "url": "https://www.satq.qroo.gob.mx/"
    }
]

def monitorear_estrados() -> list:
    hallazgos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    for portal in PORTALES_ESTRADOS:
        encontrado = False
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                page = browser.new_page()
                page.goto(portal["url"], timeout=20000)
                texto = page.inner_text("body").lower()
                browser.close()

                coincidencias = [k for k in PALABRAS_URGENTES if k in texto]
                if coincidencias:
                    encontrado = True
                    hallazgos.append({
                        "id": f"EST-HIT-{portal['plaza']}-{fecha_hoy}",
                        "empresa": f"Acuerdos Detectados: {portal['nombre']}",
                        "rfc": "Revisión Estrados",
                        "plaza": portal["plaza"],
                        "fuente": "Estrados",
                        "urgencia": "Alta",
                        "detalle": f"Términos detectados hoy: {', '.join(coincidencias)}. Abrir portal: {portal['url']}",
                        "fecha_deteccion": fecha_hoy,
                        "telefono": "",
                        "correo": ""
                    })
        except Exception as e:
            print(f"[Estrados {portal['plaza']}] Bloqueo/Timeout: {e}")

        if not encontrado:
            hallazgos.append({
                "id": f"EST-DIR-{portal['plaza']}-{fecha_hoy}",
                "empresa": f"Acceso Diario: {portal['nombre']}",
                "rfc": "Portal Oficial",
                "plaza": portal["plaza"],
                "fuente": "Estrados",
                "urgencia": "Media",
                "detalle": f"El portal requiere validación CAPTCHA o IP mexicana. Revisa acuerdos del día en: {portal['url']}",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": ""
            })

    return hallazgos
