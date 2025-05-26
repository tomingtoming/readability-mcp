import { McpServer } from "npm:@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "npm:@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "npm:zod";
import { extract, toMarkdown } from "npm:@mizchi/readability";

const server = new McpServer({
  name: "ReadabilityServer",
  version: "1.0.0",
});

server.tool("read-from-url", { url: z.string().url() }, async ({ url }) => {
  const response = await fetch(url);
  const html = await response.text();
  const extracted = extract(html, { charThreshold: 100 });
  const markdown = toMarkdown(extracted.root);
  return {
    content: [
      {
        type: "text",
        text: `---
title: ${extracted.metadata.title},
lang: ${extracted.metadata.lang},
siteName: ${extracted.metadata.siteName},
url: ${url},
---

${markdown}`,
      },
    ],
  };
});

const transport = new StdioServerTransport();
await server.connect(transport);
