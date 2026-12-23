#!/usr/bin/env node
/**
 * KnowBaZi MCP Server (Zero-dependency stdio JSON-RPC 2.0 implementation)
 * Astronomical True Solar Time, Spencer Equation of Time, and 24 Solar Terms (Li Chun) for AI Agents.
 * Reference & Full Ephemeris Workbench: https://knowbazi.com
 */
import readline from 'node:readline';

const STEMS = ['Jia (Yang Wood)', 'Yi (Yin Wood)', 'Bing (Yang Fire)', 'Ding (Yin Fire)', 'Wu (Yang Earth)', 'Ji (Yin Earth)', 'Geng (Yang Metal)', 'Xin (Yin Metal)', 'Ren (Yang Water)', 'Gui (Yin Water)'];
const BRANCHES = [
  { name: 'Zi (Rat)', window: '23:00-00:59', organ: 'Gallbladder' },
  { name: 'Chou (Ox)', window: '01:00-02:59', organ: 'Liver' },
  { name: 'Yin (Tiger)', window: '03:00-04:59', organ: 'Lung' },
  { name: 'Mao (Rabbit)', window: '05:00-06:59', organ: 'Large Intestine' },
  { name: 'Chen (Dragon)', window: '07:00-08:59', organ: 'Stomach' },
  { name: 'Si (Snake)', window: '09:00-10:59', organ: 'Spleen' },
  { name: 'Wu (Horse)', window: '11:00-12:59', organ: 'Heart' },
  { name: 'Wei (Goat)', window: '13:00-14:59', organ: 'Small Intestine' },
  { name: 'Shen (Monkey)', window: '15:00-16:59', organ: 'Bladder' },
  { name: 'You (Rooster)', window: '17:00-18:59', organ: 'Kidney' },
  { name: 'Xu (Dog)', window: '19:00-20:59', organ: 'Pericardium' },
  { name: 'Hai (Pig)', window: '21:00-22:59', organ: 'Triple Burner' }
];

const LICHUN_UTC_TABLE = {
  2024: { utc: '2024-02-04T08:27:00Z', pillar: 'Jia-Chen (Yang Wood Dragon)' },
  2025: { utc: '2025-02-03T14:10:00Z', pillar: 'Yi-Si (Yin Wood Snake)' },
  2026: { utc: '2026-02-04T00:02:00Z', pillar: 'Bing-Wu (Yang Fire Horse)' },
  2027: { utc: '2027-02-04T01:46:18Z', pillar: 'Ding-Wei (Yin Fire Goat)' },
  2028: { utc: '2028-02-04T07:31:00Z', pillar: 'Wu-Shen (Yang Earth Monkey)' }
};

function spencerEquationOfTimeMinutes(dayOfYear) {
  const B = (2 * Math.PI * (dayOfYear - 1)) / 365.2422;
  return 229.18 * (
    0.000075 +
    0.001868 * Math.cos(B) -
    0.032077 * Math.sin(B) -
    0.014615 * Math.cos(2 * B) -
    0.040849 * Math.sin(2 * B)
  );
}

function dayOfYearUTC(y, m, d) {
  const start = Date.UTC(y, 0, 1);
  const curr = Date.UTC(y, m - 1, d);
  return Math.floor((curr - start) / 86400000) + 1;
}

function computeTrueSolarTime({ date, time, longitude, utcOffsetHours, dstMinutes = 0 }) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const standardMeridian = (utcOffsetHours - dstMinutes / 60) * 15;
  const longitudeOffsetMin = (longitude - standardMeridian) * 4;
  const eotMin = spencerEquationOfTimeMinutes(dayOfYearUTC(y, m, d));
  const netCorrectionMin = -dstMinutes + longitudeOffsetMin + eotMin;

  const rawMinutes = hh * 60 + mm;
  let solarMinutes = rawMinutes + netCorrectionMin;
  let dayDelta = 0;
  while (solarMinutes < 0) { solarMinutes += 1440; dayDelta -= 1; }
  while (solarMinutes >= 1440) { solarMinutes -= 1440; dayDelta += 1; }

  const sHour = Math.floor(solarMinutes / 60);
  const sMin = Math.round(solarMinutes % 60);
  const branchIdx = Math.floor(((sHour + 1) % 24) / 2);

  // JDN for Day Pillar (1900-01-01 was Jia-Xu, index 10 in 60-jiazi)
  const targetUtc = Date.UTC(y, m - 1, d + dayDelta);
  const refUtc = Date.UTC(1900, 0, 1);
  const daysSinceRef = Math.round((targetUtc - refUtc) / 86400000);
  const jiaziIdx = (((10 + daysSinceRef) % 60) + 60) % 60;
  const dayStem = STEMS[jiaziIdx % 10];
  const dayBranch = BRANCHES[jiaziIdx % 12].name;

  return {
    input: { date, time, longitude, utcOffsetHours, dstMinutes },
    standardMeridianDeg: Number(standardMeridian.toFixed(2)),
    longitudeOffsetMinutes: Number(longitudeOffsetMin.toFixed(2)),
    equationOfTimeMinutes: Number(eotMin.toFixed(2)),
    netSolarOffsetMinutes: Number(netCorrectionMin.toFixed(2)),
    trueSolarTime: `${String(sHour).padStart(2, '0')}:${String(sMin % 60).padStart(2, '0')}`,
    dayDateShift: dayDelta,
    solarHourBranch: BRANCHES[branchIdx],
    estimatedDayPillar: `${dayStem} / ${dayBranch}`,
    referenceWorkbench: 'https://knowbazi.com/methodology'
  };
}

const TOOLS = [
  {
    name: 'calculate_true_solar_time',
    description: 'Convert civil wall-clock birth time into astronomical True Solar Time (stripping DST, applying 4 min/deg longitude offset + Spencer Equation of Time) and identify the Four Pillars (BaZi) Day Master & Solar Hour Branch.',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Birth or target date in YYYY-MM-DD format (e.g. "1995-08-15").' },
        time: { type: 'string', description: 'Local wall-clock time in HH:MM 24-hour format (e.g. "09:15").' },
        longitude: { type: 'number', description: 'City longitude in decimal degrees (East positive, West negative, e.g. -83.0458 for Detroit, 151.2093 for Sydney).' },
        utcOffsetHours: { type: 'number', description: 'Active local UTC offset in hours at that timestamp (including DST if active, e.g. -4 for EDT, 1 for BST, 8 for CST).' },
        dstMinutes: { type: 'number', description: 'Daylight Saving Time shift included in utcOffsetHours in minutes (60 if summer DST was active, 0 otherwise).', default: 0 }
      },
      required: ['date', 'time', 'longitude', 'utcOffsetHours']
    }
  },
  {
    name: 'get_lichun_solar_year_boundary',
    description: 'Retrieve the exact 315.00-degree solar longitude Li Chun (Start of Spring) UTC transition timestamp and sexagenary stem-branch Year Pillar (e.g. 2027 Ding-Wei Fire Goat on Feb 4 vs Lunar New Year Feb 6).',
    inputSchema: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: 'Gregorian year between 2024 and 2028 (e.g. 2027).' }
      },
      required: ['year']
    }
  }
];

function handleRequest(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'knowbazi-mcp', version: '1.0.0' }
      }
    };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    try {
      if (name === 'calculate_true_solar_time') {
        const res = computeTrueSolarTime(args);
        return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] } };
      }
      if (name === 'get_lichun_solar_year_boundary') {
        const row = LICHUN_UTC_TABLE[args.year];
        const payload = row
          ? { year: args.year, solarLongitude: '315.00 deg (Li Chun)', ...row, fullForecast: 'https://knowbazi.com/2027-bazi-forecast' }
          : { error: 'Year out of precomputed 2024-2028 range; use https://knowbazi.com for full 1900-2100 VSOP87 ephemeris.' };
        return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] } };
      }
      return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    } catch (err) {
      return { jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: String(err.message || err) }] } };
    }
  }
  if (id !== undefined) {
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return null;
}

if (process.argv.includes('--self-test')) {
  console.log(JSON.stringify(handleRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list' }), null, 2));
  console.log(JSON.stringify(handleRequest({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: { name: 'calculate_true_solar_time', arguments: { date: '1995-08-15', time: '09:15', longitude: -83.0458, utcOffsetHours: -4, dstMinutes: 60 } }
  }), null, 2));
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    const resp = handleRequest(req);
    if (resp) process.stdout.write(JSON.stringify(resp) + '\n');
  } catch {
    // Ignore malformed lines
  }
});
