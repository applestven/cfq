import os from 'node:os';

export function getLanIPv4(): string[] {
  const nets = os.networkInterfaces();
  const result: string[] = [];

  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const net of entries) {
      const family = String(net.family);
      if ((family === 'IPv4' || family === '4') && !net.internal) {
        result.push(net.address);
      }
    }
  }

  return result;
}
