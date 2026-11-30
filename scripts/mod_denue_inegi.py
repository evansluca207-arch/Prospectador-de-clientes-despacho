import os
import re
import requests
from datetime import datetime

PLAZAS = {
    "Villahermosa": {"entidad": "27", "giros": ["constructora", "petroleo", "comercializadora", "servicios"]},
    "Cancún": {"entidad": "23", "giros": ["hotel", "inmobiliaria", "restaurante", "turismo"]}
}

def limpiar_nombre_busqueda(nombre: str) -> str:
    limpio = re.sub(r"\b(SA DE CV|S DE RL DE CV|SC|SA|SAPI|CV|RL|DE)\b", "", nombre.upper())
    limpio = re.sub(r"[^A-Z0-9\s]", " ", limpio)
    palabras = [p for p in limpio.split() if len(p) > 2][:3]
    return " ".join(palabras) if palabras else nombre[:20]

def buscar_contacto_denue(nombre_empresa: str, entidad: str = "00") -> dict:
    """Busca teléfono, correo y dirección de una empresa detectada en el SAT."""
    token = os.getenv("INEGI_TOKEN", "").strip()
    if not token:
        return {}
    termino = limpiar_nombre_busqueda(nombre_empresa)
    if not termino:
        return {}
    url = f"https://www.inegi.org.mx/app/api/denue/v1/consulta/BuscarEntidad/{termino}/{entidad}/1/3/{token}"
    try:
        resp = requests.get(url, timeout=15)
        if resp.status_code == 200:
            datos = resp.json()
            if isinstance(datos, list) and len(datos) > 0:
                item = datos[0]
                direccion = ", ".join(filter(None, [
                    item.get("Calle", "").strip(),
                    item.get("Colonia", "").strip(),
                    item.get("Ubicacion", "").strip()
                ]))
                return {
                    "telefono": str(item.get("Telefono", "")).strip(),
                    "correo": str(item.get("Correo_e", "")).strip(),
                    "direccion": direccion
                }
    except Exception:
        pass
    return {}

def obtener_prospectos_denue() -> list:
    token = os.getenv("INEGI_TOKEN", "").strip()
    if not token:
        print("[DENUE] Variable INEGI_TOKEN no configurada en GitHub Secrets.")
        return []

    prospectos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    for plaza, config in PLAZAS.items():
        for giro in config["giros"]:
            url = (
                f"https://www.inegi.org.mx/app/api/denue/v1/consulta/BuscarEntidad/"
                f"{giro}/{config['entidad']}/1/15/{token}"
            )
            try:
                resp = requests.get(url, timeout=30)
                if resp.status_code != 200:
                    continue
                datos = resp.json()
                if not isinstance(datos, list):
                    continue

                for item in datos:
                    nombre = str(item.get("Nombre", "")).strip()
                    telefono = str(item.get("Telefono", "")).strip()
                    correo = str(item.get("Correo_e", "")).strip()
                    ubicacion = str(item.get("Ubicacion", "")).strip()
                    calle = str(item.get("Calle", "")).strip()
                    colonia = str(item.get("Colonia", "")).strip()

                    if not telefono and not correo:
                        continue

                    direccion = ", ".join(filter(None, [calle, colonia, ubicacion]))
                    prospectos.append({
                        "id": f"DENUE-{item.get('Id', nombre[:10])}",
                        "empresa": nombre,
                        "rfc": "N/A (Preventivo)",
                        "plaza": plaza,
                        "fuente": "DENUE Preventivo",
                        "urgencia": "Preventiva",
                        "detalle": f"Giro: {item.get('Clase_actividad', giro)} | Personal: {item.get('Estrato', 'N/D')} | Dir: {direccion}",
                        "fecha_deteccion": fecha_hoy,
                        "telefono": telefono,
                        "correo": correo
                    })
            except Exception as e:
                print(f"[DENUE {plaza} - {giro}] Error: {e}")

    print(f"[DENUE] {len(prospectos)} prospectos preventivos obtenidos.")
    return prospectos
