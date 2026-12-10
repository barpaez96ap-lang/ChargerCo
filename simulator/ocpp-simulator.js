#!/usr/bin/env node
/**
 * ChargeCo OCPP 1.6 Charger Simulator
 * Simulates a full charging session without physical hardware.
 *
 * Usage: node ocpp-simulator.js [ws://localhost:3000/ocpp] [charger-identity]
 */

const WebSocket = require('ws');

const OCPP_URL = process.argv[2] || 'ws://localhost:3000/ocpp';
const CHARGER_ID = process.argv[3] || 'SIM-CHARGER-001';
const CONNECTOR_ID = 1;

let messageId = 0;
const pendingCalls = new Map();

function nextId() { return String(++messageId); }

function log(tag, msg) {
  console.log(`[${new Date().toISOString()}] [${tag}] ${msg}`);
}

// --- WebSocket connection ---
const url = `${OCPP_URL}/${CHARGER_ID}`;
log('CONN', `Connecting to ${url}`);

const ws = new WebSocket(url, ['ocpp1.6']);

ws.on('open', () => {
  log('CONN', '✅ Connected');
  runSimulation();
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  const [type, id, ...rest] = msg;

  if (type === 3) { // CALLRESULT
    const resolve = pendingCalls.get(id);
    if (resolve) {
      pendingCalls.delete(id);
      resolve(rest[0]);
    }
  } else if (type === 4) { // CALLERROR
    log('ERR', `Error for ${id}: ${JSON.stringify(rest)}`);
    const resolve = pendingCalls.get(id);
    if (resolve) {
      pendingCalls.delete(id);
      resolve(null);
    }
  } else if (type === 2) { // CALL from server
    log('IN', `Server call: ${rest[0]} ${JSON.stringify(rest[1])}`);
    // Respond with empty payload
    ws.send(JSON.stringify([3, id, {}]));
  }
});

ws.on('close', () => { log('CONN', '❌ Disconnected'); process.exit(0); });
ws.on('error', (e) => { log('ERR', e.message); process.exit(1); });

// --- OCPP call helper ---
function call(action, payload) {
  return new Promise((resolve) => {
    const id = nextId();
    pendingCalls.set(id, resolve);
    const msg = JSON.stringify([2, id, action, payload]);
    log('OUT', `${action} → ${JSON.stringify(payload)}`);
    ws.send(msg);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// --- Full charging session simulation ---
async function runSimulation() {
  try {
    // 1. BootNotification
    log('SIM', '═══ Step 1: BootNotification ═══');
    const boot = await call('BootNotification', {
      chargePointVendor: 'ChargeCo-Simulator',
      chargePointModel: 'Virtual-50kW',
      chargePointSerialNumber: 'SIM-SN-001',
      firmwareVersion: '1.0.0',
    });
    log('SIM', `Boot response: ${JSON.stringify(boot)}`);
    await sleep(1000);

    // 2. Heartbeat
    log('SIM', '═══ Step 2: Heartbeat ═══');
    const hb = await call('Heartbeat', {});
    log('SIM', `Server time: ${hb?.currentTime}`);
    await sleep(1000);

    // 3. StatusNotification - Available
    log('SIM', '═══ Step 3: StatusNotification → Available ═══');
    await call('StatusNotification', {
      connectorId: CONNECTOR_ID,
      errorCode: 'NoError',
      status: 'Available',
    });
    await sleep(1000);

    // 4. Authorize (user plugs in)
    log('SIM', '═══ Step 4: Authorize ═══');
    const auth = await call('Authorize', { idTag: 'USER-TAG-001' });
    log('SIM', `Auth status: ${auth?.idTagInfo?.status}`);
    await sleep(500);

    // 5. StatusNotification - Preparing
    log('SIM', '═══ Step 5: StatusNotification → Preparing ═══');
    await call('StatusNotification', {
      connectorId: CONNECTOR_ID,
      errorCode: 'NoError',
      status: 'Preparing',
    });
    await sleep(500);

    // 6. StartTransaction
    const meterStart = 100000; // 100 kWh in Wh
    log('SIM', '═══ Step 6: StartTransaction ═══');
    const startTx = await call('StartTransaction', {
      connectorId: CONNECTOR_ID,
      idTag: 'USER-TAG-001',
      meterStart,
      timestamp: new Date().toISOString(),
    });
    const transactionId = startTx?.transactionId;
    log('SIM', `Transaction ID: ${transactionId}`);
    await sleep(500);

    // 7. StatusNotification - Charging
    log('SIM', '═══ Step 7: StatusNotification → Charging ═══');
    await call('StatusNotification', {
      connectorId: CONNECTOR_ID,
      errorCode: 'NoError',
      status: 'Charging',
    });

    // 8. MeterValues (simulate 15 kWh over 3 intervals)
    log('SIM', '═══ Step 8: MeterValues (charging...) ═══');
    const intervals = 3;
    const kWhPerInterval = 5;
    for (let i = 1; i <= intervals; i++) {
      await sleep(2000);
      const currentMeter = meterStart + (kWhPerInterval * i * 1000);
      await call('MeterValues', {
        connectorId: CONNECTOR_ID,
        transactionId,
        meterValue: [{
          timestamp: new Date().toISOString(),
          sampledValue: [
            { value: String(currentMeter), measurand: 'Energy.Active.Import.Register', unit: 'Wh' },
            { value: String(25 + Math.random() * 25), measurand: 'Power.Active.Import', unit: 'kW' },
          ],
        }],
      });
      log('SIM', `  ⚡ Meter: ${currentMeter} Wh (${(currentMeter - meterStart) / 1000} kWh delivered)`);
    }

    await sleep(1000);

    // 9. StopTransaction
    const meterStop = meterStart + (kWhPerInterval * intervals * 1000);
    log('SIM', '═══ Step 9: StopTransaction ═══');
    const stopTx = await call('StopTransaction', {
      transactionId,
      idTag: 'USER-TAG-001',
      meterStop,
      timestamp: new Date().toISOString(),
      reason: 'Local',
    });
    log('SIM', `Stop response: ${JSON.stringify(stopTx)}`);

    // 10. StatusNotification - Available again
    log('SIM', '═══ Step 10: StatusNotification → Available ═══');
    await call('StatusNotification', {
      connectorId: CONNECTOR_ID,
      errorCode: 'NoError',
      status: 'Available',
    });

    log('SIM', '');
    log('SIM', '════════════════════════════════════════');
    log('SIM', '✅ SIMULATION COMPLETE');
    log('SIM', `   Energy delivered: ${(meterStop - meterStart) / 1000} kWh`);
    log('SIM', `   Transaction ID: ${transactionId}`);
    log('SIM', '════════════════════════════════════════');

    await sleep(2000);
    ws.close();
  } catch (err) {
    log('ERR', err.message);
    ws.close();
  }
}
