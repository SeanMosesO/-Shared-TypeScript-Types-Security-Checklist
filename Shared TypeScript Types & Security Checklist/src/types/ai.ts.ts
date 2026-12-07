import type { CoreMessage, ToolExecutionOptions } from "ai";
import type { z } from "zod";

/**
 * Guarded JSON-compatible primitive and structured value types used in place of raw `unknown`.
 */
export type JsonPrimitive = string | number | boolean | null;

/**
 * Recursive JSON value union for serializable payloads and tool outputs.
 */
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;

/**
 * Dictionary of string keys to guarded JSON values.
 */
export interface JsonObject {
  [key: string]: JsonValue;
}

/**
 * Array of guarded JSON values.
 */
export interface JsonArray extends Array<JsonValue> {}

/**
 * Streaming lifecycle state for a message rendered in the UI or persisted on the server.
 */
export type StreamStatus = "streaming" | "complete" | "error";

/**
 * Citation metadata attached to an assistant response or retrieved context block.
 */
export interface Source {
  /** Unique identifier for the citation record within a turn or retrieval batch. */
  id: string;
  /** Canonical HTTP or HTTPS URL of the cited document or web page. */
  url: string;
  /** Human-readable title of the source document or page. */
  title: string;
  /** Extracted text excerpt supporting the model claim. */
  snippet: string;
  /** Retrieval or grounding confidence score normalized between 0 and 1 inclusive. */
  confidenceScore: number;
  /** Optional ISO-8601 timestamp indicating when the source was indexed or retrieved. */
  retrievedAt?: string;
}

/**
 * Type guard verifying that a runtime number is a finite confidence score in [0, 1].
 *
 * @param value - Candidate value to validate before assigning as a confidence score.
 * @returns True when `value` is a finite number between 0 and 1 inclusive.
 */
export function isConfidenceScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

/**
 * Application-level message extending Vercel AI SDK `CoreMessage` with UI, streaming, and citation metadata.
 */
export interface Message {
  /** Unique identifier for the message across client state and conversation storage. */
  id: string;
  /** Underlying Vercel AI SDK message payload preserving role and content parts (`text`, `tool-call`, `tool-result`). */
  coreMessage: CoreMessage;
  /** Current streaming state of the message. */
  streamStatus: StreamStatus;
  /** Verified citations associated with the message; empty when no sources apply. */
  sources: ReadonlyArray<Source>;
  /** ISO-8601 creation timestamp for ordering and audit display. */
  createdAt: string;
}

/**
 * Typed tool definition aligned with the Vercel AI SDK `tool()` helper contract.
 *
 * @template TParams - Zod schema defining validated tool input arguments.
 * @template TResult - Guarded JSON-serializable return type produced by `execute`.
 */
export interface Tool<
  TParams extends z.ZodTypeAny = z.ZodTypeAny,
  TResult extends JsonValue = JsonValue,
> {
  /** Machine-readable tool identifier registered in the model toolset. */
  name: string;
  /** Natural-language description guiding the model on when and how to invoke the tool. */
  description: string;
  /** Zod schema validating model-supplied arguments prior to execution. */
  parameters: TParams;
  /** Optional server-side execution handler receiving inferred schema input and SDK execution options. */
  execute?: (
    args: z.infer<TParams>,
    options: ToolExecutionOptions,
  ) => Promise<TResult> | TResult;
  /** Indicates whether tool execution requires explicit human or policy approval first. */
  requiresApproval: boolean;
}