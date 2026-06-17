import { McpServer } from "npm:@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "npm:@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "npm:zod";
import { extract, toMarkdown } from "npm:@mizchi/readability";

const server = new McpServer({
  name: "ReadabilityServer",
  version: "1.0.0",
});

server.tool(
  "readability-from-urls",
  "Extracts the main article content from multiple specified URLs and returns each as Markdown with frontmatter. Generates one Markdown per URL.",
  { urls: z.array(z.string().url()) },
  async ({ urls }, _extra) => {
    const results = await Promise.all(
      urls.map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) {
          return {
            type: "error",
            url,
            status: response.status,
            statusText: response.statusText,
            message: `Failed to fetch: ${response.status} ${response.statusText}`,
          };
        }
        const html = await response.text();
        const extracted = extract(html, { charThreshold: 100 });
        const markdown = toMarkdown(extracted.root);
        return {
          type: "text",
          text: [
            "---",
            `title: ${extracted.metadata.title}`,
            `lang: ${extracted.metadata.lang}`,
            `siteName: ${extracted.metadata.siteName}`,
            `url: ${url}`,
            "---",
            "",
            markdown,
          ].join("\n"),
        } as { [x: string]: unknown; type: "text"; text: string };
      })
    );
    return {
      content: results as {
        [x: string]: unknown;
        type: "text";
        text: string;
      }[],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
