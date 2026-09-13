import { askGemini } from "./gemini";

export async function analyzeWithGemini(
  context: string
): Promise<string> {

  console.log(
    "\n=== GEMINI CODE ANALYZER ==="
  );

  console.log(
    "Sending Agent Context to Gemini..."
  );

  const prompt = `
You are the intelligence engine of an autonomous AI Software Engineer.

Your job is to analyze the current Agent Context and recommend the
MOST APPROPRIATE NEXT ACTION for the software-engineering agent.

You must NOT modify files yourself.

Analyze the project carefully and determine what the agent should do next.

Possible actions are:

1. SCAN_PROJECT
   Use when the project structure has not been discovered.

2. READ_FILE
   Use when an important project file needs to be inspected.

3. ANALYZE_CODE
   Use when source code needs deeper analysis.

4. RUN_TESTS
   Use when the project should be tested.

5. INVESTIGATE_FAILURE
   Use when tests or commands have produced errors or failures.

6. RUN_COMMAND
   Use when a shell command is required.

7. GENERATE_REPORT
   Use when enough information has been collected and the project
   should be summarized.

8. FINISH
   Use only when the requested task is completely finished.

=========================================================
IMPORTANT DECISION RULES
=========================================================

- Do not recommend SCAN_PROJECT if project files are already discovered.
- Do not recommend READ_FILE repeatedly if the relevant file has already
  been inspected.
- If test results show failure or error, prioritize INVESTIGATE_FAILURE.
- If source code has not been analyzed and analysis is requested,
  recommend ANALYZE_CODE.
- If the project has been inspected and analyzed, recommend RUN_TESTS
  before generating the final report.
- After successful tests and sufficient analysis, recommend
  GENERATE_REPORT.
- Do not recommend an action that has already been completed unless
  there is a clear reason to repeat it.
- Choose ONE next action only.

=========================================================
RESPONSE FORMAT
=========================================================

Your response MUST begin with exactly one of these action names:

SCAN_PROJECT
READ_FILE
ANALYZE_CODE
RUN_TESTS
INVESTIGATE_FAILURE
RUN_COMMAND
GENERATE_REPORT
FINISH

Then provide a short explanation.

Example:

ANALYZE_CODE

The project structure and configuration have already been inspected.
The next step is to analyze the main source code.

=========================================================
PROJECT ANALYSIS
=========================================================

Also explain briefly:

- Current project purpose
- Important architecture observations
- Possible bugs or weaknesses
- Testing observations
- Most important improvement

Do not modify any files.

=========================================================
AGENT CONTEXT
=========================================================

${context}

=========================================================
END AGENT CONTEXT
=========================================================
`;

  try {

    const analysis =
      await askGemini(
        prompt
      );

    console.log(
      "\n=== GEMINI ANALYSIS RECEIVED ==="
    );

    console.log(
      analysis
    );

    return analysis;

  } catch (error) {

    console.log(
      "\n=== GEMINI ANALYSIS FAILED ==="
    );

    if (
      error instanceof Error
    ) {

      console.log(
        error.message
      );

      return (
        "RUN_TESTS\n\nGemini analysis failed. Verify the current project state by running the tests."
      );
    }

    return (
      "RUN_TESTS\n\nGemini analysis failed. Verify the current project state by running the tests."
    );
  }
}