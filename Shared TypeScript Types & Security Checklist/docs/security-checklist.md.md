# AI Application Security Checklist

- ✅ **API Secret Storage and Access:** Provider API keys live exclusively in server-side environment variables and are never imported into client components or exposed with public prefixes.
- 🔄 **User Input Validation Before Model:** Incoming chat payloads and tool arguments are validated with strict Zod schemas at API route boundaries, while prompt-injection heuristic screening is still being expanded.
- ✅ **Model Output Sanitisation Before Rendering:** Assistant text renders through safe React text nodes by default, and any markdown-to-HTML pipeline passes rendered HTML through DOMPurify with a strict tag and URI allowlist before display.
- 🔄 **Rate Limiting and Abuse Prevention:** Per-user and per-IP token-bucket rate limits are enforced on `/api/chat`, with automated spend caps and anomaly alerts scheduled for completion this sprint.