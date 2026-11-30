import dotenv from "dotenv";

dotenv.config();

export interface WebSearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export async function searchWeb(query: string): Promise<WebSearchResult[]> {
  const normalizedQuery = query.trim();

  if (!normalizedQuery || normalizedQuery.length > 500) {
    throw new Error("Search query must contain 1 to 500 characters.");
  }

  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    throw new Error("TAVILY_API_KEY is not configured.");
  }

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      api_key: apiKey,
      query: normalizedQuery,
      topic: "general",
      search_depth: "basic",
      max_results: 5,
      include_answer: false,
      include_raw_content: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Web search failed with HTTP ${response.status}.`);
  }

  const data: unknown = await response.json();

  if (
    typeof data !== "object" ||
    data === null ||
    !("results" in data) ||
    !Array.isArray(data.results)
  ) {
    throw new Error("Web search returned an unexpected response.");
  }

  return data.results
    .filter(
      (item): item is {
        title: string;
        url: string;
        content: string;
        score?: number;
      } =>
        typeof item === "object" &&
        item !== null &&
        "title" in item &&
        typeof item.title === "string" &&
        "url" in item &&
        typeof item.url === "string" &&
        "content" in item &&
        typeof item.content === "string",
    )
    .filter((item) => {
      try {
        const url = new URL(item.url);
        return url.protocol === "https:" || url.protocol === "http:";
      } catch {
        return false;
      }
    })
    .slice(0, 5)
    .map((item) => ({
      title: item.title,
      url: item.url,
      content: item.content,
      score: typeof item.score === "number" ? item.score : 0,
    }));
}