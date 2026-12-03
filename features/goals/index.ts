// API pública client-safe de la feature. Las queries (server-only) están en ./server.
export { GoalForm, GoalsBoard } from "./components";
export { addContribution, createGoal, deleteContribution, deleteGoal, updateGoal } from "./actions";
export { computeGoalProgress } from "./domain";
export type { GoalProgress, GoalStatus } from "./domain";
export { contributionInputSchema, goalInputSchema } from "./schemas";
export type { ContributionInput, GoalInput } from "./schemas";
export type { GoalContributionDTO, GoalDTO } from "./types";
