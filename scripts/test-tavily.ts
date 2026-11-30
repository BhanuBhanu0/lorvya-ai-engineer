import { searchWeb } from "../src/ai/webSearch";

async function main(): Promise<void> {
  console.log("Testing Tavily web search...");
  const started = Date.now();

  try {
    const results = await searchWeb("latest AI news");

    console.log(`Search completed in ${Date.now() - started} ms.`);
    console.log(`Results returned: ${results.length}`);

    for (const [index, result] of results.entries()) {
      console.log(`\n${index + 1}. ${result.title}`);
      console.log(`URL: ${result.url}`);
      console.log(`Summary: ${result.content.slice(0, 200)}`);
    }

    if (results.length === 0) {
      throw new Error("No usable search results returned.");
    }

    console.log("\nTAVILY SEARCH TEST PASSED");
  } catch (error) {
    console.error(
      "TAVILY SEARCH TEST FAILED:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exitCode = 1;
  }
}

void main();