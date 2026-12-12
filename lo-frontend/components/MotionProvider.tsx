"use client";

import { MotionConfig } from "motion/react";

// if the user turned off animations in their phone or computer settings,
// motion skips the sliding and growing and only does the quick fades
const MotionProvider = ({ children }: { children: React.ReactNode }) => {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export default MotionProvider;
