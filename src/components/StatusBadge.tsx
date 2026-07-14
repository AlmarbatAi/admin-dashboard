"use client";

import { motion } from "framer-motion";

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  new: {
    label: "New",
    color: "#005a87",
    bg: "rgba(0,90,135,0.1)",
  },
  processing: {
    label: "Processing",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.1)",
  },
  delivered: {
    label: "Delivered",
    color: "#00d084",
    bg: "rgba(0,208,132,0.1)",
  },
  default: {
    label: "Unknown",
    color: "#6b7280",
    bg: "rgba(107,114,128,0.1)",
  },
};

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.default;

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{
        backgroundColor: config.bg,
        color: config.color,
      }}
    >
      <motion.span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: config.color }}
        animate={{ opacity: [1, 0.5, 1] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      />
      {config.label}
    </motion.span>
  );
}
