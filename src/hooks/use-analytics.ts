"use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"

const supabase = createClient()

export type DailySale = {
  date: string
  revenue: number
  orders: number
}

export type TopProduct = {
  name: string
  revenue: number
  quantity: number
}

export type OrderStatusCount = {
  status: string
  count: number
  fill: string
}

export type WeeklyComparison = {
  thisWeek: { revenue: number; orders: number }
  lastWeek: { revenue: number; orders: number }
}

export function useAnalytics() {
  const [dailySales, setDailySales] = useState<DailySale[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [orderStatuses, setOrderStatuses] = useState<OrderStatusCount[]>([])
  const [weeklyComp, setWeeklyComp] = useState<WeeklyComparison | null>(null)
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    try {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      const startDate = thirtyDaysAgo.toISOString()

      const { data: orders } = await supabase
        .from("orders")
        .select("id, total_amount, status, created_at")
        .gte("created_at", startDate)
        .order("created_at", { ascending: true })

      if (orders) {
        let revenueSum = 0
        const dailyMap = new Map<string, { revenue: number; orders: number }>()
        for (const o of orders) {
          const amt = Number(o.total_amount)
          revenueSum += amt
          const day = o.created_at.split("T")[0]
          const prev = dailyMap.get(day) || { revenue: 0, orders: 0 }
          dailyMap.set(day, {
            revenue: prev.revenue + amt,
            orders: prev.orders + 1,
          })
        }
        setTotalRevenue(revenueSum)
        setDailySales(
          Array.from(dailyMap.entries()).map(([date, data]) => ({
            date,
            revenue: data.revenue,
            orders: data.orders,
          }))
        )

        const statusMap = new Map<string, number>()
        for (const o of orders) {
          statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1)
        }
        const colors: Record<string, string> = {
          new: "var(--chart-1)",
          processing: "var(--chart-3)",
          delivered: "var(--chart-2)",
        }
        setOrderStatuses(
          Array.from(statusMap.entries()).map(([status, count]) => ({
            status,
            count,
            fill: colors[status] || "var(--chart-4)",
          }))
        )

        const now = new Date()
        const startOfThisWeek = new Date(now)
        startOfThisWeek.setDate(now.getDate() - now.getDay())
        startOfThisWeek.setHours(0, 0, 0, 0)
        const startOfLastWeek = new Date(startOfThisWeek)
        startOfLastWeek.setDate(startOfLastWeek.getDate() - 7)

        let thisWeekRevenue = 0
        let thisWeekOrders = 0
        let lastWeekRevenue = 0
        let lastWeekOrders = 0

        for (const o of orders) {
          const d = new Date(o.created_at)
          if (d >= startOfThisWeek) {
            thisWeekRevenue += Number(o.total_amount)
            thisWeekOrders += 1
          } else if (d >= startOfLastWeek && d < startOfThisWeek) {
            lastWeekRevenue += Number(o.total_amount)
            lastWeekOrders += 1
          }
        }
        setWeeklyComp({
          thisWeek: { revenue: thisWeekRevenue, orders: thisWeekOrders },
          lastWeek: { revenue: lastWeekRevenue, orders: lastWeekOrders },
        })
      }

      if (orders && orders.length > 0) {
        const orderIds = orders.map((o) => o.id)
        const { data: items } = await supabase
          .from("order_items")
          .select("quantity, product:products(name, price)")
          .in("order_id", orderIds)

        if (items) {
          const productMap = new Map<string, { name: string; revenue: number; quantity: number }>()
          for (const item of items) {
            const name = (item.product as { name?: string })?.name || "Unknown"
            const price = Number((item.product as { price?: number })?.price || 0)
            const prev = productMap.get(name) || { name, revenue: 0, quantity: 0 }
            productMap.set(name, {
              name,
              revenue: prev.revenue + price * item.quantity,
              quantity: prev.quantity + item.quantity,
            })
          }
          setTopProducts(
            Array.from(productMap.values())
              .sort((a, b) => b.revenue - a.revenue)
              .slice(0, 5)
          )
        }
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 30000)
    return () => clearInterval(interval)
  }, [fetchAll])

  return { dailySales, topProducts, orderStatuses, weeklyComp, totalRevenue, loading }
}
