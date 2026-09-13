export interface AgentTool {
  name: string;
  description: string;
}

export const toolRegistry: AgentTool[] = [
  {
    name: "projectScanner",
    description: "Scans the project and lists files and folders.",
  },
  {
    name: "fileReader",
    description: "Reads the contents of a file.",
  },
  {
    name: "codeAnalyzer",
    description: "Analyzes source code for issues and improvements.",
  },
  {
    name: "fileEditor",
    description: "Writes or modifies a file inside the project directory.",
  },
  {
    name: "commandRunner",
    description: "Runs a shell command inside the project directory.",
  },
  {
    name: "testRunner",
    description: "Runs the project's test suite.",
  },
  {
    name: "report",
    description: "Generates a final report from the agent context.",
  },
];
