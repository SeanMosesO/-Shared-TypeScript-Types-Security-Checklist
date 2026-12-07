import React from "react";
import type { Message, Source } from "@/types/ai";

interface MessageItemProps {
  /** Typed conversation message with streaming state and citations. */
  message: Message;
}

function extractTextContent(message: Message): string {
  const { content } = message.coreMessage;
  if (typeof content === "string") {
    return content;
  }
  return content
    .filter((part): part is Extract<typeof part, { type: "text" }> => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}

function SourceCard({ source }: { source: Source }): React.JSX.Element {
  const confidencePercent = Math.round(source.confidenceScore * 100);
  return (
    <li className="rounded border p-2 text-sm">
      <a href={source.url} rel="noopener noreferrer" target="_blank" className="font-medium underline">
        {source.title}
      </a>
      <p className="mt-1 text-xs opacity-80">{source.snippet}</p>
      <span className="mt-1 inline-block text-xs">Confidence: {confidencePercent}%</span>
    </li>
  );
}

export function MessageItem({ message }: MessageItemProps): React.JSX.Element {
  const text = extractTextContent(message);

  return (
    <article data-stream-status={message.streamStatus} className="space-y-2">
      <div className="whitespace-pre-wrap">{text}</div>
      {message.streamStatus === "streaming" && (
        <span className="text-xs italic">Streaming response…</span>
      )}
      {message.sources.length > 0 && (
        <section aria-label="Citations">
          <h4 className="text-xs font-semibold uppercase">Sources</h4>
          <ul className="mt-1 space-y-1">
            {message.sources.map((source) => (
              <SourceCard key={source.id} source={source} />
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}