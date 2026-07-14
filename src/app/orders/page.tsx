"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Package, Clock, Truck, CheckCircle2, AlertTriangle } from "lucide-react";
import type { OrderStatus } from "@/lib/database.types";

const supabase = createClient();

const PAGE_SIZE = 20;

const statusFlow: OrderStatus[] = ["new", "processing", "delivered"];

const statusIcons: Record<OrderStatus, typeof Package> = {
  new: Clock,
  processing: Truck,
  delivered: CheckCircle2,
};

type OrderWithUser = {
  id: string;
  user_id: string;
  status: OrderStatus;
  total_amount: number;
  order_notes: string | null;
  created_at: string;
  user: {
    restaurant_name: string;
    contact_name: string;
    email: string;
    phone: string | null;
    delivery_address: string | null;
  } | null;
};

type ItemWithProduct = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  product: {
    name: string;
    price: number;
    quantity: number;
    stock_status: string;
  } | null;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200, damping: 25 } },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<Record<string, ItemWithProduct[]>>({});
  const [orderStockIssues, setOrderStockIssues] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*, user:users(restaurant_name, contact_name, email, phone, delivery_address)")
      .order("created_at", { ascending: false });
    if (data) {
      setOrders(data as OrderWithUser[]);
      const orderIds = data.map((o) => o.id);
      if (orderIds.length > 0) {
        const { data: items } = await supabase
          .from("order_items")
          .select("*, product:products(name, price, quantity, stock_status)")
          .in("order_id", orderIds);
        if (items) {
          const itemsMap: Record<string, ItemWithProduct[]> = {};
          const issuesMap: Record<string, boolean> = {};
          for (const item of items as ItemWithProduct[]) {
            if (!itemsMap[item.order_id]) itemsMap[item.order_id] = [];
            itemsMap[item.order_id].push(item);
            if ((item.product?.quantity ?? 0) === 0) {
              issuesMap[item.order_id] = true;
            }
          }
          setOrderItems(itemsMap);
          setOrderStockIssues(issuesMap);
        }
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  useEffect(() => {
    const channel = supabase
      .channel("orders-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        async (payload) => {
          const newUserId = payload.new.user_id as string;
          const { data: user } = await supabase
            .from("users")
            .select("restaurant_name, contact_name, email, phone, delivery_address")
            .eq("id", newUserId)
            .single();
          const newOrder: OrderWithUser = {
            ...(payload.new as OrderWithUser),
            user,
          };
          setOrders((prev) => [newOrder, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        (payload) => {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === payload.new.id ? { ...o, ...payload.new } : o
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadItems(orderId: string) {
    const { data } = await supabase
      .from("order_items")
      .select("*, product:products(name, price, quantity, stock_status)")
      .eq("order_id", orderId);
    if (data) {
      const items = data as ItemWithProduct[];
      setOrderItems((prev) => ({ ...prev, [orderId]: items }));
      const hasIssue = items.some((item) => (item.product?.quantity ?? 0) === 0);
      setOrderStockIssues((prev) => ({ ...prev, [orderId]: hasIssue }));
    }
  }

  async function updateStatus(orderId: string, currentStatus: OrderStatus) {
    const idx = statusFlow.indexOf(currentStatus);
    if (idx >= statusFlow.length - 1) return;
    const next = statusFlow[idx + 1];

    // Optimistic update
    setUpdatingId(orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: next } : o))
    );

    try {
      const res = await fetch(`/api/orders?id=${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });

      if (!res.ok) {
        // Rollback on failure
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: currentStatus } : o))
        );
      }
    } catch {
      // Rollback on network error
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: currentStatus } : o))
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function toggleExpand(orderId: string) {
    if (expandedId === orderId) {
      setExpandedId(null);
    } else {
      setExpandedId(orderId);
      if (!orderItems[orderId]) loadItems(orderId);
    }
  }

  const totalPages = Math.ceil(orders.length / PAGE_SIZE);
  const paginatedOrders = orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-32 rounded-lg animate-pulse" style={{ backgroundColor: "var(--muted)" }} />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl animate-pulse" style={{ backgroundColor: "var(--muted)" }} />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Orders</h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted-foreground)" }}>
            {orders.length} total order{orders.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div
          className="rounded-2xl border p-12 text-center"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <Package size={48} className="mx-auto mb-4" style={{ color: "var(--muted-foreground)", opacity: 0.4 }} />
          <p className="text-lg font-medium" style={{ color: "var(--foreground)" }}>No orders yet</p>
          <p className="text-sm mt-1" style={{ color: "var(--muted-foreground)" }}>
            New orders will appear here in real-time.
          </p>
        </div>
      ) : (
        <>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            <AnimatePresence mode="popLayout">
              {paginatedOrders.map((order) => {
                const StatusIcon = statusIcons[order.status];
                const isExpanded = expandedId === order.id;
                return (
                  <motion.div
                    key={order.id}
                    variants={itemVariants}
                    layout
                    className="rounded-2xl border overflow-hidden"
                    style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                  >
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                            style={{
                              backgroundColor:
                                order.status === "new"
                                  ? "rgba(0,90,135,0.1)"
                                  : order.status === "processing"
                                  ? "rgba(245,158,11,0.1)"
                                  : "rgba(0,208,132,0.1)",
                            }}
                          >
                            <StatusIcon
                              size={18}
                              color={
                                order.status === "new"
                                  ? "#005a87"
                                  : order.status === "processing"
                                  ? "#f59e0b"
                                  : "#00d084"
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
                              {order.user?.restaurant_name || "Unknown"}
                            </p>
                            <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                              {order.user?.contact_name}
                              {order.user?.phone && <span> &middot; {order.user?.phone}</span>}
                            </p>
                            {order.user?.delivery_address && (
                              <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                                {order.user?.delivery_address}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <StatusBadge status={order.status} />
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: "1px solid var(--border)" }}>
                        <div className="flex items-center gap-3">
                          <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                            {formatDate(order.created_at)}
                          </span>
                          {orderStockIssues[order.id] && order.status !== "delivered" && (
                            <span className="flex items-center gap-1 text-xs font-medium" style={{ color: "var(--destructive)" }}>
                              <AlertTriangle size={12} />
                              Stock issue
                            </span>
                          )}
                        </div>
                        <span className="text-base font-bold" style={{ color: "var(--foreground)" }}>
                          ${parseFloat(order.total_amount.toString()).toFixed(2)}
                        </span>
                      </div>

                      {order.order_notes && (
                        <p className="mt-2 text-xs italic" style={{ color: "var(--muted-foreground)" }}>
                          &quot;{order.order_notes}&quot;
                        </p>
                      )}

                      <div className="flex items-center gap-2 mt-3">
                        {order.status !== "delivered" && (
                          <Button
                            size="sm"
                            onClick={() => updateStatus(order.id, order.status)}
                            disabled={updatingId === order.id}
                          >
                            {updatingId === order.id ? "Updating..." : `Mark as ${statusFlow[statusFlow.indexOf(order.status) + 1]}`}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpand(order.id)}
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          {isExpanded ? "Hide" : "Items"}
                        </Button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-0 space-y-2">
                            <div className="h-px" style={{ backgroundColor: "var(--border)" }} />
                            {(!orderItems[order.id] || orderItems[order.id].length === 0) && (
                              <p className="text-sm py-2" style={{ color: "var(--muted-foreground)" }}>
                                Loading items...
                              </p>
                            )}
                            {orderItems[order.id]?.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between text-sm py-1.5"
                              >
                                <span className="flex items-center gap-2">
                                  <span style={{ color: "var(--foreground)" }}>{item.product?.name || "Unknown"}</span>
                                  <span style={{ color: "var(--muted-foreground)" }}>x{item.quantity}</span>
                                  {(item.product?.quantity ?? 0) === 0 && (
                                    <span
                                      className="text-xs font-semibold px-1.5 py-0.5 rounded"
                                      style={{ color: "var(--destructive)", backgroundColor: "rgba(239,68,68,0.1)" }}
                                    >
                                      Out of stock
                                    </span>
                                  )}
                                </span>
                                <span style={{ color: "var(--muted-foreground)" }}>
                                  ${item.product
                                    ? (item.product.price * item.quantity).toFixed(2)
                                    : "—"}
                                </span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm px-3" style={{ color: "var(--muted-foreground)" }}>
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
