export interface AgentContext {
  userRequest: string;
  projectPath: string;

  discoveredFiles: string[];

  currentFilePath: string;
  currentFileContent: string;

  analysisRequests: string[];
  testResults: string[];

  changesMade: string[];
  selectedTools: string[];
  toolHistory: string[];
  taskGoal: string;
}

export function createAgentContext(
  userRequest: string,
  projectPath: string
): AgentContext {
  return {
    userRequest,
    projectPath,

    discoveredFiles: [],

    currentFilePath: "",
    currentFileContent: "",

    analysisRequests: [],
    testResults: [],

    changesMade: [],
    selectedTools: [],
    toolHistory: [],

    taskGoal: userRequest,
  };
}