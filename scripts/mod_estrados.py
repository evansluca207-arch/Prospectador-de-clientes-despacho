import os
import re
import base64
import requests
from datetime import datetime
from playwright.sync_api import sync_playwright

ACTOS_IMPUGNABLES = [
    "oficio de observaciones", "última acta parcial", "ultima acta parcial",
    "determina", "resolución determinante", "presunto", "69-b",
    "inicio de facultades", "revisión de gabinete", "requerimiento",
    "citatorio", "edicto", "crédito fiscal", "credito fiscal"
]

ACTOS_FIRMES = ["sentencia definitiva", "crédito firme", "credito firme", "cancelado", "condonado"]

PORTALES_ESTRADOS = [
    {
        "plaza": "Villahermosa",
        "nombre": "Estrados SAT (Tabasco 1)",
        "url": "https://www.sat.gob.mx/aplicacion/operacion/77770/consulta-las-notificaciones-por-estrados"
    },
    {
        "plaza": "Cancún",
        "nombre": "Estrados SATQ (Quintana Roo)",
        "url": "https://www.satq.qroo.gob.mx/"
    }
]

def resolver_captcha_gemini(imagen_bytes: bytes) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return ""
    b64 = base64.b64encode(imagen_bytes).decode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    payload = {
        "contents": [{
            "parts": [
                {"text": "Lee exactamente los caracteres alfanuméricos de este CAPTCHA. Responde ÚNICAMENTE con los caracteres exactos, sin espacios ni explicaciones."},
                {"inline_data": {"mime_type": "image/png", "data": b64}}
            ]
        }]
    }
    try:
        r = requests.post(url, json=payload, timeout=20)
        if r.status_code == 200:
            texto = r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            return re.sub(r"[^A-Za-z0-9]", "", texto)
    except Exception as e:
        print(f"[CAPTCHA Gemini] Error: {e}")
    return ""

def monitorear_estrados() -> list:
    hallazgos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    for portal in PORTALES_ESTRADOS:
        encontrado = False
        motivo_fallback = "El portal bloqueó IP extranjera o requiere revisión directa."
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                context = browser.new_context(ignore_https_errors=True)
                page = context.new_page()
                page.goto(portal["url"], timeout=25000, wait_until="domcontentloaded")

                # Intenta resolver CAPTCHA si detecta imagen + input de captcha (hasta 3 intentos)
                for _ in range(3):
                    img_captcha = page.locator("img[src*='captcha' i], img[id*='captcha' i], img[alt*='captcha' i]").first
                    inp_captcha = page.locator("input[name*='captcha' i], input[id*='captcha' i], input[placeholder*='código' i]").first
                    if img_captcha.count() > 0 and inp_captcha.count() > 0:
                        codigo = resolver_captcha_gemini(img_captcha.screenshot())
                        if codigo:
                            inp_captcha.fill(codigo)
                            btn = page.locator("button[type='submit'], input[type='submit'], button:has-text('Buscar'), button:has-text('Consultar')").first
                            if btn.count() > 0:
                                btn.click()
                                page.wait_for_timeout(3000)
                        else:
                            motivo_fallback = "Falta GEMINI_API_KEY o CAPTCHA ilegible."
                            break
                    else:
                        break

                texto = page.inner_text("body")
                texto_lower = texto.lower()
                context.close()
                browser.close()

                coincidencias = [k for k in ACTOS_IMPUGNABLES if k in texto_lower]
                es_firme = any(f in texto_lower for f in ACTOS_FIRMES) and not coincidencias

                if coincidencias and not es_firme:
                    encontrado = True
                    hallazgos.append({
                        "id": f"EST-IMP-{portal['plaza']}-{fecha_hoy}",
                        "empresa": f"Estrados Impugnables: {portal['nombre']}",
                        "rfc": "Ver listado estrados",
                        "plaza": portal["plaza"],
                        "fuente": "Estrados",
                        "urgencia": "Alta",
                        "impugnable": True,
                        "etapa_procesal": "Impugnable · Notificación por estrados activa",
                        "detalle": f"Actos controvertibles detectados hoy ({', '.join(coincidencias[:4])}). Revisar acuerdo en: {portal['url']}",
                        "fecha_deteccion": fecha_hoy,
                        "telefono": "",
                        "correo": ""
                    })
        except Exception as e:
            print(f"[Estrados {portal['plaza']}] Timeout/Bloqueo: {e}")

        if not encontrado:
            hallazgos.append({
                "id": f"EST-DIR-{portal['plaza']}-{fecha_hoy}",
                "empresa": f"Revisión Diaria: {portal['nombre']}",
                "rfc": "Portal Oficial",
                "plaza": portal["plaza"],
                "fuente": "Estrados",
                "urgencia": "Media",
                "impugnable": False,
                "etapa_procesal": "Verificación manual de estrados (IP México)",
                "detalle": f"{motivo_fallback} Abrir portal oficial: {portal['url']}",
                "fecha_deteccion": fecha_hoy,
                "telefono": "",
                "correo": ""
            })

    return hallazgos
