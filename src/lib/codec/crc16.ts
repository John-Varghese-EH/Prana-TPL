/**
 * CRC-16/CCITT-FALSE
 * Polynomial: 0x1021
 * Initial value: 0xFFFF
 * RefIn: false, RefOut: false
 * XorOut: 0x0000
 */
export function computeCrc16CcittFalse(data: Uint8Array, length: number = data.length): number {
  let crc = 0xffff;
  const end = Math.min(length, data.length);
  for (let i = 0; i < end; i++) {
    const byte = data[i] ?? 0;
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc & 0xffff;
}

export function formatCrc16Hex(crc: number): string {
  return `0x${(crc & 0xffff).toString(16).toUpperCase().padStart(4, "0")}`;
}
