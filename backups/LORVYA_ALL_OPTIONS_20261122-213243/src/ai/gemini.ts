import dotenv from "dotenv";

dotenv.config();

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isQuotaExhaustedError(
  error: unknown
): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    message.includes("quota exceeded") ||
    message.includes("resource_exhausted") ||
    message.includes("free_tier_requests")
  );
}

function isRetryableError(
  error: unknown
): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  if (isQuotaExhaustedError(error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    message.includes("503") ||
    message.includes("unavailable") ||
    message.includes("429") ||
    message.includes("too many requests") ||
    message.includes("rate limit") ||
    message.includes("timeout") ||
    message.includes("504") ||
    message.includes("deadline_exceeded") ||
    message.includes("deadline expired") ||
    message.includes("network") ||
    error.name === "AbortError" ||
    message.includes("operation was aborted") ||
    message.includes("aborted")
  );
}

export async function askGemini(
  prompt: string
): Promise<string> {
  console.log("\n=== GEMINI AI ===");
  console.log("Sending request to Gemini...");

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured."
    );
  }

  try {
    const { GoogleGenAI } =
      await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 120000,
      },
    });

    for (
      let attempt = 1;
      attempt <= MAX_RETRIES;
      attempt++
    ) {
      try {
        console.log(
          `Gemini attempt ${attempt}/${MAX_RETRIES}...`
        );

        const response =
          await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: prompt,
          });

        const text = response.text;

        if (!text) {
          throw new Error(
            "Gemini returned an empty response."
          );
        }

        console.log(
          "Gemini response received."
        );

        return text;
      } catch (error) {
        console.log(
          `Gemini attempt ${attempt} failed.`
        );

        if (error instanceof Error) {
          console.log(error.message);
        }

        const canRetry =
          isRetryableError(error) &&
          attempt < MAX_RETRIES;

        if (!canRetry) {
          throw error;
        }

        console.log(
          `Waiting ${RETRY_DELAY_MS / 1000} seconds before retry...`
        );

        await wait(RETRY_DELAY_MS);
      }
    }

    throw new Error(
      "Gemini request failed after all retry attempts."
    );
  } catch (error) {
    console.log(
      "Gemini request failed permanently."
    );

    if (error instanceof Error) {
      console.log(error.message);
    }

    throw error;
  }
}