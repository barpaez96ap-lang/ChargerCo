# ChargeCo API — Backend

Plataforma que conecta cargadores eléctricos de cualquier marca usando el protocolo OCPP 1.6.

## Qué necesitas
- Node.js 20 o superior
- PostgreSQL 16 (o Docker)

## Arrancar con Docker (lo más fácil)
```bash
docker compose up -d
```

## Arrancar sin Docker
1. Crea la base de datos en PostgreSQL:
   ```sql
   CREATE USER chargeco WITH PASSWORD 'chargeco_dev_2026';
   CREATE DATABASE chargeco OWNER chargeco;
   ```
2. Instala y arranca:
   ```bash
   npm install
   npm run build
   npm start
   ```
3. Abre la documentación de la API: http://localhost:3000/docs

## Probar sin cargador físico (simulador)
Con el servidor encendido, en otra terminal:
```bash
node simulator/ocpp-simulator.js
```
El simulador se comporta como un cargador real: se conecta, se autoriza, carga 15 kWh y cierra la transacción.
Todo queda guardado en la base de datos (tablas `chargers`, `charging_sessions`).

## Conectar un cargador real
En la configuración del cargador, apunta la URL OCPP a:
```
ws://TU-SERVIDOR:3000/ocpp/ID-DEL-CARGADOR
```
El cargador se registra solo la primera vez que se conecta.

## Notas
- El dinero se guarda en centavos (número entero).
- El precio por kWh de un cargador nuevo es de prueba; se ajusta por cargador.
- El archivo `.env` trae claves de desarrollo: cámbialas antes de producción.
