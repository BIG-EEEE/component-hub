# apps/mcp (reserved)

The standalone MCP server entry for VPS use. Not built yet.

Design: the tools live as a route handler in `apps/hub` (`/api/mcp`, streamable HTTP, stateless) so Vercel serves them with no extra process. This folder will hold a thin Node entry that mounts the same handler for a VPS that wants it on its own port.

Tool inputs are fixed in `packages/contracts/schemas/mcp-tools.schema.json`.
