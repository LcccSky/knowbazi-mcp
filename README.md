# KnowBaZi MCP Server (`knowbazi-mcp`)

[![knowbazi-mcp MCP server](https://glama.ai/mcp/servers/LcccSky/knowbazi-mcp/badges/score.svg)](https://glama.ai/mcp/servers/LcccSky/knowbazi-mcp)

A zero-dependency **Model Context Protocol (MCP)** server providing deterministic **True Solar Time calibration** (longitude offset + Spencer Equation of Time + Daylight Saving Time stripping), **TCM 12-Organ Meridian Clock windows**, and **315.00° *Li Chun* Solar Year transitions** for Four Pillars of Destiny (*BaZi*) and classical Chinese astrology workflows.

- **Official Web Workbench**: [KnowBaZi — True Solar Time BaZi Calculator](https://knowbazi.com)
- **Astronomical Methodology Specification**: [KnowBaZi Ephemeris v2.4.0 Methodology](https://knowbazi.com/methodology)
- **2027 Ding-Wei Fire Goat Reference**: [2027 Fire Goat Solar-Term Forecast](https://knowbazi.com/2027-bazi-forecast)
- **Dual-Chart 16-Character Synastry**: [Chinese Zodiac & BaZi Compatibility Calculator](https://knowbazi.com/chinese-zodiac-compatibility-calculator)

---

## Try Online on Glama

`knowbazi-mcp` is verified and indexed on the **[Glama MCP Directory (KnowBaZi MCP Server)](https://glama.ai/mcp/servers/LcccSky/knowbazi-mcp)** with a Grade **A** quality and license rating. Before installing locally, you can visit the Glama listing to:

- Browse the server's exposed tools, JSON schemas, and automated quality score on [Glama (`LcccSky/knowbazi-mcp`)](https://glama.ai/mcp/servers/LcccSky/knowbazi-mcp)
- Test the server interactively online in your browser using the [MCP Inspector](https://glama.ai/mcp/inspector)

---

## Why True Solar Time Matters for AI Astrology & Chronobiology Agents

Most LLM toolkits assign Chinese birth hours and meridian windows using raw civil wall-clock time. Near odd-hour boundaries (e.g., `09:00`, `11:00`, `23:00`), historical Daylight Saving Time (`-60 min`), wide political time zones (`4 min/degree`), and the orbital Equation of Time (`±16 min`) routinely shift a birth timestamp by **30 to 105 minutes**—flipping the entire Hour Pillar or crossing midnight into a different Day Master.

`knowbazi-mcp` gives Claude Desktop, Cursor, Windsurf, and MCP-compatible agents an offline, reproducible astronomical calculator with zero external API keys.

---

## Exposed MCP Tools

1. **`calculate_true_solar_time`**
   - Inputs: `date` (`YYYY-MM-DD`), `time` (`HH:MM`), `longitude` (decimal degrees), `utcOffsetHours`, `dstMinutes`
   - Outputs: Exact `longitudeOffsetMinutes`, `equationOfTimeMinutes`, `netSolarOffsetMinutes`, calibrated `trueSolarTime`, corresponding **Solar Hour Branch & TCM Organ Meridian**, and sexagenary **Day Pillar (Day Master)**.
2. **`get_lichun_solar_year_boundary`**
   - Inputs: `year` (`2024`–`2028`)
   - Outputs: Second-level `315.00°` *Li Chun* UTC transition timestamp and annual stem-branch pillar (e.g., `2027-02-04T01:46:18Z` -> `Ding-Wei Yin Fire Goat`, two days ahead of Lunar New Year on February 6, 2027).

---

## Quick Start (Claude Desktop / Cursor)

Clone this repository or run directly with Node.js `>= 18`:

```json
{
  "mcpServers": {
    "knowbazi": {
      "command": "node",
      "args": ["/path/to/knowbazi-mcp/index.mjs"]
    }
  }
}
```

### Verify Locally

```bash
node index.mjs --self-test
```

---

## License

MIT © [KnowBaZi](https://knowbazi.com)
