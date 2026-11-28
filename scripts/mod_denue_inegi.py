import os
import requests
from datetime import datetime

# Claves INEGI: Entidad + Municipio
PLAZAS = {
    "Villahermosa": {"entidad": "27", "municipio": "004", "giros": ["constructora", "petroleo", "comercializadora"]},
    "Cancún": {"entidad": "23", "municipio": "005", "giros": ["hotel", "inmobiliaria", "restaurante"]}
}

def obtener_prospectos_denue() -> list:
    token = os.getenv("INEGI_TOKEN", "").strip()
    if not token:
        print("[DENUE] Variable INEGI_TOKEN no configurada. Saltando módulo preventivo.")
        return []

    prospectos = []
    fecha_hoy = datetime.now().strftime("%Y-%m-%d")

    for plaza, config in PLAZAS.items():
        for giro in config["giros"]:
            # API DENUE: BuscarEntidad / condición / entidad / registro_inicial / registro_final / token
            url = (
                f"https://www.inegi.org.mx/app/api/denue/v1/consulta/BuscarEntidad/"
                f"{giro}/{config['entidad']}/1/15/{token}"
            )
            try:
                resp = requests.get(url, timeout=30)
                if resp.status_code != 200:
                    continue
                datos = resp.json()

                for item in datos:
                    # Filtrar solo el municipio exacto (Villahermosa o Cancún)
                    ubicacion = str(item.get("Ubicacion", "")).upper()
                    if plaza == "Villahermosa" and "CENTRO" not in ubicacion and "VILLAHERMOSA" not in ubicacion:
                        continue
                    if plaza == "Cancún" and "BENITO" not in ubicacion and "CANC" not in ubicacion:
                        continue

                    nombre = item.get("Nombre", "").strip()
                    telefono = item.get("Telefono", "").strip()
                    correo = item.get("Correo_e", "").strip()

                    # Priorizamos empresas que sí tienen teléfono o correo público
                    if not telefono and not correo:
                        continue

                    prospectos.append({
                        "id": f"DENUE-{item.get('Id', nombre[:8])}",
                        "empresa": nombre,
                        "rfc": "N/A (Preventivo)",
                        "plaza": plaza,
                        "fuente": "DENUE Preventivo",
                        "urgencia": "Preventiva",
                        "detalle": f"Giro: {item.get('Clase_actividad', giro)}. Personal: {item.get('Estrato', 'Mediana')}.",
                        "fecha_deteccion": fecha_hoy,
                        "telefono": telefono,
                        "correo": correo
                    })
            except Exception as e:
                print(f"[DENUE {plaza} - {giro}] Error: {e}")

    print(f"[DENUE] {len(prospectos)} prospectos preventivos obtenidos.")
    return prospectos
