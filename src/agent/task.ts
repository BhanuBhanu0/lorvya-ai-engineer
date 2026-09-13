export interface AgentTask {
  goal: string;
  createdAt: Date;
}

export function createTask(goal: string): AgentTask {
  return {
    goal,
    createdAt: new Date(),
  };
}