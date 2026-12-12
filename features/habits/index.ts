// API pública client-safe de la feature. Las queries (server-only) están en ./server.
export { CheckInForm, HabitCharts, HabitDetail, HabitForm, TodayBoard } from "./components";
export {
  createHabit,
  deleteCheckIn,
  deleteHabit,
  saveCheckIn,
  setHabitArchived,
  updateHabit,
} from "./actions";
export {
  activityByDay,
  ALL_DAYS,
  completionRate,
  currentStreak,
  dayOfWeek,
  formatMinutes,
  formatSchedule,
  isScheduled,
  longestStreak,
  minutesPerDay,
  minutesPerWeek,
  periodRange,
  shiftPeriod,
  weekdaysMondayFirst,
  weekStart,
} from "./domain";
export type { ActivityView } from "./domain";
export { habitSchemas } from "./schemas";
export type { CheckInInput, HabitInput } from "./schemas";
export type { HabitCheckInDTO, HabitDTO } from "./types";
