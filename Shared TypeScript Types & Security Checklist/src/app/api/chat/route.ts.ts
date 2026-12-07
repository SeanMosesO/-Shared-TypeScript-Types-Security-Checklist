import { streamText, tool } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  isConfidenceScore,
  type Message,
  type Source,
  type Tool,
} from "@/types/ai";

const docSearchParamsSchema = z.object({
  query: z.string().min(1).max(240),
  limit: z.number().int().min(1).max(5).default(3),
});

interface DocSearchResult {
  matches: Array<{
    id: string;
    url: string;
    title: string;
    snippet: string;
    score: number;
  }>;
  [key: string]:
    | string
    | number
    | boolean
    | null
    | Array<{
        id: string;
        url: string;
        title: string;
        snippet: string;
        score: number;
      }>;
}

const searchDocsTool: Tool<typeof docSearchParamsSchema, DocSearchResult> = {
  name: "searchDocs",
  description: "Search internal product documentation for grounded snippets.",
  parameters: docSearchParamsSchema,
  requiresApproval: false,
  execute: async ({ query, limit }) => {
    // Replace with real vector/keyword retrieval in production
    const matches = [
      {
        id: "doc-1",
        url: "https://docs.example.com/security",
        title: "Security Architecture",
        snippet: `Matched "${query}" in output sanitization guidelines.`,
        score: 0.91,
      },
    ].slice(0, limit);
    return { matches };
  },
};

export async function POST(req: Request): Promise<Response> {
  const incomingMessages: Message[] = await req.json();

  const sdkTool = tool({
    description: searchDocsTool.description,
    parameters: searchDocsTool.parameters,
    execute: searchDocsTool.execute,
  });

  const collectedSources: Source[] = [];

  const result = streamText({
    model: openai("gpt-4o-mini"),
    messages: incomingMessages.map((m) => m.coreMessage),
    tools: {
      [searchDocsTool.name]: sdkTool,
    },
    onStepFinish: ({ toolResults }) => {
      for (const item of toolResults) {
        if (item.toolName === "searchDocs" && typeof item.result === "object" && item.result !== null) {
          const rawMatches = Reflect.get(item.result, "matches");
          if (Array.isArray(rawMatches)) {
            for (const entry of rawMatches) {
              if (typeof entry === "object" && entry !== null) {
                const rawScore = Reflect.get(entry, "score");
                const rawUrl = Reflect.get(entry, "url");
                const rawTitle = Reflect.get(entry, "title");
                const rawSnippet = Reflect.get(entry, "snippet");
                const rawId = Reflect.get(entry, "id");
                if (
                  typeof rawId === "string" &&
                  typeof rawUrl === "string" &&
                  typeof rawTitle === "string" &&
                  typeof rawSnippet === "string" &&
                  isConfidenceScore(rawScore)
                ) {
                  collectedSources.push({
                    id: rawId,
                    url: rawUrl,
                    title: rawTitle,
                    snippet: rawSnippet,
                    confidenceScore: rawScore,
                    retrievedAt: new Date().toISOString(),
                  });
                }
              }
            }
          }
        }
      }
    },
  });

  return result.toDataStreamResponse();
}