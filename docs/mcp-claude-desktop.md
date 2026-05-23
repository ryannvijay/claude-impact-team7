# Wiring The Loop MCP into Claude Desktop

Drop this into `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`; Windows: `%APPDATA%/Claude/`):

```jsonc
{
  "mcpServers": {
    "loop": {
      "command": "node",
      "args": ["<absolute path to repo>/packages/mcp/dist/server.js"],
      "env": {
        "NODE_TLS_REJECT_UNAUTHORIZED": "0"
      }
    }
  }
}
```

Then in Claude Desktop ask (hero, tools-first):

> Where can I take my old power drill near Brunswick, open now?

The assistant should call `loop.route_item({ category: "tools.power-tool", location: { lat: -37.7670, lon: 144.9612 }, requireOpenNow: true })` and return the Brunswick Tool Library (or Darebin Repair Café if it's their Saturday) with a `keptInUse` impact range cited to MDPI 2024 + Right to Repair Australia.

Second demo beat (microwave + PAT routing):

> Where can I take a broken microwave near Brunswick, open now, that can test it?

Expect `loop.route_item({ category: "ewaste.small-appliance", ..., requirePatTest: true })` → same top result with the PAT-capable filter applied.
