export type StockStatus = "green" | "yellow" | "red";
export type OrderStatus = "new" | "processing" | "delivered";

export interface User {
  id: string;
  email: string;
  restaurant_name: string;
  contact_name: string;
  restaurant_type: string | null;
  delivery_address: string | null;
  phone: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  unit_of_measure: string;
  price: number;
  image_url: string | null;
  quantity: number;
  stock_status: StockStatus;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  status: OrderStatus;
  total_amount: number;
  order_notes: string | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
}
