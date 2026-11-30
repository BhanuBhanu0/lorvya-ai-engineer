import dotenv from "dotenv";

dotenv.config();

const DEFAULT_MAX_RETRIES = Number(process.env.GEMINI_MAX_RETRIES || 2);
const DEFAULT_MAX_TOTAL_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 45000);
const DEFAULT_BASE_DELAY_MS = Number(process.env.GEMINI_RETRY_BASE_MS || 2500);
const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const DEFAULT_FALLBACK_MODELS = (
  process.env.GEMINI_FALLBACK_MODELS ||
  "gemini-3.5-flash-lite,gemini-4-hydrogen,gemini-3.8-flash,gemini-3.6-flash"
)
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

const exhaustedModels = new Set<string>();
let stickyWorkingModel: string | null = null;

export interface AskGeminiOptions {
  timeoutMs?: number;
  idleTimeoutMs?: number;
  maxRetries?: number;
  model?: string;
  stage?: string;
  signal?: AbortSignal;
}

type ErrorKind =
  | "cancelled"
  | "quota_exhausted"
  | "model_not_found"
  | "rate_limit"
  | "timeout"
  | "provider_5xx"
  | "network"
  | "non_retryable";

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Request cancelled by caller."));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("Request cancelled by caller."));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function classifyError(error: unknown, callerAborted: boolean): ErrorKind {
  if (callerAborted) return "cancelled";
  const msg = (error instanceof Error ? error.message : String(error ?? "")).toLowerCase();
  const name = error instanceof Error ? error.name : "";

  if (
    msg.includes("quota exceeded") ||
    msg.includes("resource_exhausted") ||
    msg.includes("free_tier_requests")
  ) {
    return "quota_exhausted";
  }
  if (msg.includes("404") || msg.includes("not_found") || msg.includes("no longer available")) {
    return "model_not_found";
  }
  if (msg.includes("429") || msg.includes("too many requests") || msg.includes("rate limit")) {
    return "rate_limit";
  }
  if (
    msg.includes("504") ||
    msg.includes("deadline_exceeded") ||
    msg.includes("deadline expired") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("operation was aborted") ||
    name === "AbortError"
  ) {
    return "timeout";
  }
  if (msg.includes("503") || msg.includes("502") || msg.includes("500") || msg.includes("unavailable")) {
    return "provider_5xx";
  }
  if (
    msg.includes("network") ||
    msg.includes("econnreset") ||
    msg.includes("fetch failed") ||
    msg.includes("incomplete json segment") ||
    msg.includes("unexpected end of json") ||
    msg.includes("terminated")
  ) {
    return "network";
  }
  return "non_retryable";
}

export async function askGemini(
  prompt: string,
  options: AskGeminiOptions = {}
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const maxTotalTimeoutMs = options.timeoutMs ?? DEFAULT_MAX_TOTAL_TIMEOUT_MS;
  const primaryModel = options.model ?? DEFAULT_MODEL;
  const stageLabel = options.stage ? ` [${options.stage}]` : "";

  const baseOrder = [
    ...(stickyWorkingModel && !exhaustedModels.has(stickyWorkingModel) ? [stickyWorkingModel] : []),
    primaryModel,
    ...DEFAULT_FALLBACK_MODELS,
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: maxTotalTimeoutMs },
  });

  let lastError: unknown;
  const maxPasses = 2;

  for (let pass = 1; pass <= maxPasses; pass++) {
    const orderedModels = baseOrder.filter((m) => !exhaustedModels.has(m));
    if (orderedModels.length === 0) {
      throw new Error("All Gemini Free-Tier models have reached their daily quota limit (429).");
    }

    let sawTransient = false;

    for (let mIdx = 0; mIdx < orderedModels.length; mIdx++) {
      const model = orderedModels[mIdx];
      const hasNextModel = mIdx < orderedModels.length - 1;

      console.log(`\n=== GEMINI AI${stageLabel} (Pass ${pass}/${maxPasses}) ===`);
      console.log(`Trying ${model} (timeout ${Math.round(maxTotalTimeoutMs / 1000)}s)...`);

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        if (options.signal?.aborted) {
          throw new Error("Gemini request cancelled before execution.");
        }

        const controller = new AbortController();
        const onCallerAbort = () => controller.abort();
        options.signal?.addEventListener("abort", onCallerAbort, { once: true });
        const totalTimer = setTimeout(() => controller.abort(), maxTotalTimeoutMs);

        try {
          const start = Date.now();
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: { abortSignal: controller.signal },
          });
          const text = response.text || "";

          if (!text.trim()) {
            throw new Error("Gemini returned an empty response.");
          }

          stickyWorkingModel = model;
          const sec = ((Date.now() - start) / 1000).toFixed(1);
          console.log(`SUCCESS${stageLabel} (${model}) in ${sec}s (${text.length} chars).`);
          return text;
        } catch (error) {
          lastError = error;
          const kind = classifyError(error, Boolean(options.signal?.aborted));
          console.log(`FAILED${stageLabel} (${model}) attempt ${attempt}/${maxRetries} [${kind}]`);

          if (kind === "cancelled") throw error;

          if (kind === "quota_exhausted" || kind === "model_not_found") {
            exhaustedModels.add(model);
            if (stickyWorkingModel === model) stickyWorkingModel = null;
            if (hasNextModel) {
              console.log(`Skipping ${model} -> switching immediately to ${orderedModels[mIdx + 1]}...`);
            }
            break;
          }

          if (kind === "provider_5xx" || kind === "timeout" || kind === "rate_limit" || kind === "network") {
            sawTransient = true;
          }

          if (attempt >= maxRetries) {
            if (hasNextModel) {
              console.log(`Switching to ${orderedModels[mIdx + 1]}...`);
            }
            break;
          }

          const delay = DEFAULT_BASE_DELAY_MS * attempt;
          console.log(`Waiting ${(delay / 1000).toFixed(1)}s before retry...`);
          await wait(delay, options.signal);
        } finally {
          clearTimeout(totalTimer);
          options.signal?.removeEventListener("abort", onCallerAbort);
        }
      }
    }

    if (pass < maxPasses && sawTransient) {
      console.log(`Transient 503/timeout across models. Cooling down 6s before pass ${pass + 1}...`);
      await wait(6000, options.signal);
    } else {
      break;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Gemini${stageLabel} request failed across all models.`);
}