"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { clsx } from "clsx";

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function MotionCard({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      layout
      whileHover={{ y: -3, scale: 1.006 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={clsx("min-w-0", className)}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
  compact = false
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  compact?: boolean;
}) {
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { stiffness: 90, damping: 18 });
  const formatter = useMemo(() => {
    return new Intl.NumberFormat("en-US", {
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: 0
    });
  }, [compact]);
  const display = useTransform(spring, (latest) => `${prefix}${formatter.format(latest)}${suffix}`);
  const [text, setText] = useState(`${prefix}0${suffix}`);

  useEffect(() => {
    const unsubscribe = display.on("change", setText);
    motionValue.set(value);
    return unsubscribe;
  }, [display, motionValue, value]);

  return <span>{text}</span>;
}
