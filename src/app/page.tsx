"use client"

import React, { useCallback, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import dynamic from "next/dynamic"
import { motion } from "framer-motion"
import { DollarSign, ShoppingCart, Package, TrendingUp, BarChart3 } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { useAnalytics } from "@/hooks/use-analytics"

const ChartsSection = dynamic(
  () => import("@/components/ChartsSection").then((m) => m.ChartsSection),
  { ssr: false, loading: () => <div className="h-96 rounded-2xl animate-pulse" style={{ backgroundColor: "var(--muted)" }} /> }
)

const supabase = createClient()

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200, damping: 25 } },
}

export default function DashboardPage() {
  const [productCount, setProductCount] = useState<number | null>(null)
  const [newOrderCount, setNewOrderCount] = useState<number | null>(null)
  const { dailySales, topProducts, orderStatuses, weeklyComp, totalRevenue } = useAnalytics()

  const loadStats = useCallback(async () => {
    const { count: pCount } = await supabase
      .from("products")
      .select("*", { count: "exact", head: true })
    setProductCount(pCount ?? 0)

    const { count: nCount } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "new")
    setNewOrderCount(nCount ?? 0)
  }, [])

  useEffect(() => {
    loadStats()
    const interval = setInterval(loadStats, 30000)
    return () => clearInterval(interval)
  }, [loadStats])

  useEffect(() => {
    const channel = supabase
      .channel("dashboard-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, () => loadStats())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () => loadStats())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "products" }, () => loadStats())
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "products" }, () => loadStats())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [loadStats])

  const formatCurrency = (v: number) => `$${v.toFixed(2)}`

  const weeklyRevenueTrend = weeklyComp
    ? Math.round(((weeklyComp.thisWeek.revenue - weeklyComp.lastWeek.revenue) / (weeklyComp.lastWeek.revenue || 1)) * 100)
    : undefined

  const weeklyOrdersTrend = weeklyComp
    ? Math.round(((weeklyComp.thisWeek.orders - weeklyComp.lastWeek.orders) / (weeklyComp.lastWeek.orders || 1)) * 100)
    : undefined

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted-foreground)" }}>
          Your business overview at a glance
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          icon={DollarSign}
          trend={weeklyRevenueTrend}
          subtitle="Last 30 days"
          accentColor="var(--accent)"
          delay={0}
        />
        <StatCard
          title="Total Orders"
          value={String(dailySales.reduce((s, d) => s + d.orders, 0))}
          icon={ShoppingCart}
          trend={weeklyOrdersTrend}
          subtitle="Last 30 days"
          accentColor="#005a87"
          delay={0.1}
        />
        <StatCard
          title="Products"
          value={String(productCount ?? "—")}
          icon={Package}
          subtitle="In catalog"
          accentColor="#f59e0b"
          delay={0.2}
        />
        <StatCard
          title="New Orders"
          value={String(newOrderCount ?? "—")}
          icon={BarChart3}
          subtitle="Awaiting processing"
          accentColor="#8b5cf6"
          delay={0.3}
        />
      </div>

      {weeklyComp && (
        <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            className="rounded-2xl border p-5 flex items-center gap-4"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: "rgba(0,208,132,0.1)" }}>
              <TrendingUp size={22} color="var(--accent)" strokeWidth={2} />
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: "var(--muted-foreground)" }}>Revenue this week</p>
              <p className="text-xl font-bold mt-0.5" style={{ color: "var(--foreground)" }}>
                {formatCurrency(weeklyComp.thisWeek.revenue)}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                vs {formatCurrency(weeklyComp.lastWeek.revenue)} last week
              </p>
            </div>
          </div>
          <div
            className="rounded-2xl border p-5 flex items-center gap-4"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: "rgba(0,90,135,0.1)" }}>
              <ShoppingCart size={22} color="#005a87" strokeWidth={2} />
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: "var(--muted-foreground)" }}>Orders this week</p>
              <p className="text-xl font-bold mt-0.5" style={{ color: "var(--foreground)" }}>
                {weeklyComp.thisWeek.orders}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                vs {weeklyComp.lastWeek.orders} last week
              </p>
            </div>
          </div>
        </motion.div>
      )}

      <ChartsSection dailySales={dailySales} topProducts={topProducts} orderStatuses={orderStatuses} />
    </motion.div>
  )
}
