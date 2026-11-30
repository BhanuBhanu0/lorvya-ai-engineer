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

  observations: string[];
  decisionsMade: string[];
  knownIssues: string[];

  taskGoal: string;

  // Current step being executed
  currentPlanStep: number;

  // Successfully completed plan steps
  completedPlanSteps: number[];
  requestApproval?: (proposal: { title: string; description: string; files: Array<{ path: string; before: string; after: string }> }) => Promise<boolean>;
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

    observations: [],
    decisionsMade: [],
    knownIssues: [],

    taskGoal: userRequest,

    currentPlanStep: 1,

    completedPlanSteps: [],
  };
}