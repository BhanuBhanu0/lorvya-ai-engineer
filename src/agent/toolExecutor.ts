import path from "path";
import { scanProject } from "../tools/projectScanner";
import { readFile } from "../tools/fileReader";
import { writeFile } from "../tools/fileEditor";
import { runCommand } from "../tools/commandRunner";
import { analyzeCodeFile } from "../tools/codeAnalyzer";
import { runTests } from "../tools/testRunner";
import { AgentContext } from "./agentContext";
import { generateLocalFix } from "./aiFixer";

function getSafeProjectPath(
  projectPath: string,
  targetFile: string
): string {
  const fullPath = path.isAbsolute(targetFile)
    ? targetFile
    : path.join(projectPath, targetFile);

  const resolvedProjectPath = path.resolve(projectPath);
  const resolvedFilePath = path.resolve(fullPath);

  if (
    resolvedFilePath !== resolvedProjectPath &&
    !resolvedFilePath.startsWith(
      resolvedProjectPath + path.sep
    )
  ) {
    throw new Error(
      "File access outside the project directory is not allowed."
    );
  }

  return resolvedFilePath;
}

export async function executeTool(
  tool: string,
  projectPath: string,
  targetFile?: string,
  context?: AgentContext
): Promise<string> {
  switch (tool) {
    case "projectScanner": {
      console.log("\n=== PROJECT SCANNER ===");

      const result = await scanProject(projectPath);

      return JSON.stringify(result, null, 2);
    }

    case "fileReader": {
      console.log("\n=== FILE READER ===");

      const fileToRead =
        targetFile || "package.json";

      const safePath = getSafeProjectPath(
        projectPath,
        fileToRead
      );

      return await readFile(
        projectPath,
        safePath
      );
    }

    case "codeAnalyzer": {
      console.log("\n=== CODE ANALYZER ===");

      const fileToAnalyze =
        targetFile || "src/agent/agent.ts";

      const fullPath =
        getSafeProjectPath(
          projectPath,
          fileToAnalyze
        );

      const result =
        await analyzeCodeFile(fullPath);

      return JSON.stringify(
        result,
        null,
        2
      );
    }

    case "fileEditor": {
      console.log("\n=== FILE EDITOR ===");

      if (!context) {
        throw new Error(
          "Agent context is required for file editing."
        );
      }

      if (!context.currentFilePath) {
        throw new Error(
          "No target file is available for editing."
        );
      }

      const safeCurrentFilePath =
        getSafeProjectPath(
          projectPath,
          context.currentFilePath
        );

      context.currentFileContent =
        await readFile(
          projectPath,
          safeCurrentFilePath
        );

      const fix =
        generateLocalFix(context);

      const safeFixPath =
        getSafeProjectPath(
          projectPath,
          fix.filePath
        );

      if (!context.requestApproval) {
        throw new Error("File edit blocked: approval service unavailable.");
      }

      const approved = await context.requestApproval({
        title: "Approve code modification",
        description: fix.explanation,
        files: [{
          path: safeFixPath,
          before: context.currentFileContent,
          after: fix.fixedCode
        }]
      });

      if (!approved) {
        throw new Error("File edit rejected or approval expired. No changes written.");
      }

      const result =
        writeFile(
          projectPath,
          safeFixPath,
          fix.fixedCode
        );

      context.changesMade.push(
        `${safeFixPath}: ${fix.explanation}`
      );

      context.currentFilePath =
        safeFixPath;

      context.currentFileContent =
        fix.fixedCode;

      console.log(
        `File Editor successfully updated: ${safeFixPath}`
      );

      return result;
    }

    case "commandRunner": {
      console.log(
        "\n=== COMMAND RUNNER ==="
      );

      const command =
        "node --version";

      return await runCommand(
        command,
        projectPath
      );
    }

    case "testRunner": {
      console.log(
        "\n=== TEST RUNNER ==="
      );

      const result =
        await runTests(projectPath);

      if (context) {
        context.testResults.push(
          result
        );
      }

      return result;
    }

    case "report": {
      console.log(
        "\n=== REPORT ==="
      );

      if (!context) {
        return "No agent context available.";
      }

      const report = {
        task: context.userRequest,
        taskGoal: context.taskGoal,
        discoveredFiles:
          context.discoveredFiles,
        currentFile:
          context.currentFilePath,
        selectedTools:
          context.selectedTools,
        toolHistory:
          context.toolHistory,
        changesMade:
          context.changesMade,
        testResults:
          context.testResults,
        observations:
          context.observations,
        decisionsMade:
          context.decisionsMade,
        knownIssues:
          context.knownIssues,
        currentPlanStep:
          context.currentPlanStep,
        completedPlanSteps:
          context.completedPlanSteps
      };

      return JSON.stringify(
        report,
        null,
        2
      );
    }

    default:
      throw new Error(
        `Unknown tool: ${tool}`
      );
  }
}