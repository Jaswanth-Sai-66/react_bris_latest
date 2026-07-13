# Serial Communication Fixes — June 23, 2026

## Overview
All bugs reported during hardware testing of the modern BRIS serial communication system have been fixed. The JS packet generator (`packetGenerator.js`) now produces byte-identical packets to the .NET engine (`frmRouteConfig.cs`), and the serial service (`serialService.js`) correctly handles hardware ACK packets in real-time.

---

## Bug #1 — Regional Language Data Missing from Packets (CRITICAL)

**Severity:** Critical
**File:** `serialService.js:207-228`, `packetEngineClient.js:52-77`

**Problem:**
- `generateRouteFile()` passed `Languages: routeData.Languages || null` to the packet generator
- When `routeData.Languages` was null/empty, the JS fallback generated packets with only English (1 language)
- The .NET code uses route-specific flags (`chkEnglish`, `chkReg1`, `chkReg2`) to determine language count
- Regional language data (`Reg1StationName`, `Reg2StationName`) was not being fetched from the database

**Fix:**
- Created new shared utility: `src/utils/routePacketBuilder.js`
- `buildRouteLanguageArray()` fetches language flags from board settings and station names from `StationDetail`
- `serialService.js:generateRouteFile()` now queries the database for route details, station map, and board settings
- All code paths (export, hardware sending, simulation) now use the unified language builder

**Files Modified:**
- `src/utils/routePacketBuilder.js` (new)
- `src/hardware/serialService.js`
- `src/services/exportService.js`
- `src/controllers/hardwareController.js`
- `src/services/simulationService.js`

---

## Bug #2 — Type Byte Incorrect for Regional Languages

**Severity:** High
**File:** `packetGenerator.js:833`

**Problem:**
```js
// BEFORE — always used 0x0E for regional languages
const type = (langIndex === 0) ? 0x00 : 0x0E;
```
- .NET sets type byte based on `chkRouteLang1` flag
- Bit 0 controls whether route data is bitmap or ASCII
- `.NET: 0x0F` when `chkRouteLang1=true` (route bitmap)
- `.NET: 0x0E` when `chkRouteLang1=false` (route ASCII)

**Fix:**
```js
// AFTER — reflects dataBitmap flag for regional languages
const type = (langIndex === 0) ? 0x00 : (0x0E | (dataBitmap ? 0x01 : 0x00));
```

**Encoding matrix (matches .NET):**

| Field | English | Regional |
|-------|---------|----------|
| Type | 0x00 | 0x0E/0x0F |
| Route | Always ASCII | dataBitmap → bitmap/ASCII |
| Source | ASCII (unless dataBitmap) | Always bitmap |
| Dest | ASCII (unless dataBitmap) | Always bitmap |
| Via | ASCII (unless dataBitmap) | Always bitmap |

---

## Bug #3 — Packet Sent as Raw Buffer, Not Converted for Serial Write

**Severity:** High
**File:** `serialService.js:155-159`

**Problem:**
- `.NET` engine returns `Buffer` objects
- JS fallback (`packetGenerator.js`) returns `Uint8Array`
- `serialport` module requires `Buffer` for reliable writes
- `Uint8Array` was written directly without conversion

**Fix:**
```js
// Convert Uint8Array to Buffer for serialport compatibility
if (data instanceof Uint8Array && !(data instanceof Buffer)) {
  data = Buffer.from(data);
}
```

---

## Bug #4 — Inter-packet Delay Insufficient

**Severity:** Medium
**File:** `serialService.js:17,372,377`

**Problem:**
- 500ms inter-packet delay between FDB→SDB→RDB packets
- Display board needs more time to process each packet
- .NET `Thread.Sleep(1000)` used for hardware operations

**Fix:**
- Increased delay from 500ms to 1000ms
- Made configurable via `INTER_PACKET_DELAY_MS` class property

```js
INTER_PACKET_DELAY_MS = 1000;
// ...
await this.sendWithAck(frontPacket, 5000);
await new Promise(resolve => setTimeout(resolve, this.INTER_PACKET_DELAY_MS));
```

---

## Bug #5 — Data Event Handler Doesn't Feed Packet Parser

**Severity:** High
**File:** `serialService.js:64-66`

**Problem:**
```js
// BEFORE — just stores data, doesn't parse packets
this.port.on('data', (data) => {
  this.readBuffer = Buffer.concat([this.readBuffer, data]);
});
```
- Incoming ACK packets stored in `readBuffer` but never parsed in real-time
- `packetParser.feed()` only called in `readPackets()`
- ACK packets arriving during send operations were missed

**Fix:**
```js
// AFTER — feeds packet parser in real-time
this.port.on('data', (data) => {
  this.readBuffer = Buffer.concat([this.readBuffer, data]);
  packetParser.feed(data); // Parse ACK packets immediately
});
```

---

## Bug #6 — JS Packet Structure Differs from .NET Serialization

**Severity:** Critical
**File:** `packetGenerator.js:847-861`

**Problem:**
- JS fallback produced structurally different packets from .NET engine
- English route data was bitmap-encoded when `dataBitmap=true`, but .NET always uses ASCII for English
- Packet metadata order (length/font/pos/speed) differed between JS and .NET

**Fix:**
```js
// CRITICAL: English (langIndex=0) ALWAYS uses ASCII for route data
// .NET frmRouteConfig.cs:383 uses i+=2 stride (Unicode low byte) for English
const routeDataBitmap = (langIndex === 0) ? false : dataBitmap;
const routeData = encodeRouteNumber(lRouteNo, routeFont, routePos, routeDataBitmap);

// FXD split-length check now uses per-language bitmap flag
if (isFxd && !routeDataBitmap) {
  const { part1, part2 } = splitRouteNumber(lRouteNo);
  buffer[byteInc++] = part1.trim().length; // MSB = part1 length
  buffer[byteInc++] = part2.trim().length; // LSB = part2 length
}
```

**Encoding matrix (now matches .NET):**

| Field | English | Regional |
|-------|---------|----------|
| Route | Always ASCII | dataBitmap → bitmap/ASCII |
| Source | Always ASCII | Always bitmap |
| Dest | Always ASCII | Always bitmap |
| Via | Always ASCII | Always bitmap |
| Type | 0x00 | 0x0E/0x0F |

---

## Summary

| Bug | Severity | File(s) | Status |
|-----|----------|---------|--------|
| #1 Regional language data missing | Critical | routePacketBuilder.js, serialService.js | ✅ Fixed |
| #2 Type byte incorrect for regional | High | packetGenerator.js:833 | ✅ Fixed |
| #3 Uint8Array not converted to Buffer | High | serialService.js:155-159 | ✅ Fixed |
| #4 Inter-packet delay insufficient | Medium | serialService.js:17,372,377 | ✅ Fixed |
| #5 Data handler doesn't feed parser | High | serialService.js:64-66 | ✅ Fixed |
| #6 JS packet structure differs from .NET | Critical | packetGenerator.js:847-861 | ✅ Fixed |

### Key References
- .NET reference: `frmRouteConfig.cs:fill_data_up()` (lines 240-540)
- .NET language flags: `frmRouteConfig.cs:332-343` (chkEnglish, chkReg1, chkReg2)
- .NET type byte logic: `frmRouteConfig.cs:545-560` (chkRouteLang1 → 0x0F/0x0E)
- .NET route encoding: `frmRouteConfig.cs:383` (i+=2 stride for English ASCII)
- Modern BRIS packet generator: `src/utils/packetGenerator.js`
- Modern BRIS serial service: `src/hardware/serialService.js`