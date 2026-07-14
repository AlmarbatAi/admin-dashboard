"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { type LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: number;
  subtitle?: string;
  accentColor?: string;
  delay?: number;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  accentColor = "var(--accent)",
  delay = 0,
}: StatCardProps) {
  const isPositive = trend !== undefined ? trend >= 0 : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 200, damping: 25 }}
      whileHover={{ y: -4, transition: { type: "spring", stiffness: 300 } }}
      className="relative overflow-hidden rounded-2xl border p-5"
      style={{
        backgroundColor: "var(--card)",
        borderColor: "var(--border)",
      }}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${accentColor}15` }}
        >
          <Icon size={20} color={accentColor} strokeWidth={2} />
        </div>
        {trend !== undefined && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: delay + 0.3, type: "spring" }}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold"
            style={{
              backgroundColor: isPositive ? "rgba(0,208,132,0.1)" : "rgba(239,68,68,0.1)",
              color: isPositive ? "var(--accent)" : "var(--destructive)",
            }}
          >
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend)}%
          </motion.div>
        )}
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.15 }}
        className="text-sm font-medium"
        style={{ color: "var(--muted-foreground)" }}
      >
        {title}
      </motion.p>

      <motion.p
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: delay + 0.2, type: "spring", stiffness: 200 }}
        className="text-3xl font-bold mt-1"
        style={{ color: "var(--foreground)" }}
      >
        {value}
      </motion.p>

      {subtitle && (
        <p className="text-xs mt-2" style={{ color: "var(--muted-foreground)" }}>
          {subtitle}
        </p>
      )}

      <div
        className="absolute bottom-0 left-0 right-0 h-0.5"
        style={{
          background: `linear-gradient(90deg, ${accentColor}40, ${accentColor})`,
        }}
      />
    </motion.div>
  );
}
