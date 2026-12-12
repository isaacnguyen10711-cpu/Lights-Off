import type { ReactNode } from "react";

export type QueryProviderProps = {
  children: ReactNode;
};

export type SignInDetails = {
  email: string;
  password: string;
};

export type ScoreBoxProps = {
  label: string;
  score: number | null;
};

export type HabitProps = {

  label: string;
  value: string;
};


export type ChoiceProps = {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
  // "checkbox" lets them pick more than one, radio is the default
  type?: "radio" | "checkbox";
};

export type CalendarDayProps = {
  day: number;
  hours: number | null;
  quality: number | null;
  selected?: boolean;
  onClick?: () => void;
};

export type StatBoxProps = {
  label: string;
  value: string;
};

export type NightDetailsProps = {
  log: SleepLogProps;
  // false for nights in a locked month
  canEdit: boolean;
};

export type SleepLogProps = {
  sleepLogId: number;
  date: string;
  bedtime: string;
  wakeUpTime: string;
  hoursSlept: number;
  quality: number;
  caffeineAfter3pm: boolean | null;
  exercised: boolean | null;
  stressLevel: number | null;
  screenTimeBeforeBed: number | null;
  afternoonNapDuration: number | null;
  lastNightFeedback: string | null;
};


export type PopUpDialogProps = {
  title: string;
  message: string;
  firstButtonText: string;
  secondButtonText?: string;
  onFirstButtonClick: () => void;
  onSecondButtonClick?: () => void;
};

export type EmptyNightProps = {
  // the night they tapped, like "2026-11-15"
  date: string;
  // false for days that haven't happened yet, or are in a locked month
  canLog: boolean;
};

export type FadeInProps = {
  children: ReactNode;
  className?: string;
  // how far below (y) or how small (scale) it starts before sliding or growing into place
  y?: number;
  scale?: number;
  // seconds to wait before starting, used to make boxes show up one after another
  delay?: number;
  duration?: number;
};
