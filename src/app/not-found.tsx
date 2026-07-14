import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <h2 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Page not found</h2>
      <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
        style={{
          backgroundColor: "var(--primary)",
          color: "var(--primary-foreground)",
        }}
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
