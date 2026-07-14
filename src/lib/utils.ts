import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  const y = d.getFullYear()
  const m = pad(d.getMonth() + 1)
  const day = pad(d.getDate())
  const h = d.getHours()
  const min = pad(d.getMinutes())
  const ampm = h >= 12 ? "PM" : "AM"
  const h12 = h % 12 || 12
  return `${y}-${m}-${day} ${h12}:${min} ${ampm}`
}
