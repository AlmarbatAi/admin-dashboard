import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function PUT(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  let body: { status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.status) {
    return NextResponse.json({ error: "Missing status" }, { status: 400 });
  }

  const validStatuses = ["new", "processing", "delivered"];
  if (!validStatuses.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  // Fetch current order status to validate transition
  const { data: currentOrder, error: fetchError } = await supabase
    .from("orders")
    .select("status")
    .eq("id", id)
    .single();

  if (fetchError || !currentOrder) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Validate status transition: new -> processing -> delivered
  const statusFlow = ["new", "processing", "delivered"];
  const currentIdx = statusFlow.indexOf(currentOrder.status);
  const nextIdx = statusFlow.indexOf(body.status);

  if (nextIdx !== currentIdx + 1) {
    return NextResponse.json(
      { error: `Cannot transition from ${currentOrder.status} to ${body.status}` },
      { status: 400 }
    );
  }

  // Decrement stock atomically when moving to "processing"
  if (body.status === "processing" && currentOrder.status === "new") {
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("product_id, quantity")
      .eq("order_id", id);

    if (itemsError) {
      return NextResponse.json({ error: "Failed to fetch order items" }, { status: 500 });
    }

    if (items) {
      for (const item of items) {
        // Use RPC for atomic decrement — prevents race condition
        const { error: rpcError } = await supabase.rpc("decrement_stock", {
          p_product_id: item.product_id,
          p_quantity: item.quantity,
        });

        // Fallback: if RPC doesn't exist, do manual decrement with guard
        if (rpcError) {
          const { data: product } = await supabase
            .from("products")
            .select("quantity")
            .eq("id", item.product_id)
            .single();

          const currentQty = product?.quantity ?? 0;
          if (currentQty < item.quantity) {
            // Skip — not enough stock, don't go negative
            continue;
          }
          const newQty = currentQty - item.quantity;
          const stockStatus = newQty > 10 ? "green" : newQty < 5 ? "red" : "yellow";

          await supabase
            .from("products")
            .update({ quantity: newQty, stock_status: stockStatus })
            .eq("id", item.product_id)
            .gte("quantity", item.quantity); // Guard against race
        }
      }
    }
  }

  const { error } = await supabase
    .from("orders")
    .update({ status: body.status })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
