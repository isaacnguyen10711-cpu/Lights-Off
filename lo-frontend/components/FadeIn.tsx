"use client";

import { motion } from "motion/react";
import { FadeInProps } from "../type";

// fades its children in when it shows up, and can slide them up (y) or grow them (scale) at the same time
const FadeIn = ({ children, className, y = 0, scale = 1, delay = 0, duration = 0.5 }: FadeInProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default FadeIn;
