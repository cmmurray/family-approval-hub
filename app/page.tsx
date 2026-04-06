"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";

interface Approval {
  id: string;
  title: string;
  description: string;
  amount?: string;
  requestor: string;
  metadata?: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
}

type Filter = "pending" | "history" | "all";

function timeAgo(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function StatusBadge({ status }: { status: Approval["status"] }) {
  const classes = {
    pending: "bg-amber-500/15 text-amber-400 border-amber-500/25",
    approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    rejected: "bg-red-500/15 text-red-400 border-red-500/25",
  }[status];
  const icons = { pending: "⏳", approved: "✓", rejected: "✗" };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${classes}`}>
      {icons[status]} {status}
    </span>
  );
}

function RequestorBadge({ name }: { name: string }) {
  const colors: Record<string, string> = {
    Claude: "bg-violet-500/20 text-violet-300 border-violet-500/30",
    System: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  };
  const cls = colors[name] || "bg-zinc-700/50 text-zinc-300 border-zinc-600/50";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {name}
    </span>
  );
}

function ApprovalCard({
  approval,
  token,
  onUpdate,
}: {
  approval: Approval;
  token: string;
  onUpdate: (id: string, status: "approved" | "rejected") => void;
}) {
  const [loading, setLoading] = useState<"approved" | "rejected" | null>(null);

  const act = async (status: "approved" | "rejected") => {
    if (loading) return;
    setLoading(status);
    try {
      const res = await fetch(`/api/approvals/${approval.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, status }),
      });
      if (res.ok) onUpdate(approval.id, status);
    } finally {
      setLoading(null);
    }
  };

  const isPending = approval.status === "pending";

  return (
    <div className={`card-enter rounded-2xl border p-4 space-y-3 transition-all ${
      isPending
        ? "bg-zinc-900 border-zinc-800"
        : approval.status === "approved"
        ? "bg-emerald-950/20 border-emerald-900/40 opacity-75"
        : "bg-red-950/20 border-red-900/30 opacity-60"
    }`}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <RequestorBadge name={approval.requestor} />
          <StatusBadge status={approval.status} />
        </div>
        <span className="text-xs text-zinc-500 shrink-0 mt-0.5">
          {timeAgo(approval.createdAt)}
        </span>
      </div>

      {/* Title */}
      <div>
        <h3 className="font-semibold text-base text-white leading-snug">
          {approval.title}
        </h3>
        <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
          {approval.description}
        </p>
      </div>

      {/* Amount */}
      {approval.amount && (
        <div className="inline-flex items-center gap-1.5 bg-zinc-800/60 border border-zinc-700/50 px-3 py-1.5 rounded-xl">
          <span className="text-xs text-zinc-400">Amount</span>
          <span className="text-sm font-semibold text-white">{approval.amount}</span>
        </div>
      )}

      {/* Metadata */}
      {approval.metadata && Object.keys(approval.metadata).length > 0 && (
        <div className="bg-zinc-800/40 rounded-xl p-3 space-y-1">
          {Object.entries(approval.metadata).map(([k, v]) => (
            <div key={k} className="flex gap-2 text-xs">
              <span className="text-zinc-500 capitalize">{k}:</span>
              <span className="text-zinc-300">{String(v)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Action buttons — only for pending */}
      {isPending && (
        <div className="flex gap-2.5 pt-1">
          <button
            onClick={() => act("approved")}
            disabled={!!loading}
            className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-50 text-white font-semibold text-sm py-3.5 rounded-xl transition-colors"
          >
            {loading === "approved" ? (
              <span className="animate-spin">⏳</span>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Approve
              </>
            )}
          </button>
          <button
            onClick={() => act("rejected")}
            disabled={!!loading}
            className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-red-950 active:bg-red-900 border border-zinc-700 hover:border-red-800 disabled:opacity-50 text-zinc-300 hover:text-red-300 font-semibold text-sm py-3.5 rounded-xl transition-colors"
          >
            {loading === "rejected" ? (
              <span className="animate-spin">⏳</span>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Reject
              </>
            )}
          </button>
        </div>
      )}

      {/* Resolved state */}
      {!isPending && (
        <div className={`flex items-center gap-2 text-sm font-medium pt-1 ${
          approval.status === "approved" ? "text-emerald-400" : "text-red-400"
        }`}>
          {approval.status === "approved" ? (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Approved {timeAgo(approval.updatedAt)}
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Rejected {timeAgo(approval.updatedAt)}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function FilterTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
        active
          ? "bg-white text-zinc-900"
          : "text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {label}
      {count !== undefined && count > 0 && (
        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
          active ? "bg-zinc-900/20 text-zinc-700" : "bg-zinc-800 text-zinc-300"
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}

function ApprovalHubInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState(Date.now());
  const [storageMode, setStorageMode] = useState<"kv" | "memory" | null>(null);

  const fetchApprovals = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/approvals?token=${token}&filter=all`);
      if (res.status === 401) {
        setError("Invalid token. Check your URL.");
        return;
      }
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setApprovals(data.approvals || []);
      setStorageMode(data.storageMode);
      setError(null);
    } catch {
      setError("Could not load approvals. Retrying…");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchApprovals();
    const interval = setInterval(() => {
      fetchApprovals();
      setLastRefresh(Date.now());
    }, 30_000);
    return () => clearInterval(interval);
  }, [fetchApprovals]);

  const handleUpdate = (id: string, status: "approved" | "rejected") => {
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status, updatedAt: new Date().toISOString() }
          : a
      )
    );
  };

  const pendingCount = approvals.filter((a) => a.status === "pending").length;
  const historyCount = approvals.filter((a) => a.status !== "pending").length;

  const filtered = approvals.filter((a) => {
    if (filter === "pending") return a.status === "pending";
    if (filter === "history") return a.status !== "pending";
    return true;
  });

  if (!token) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-xs">
          <div className="text-5xl">🔐</div>
          <h1 className="text-xl font-semibold text-white">Token Required</h1>
          <p className="text-zinc-400 text-sm leading-relaxed">
            Add your family token to the URL:{" "}
            <code className="text-violet-400 text-xs bg-zinc-800 px-1.5 py-0.5 rounded">
              ?token=YOUR_TOKEN
            </code>
          </p>
        </div>
      </div>
    );
  }

  if (error && error.includes("Invalid")) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-xs">
          <div className="text-5xl">🚫</div>
          <h1 className="text-xl font-semibold text-white">Access Denied</h1>
          <p className="text-zinc-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-800/60 px-4 pt-safe-top">
        <div className="flex items-center justify-between py-4">
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <span>✅</span> Approval Hub
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">Murray Family</p>
          </div>
          <div className="flex items-center gap-2">
            {pendingCount > 0 && (
              <span className="bg-amber-500 text-amber-950 text-xs font-bold px-2 py-0.5 rounded-full">
                {pendingCount} pending
              </span>
            )}
            <button
              onClick={() => { fetchApprovals(); setLastRefresh(Date.now()); }}
              className="p-2 text-zinc-500 hover:text-zinc-300 rounded-full transition-colors active:scale-90"
              title="Refresh"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 pb-3">
          <FilterTab label="Pending" count={pendingCount} active={filter === "pending"} onClick={() => setFilter("pending")} />
          <FilterTab label="History" count={historyCount > 0 ? historyCount : undefined} active={filter === "history"} onClick={() => setFilter("history")} />
          <FilterTab label="All" active={filter === "all"} onClick={() => setFilter("all")} />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-4 pb-8">
        {/* Storage mode warning */}
        {storageMode === "memory" && (
          <div className="mb-4 bg-amber-950/30 border border-amber-800/40 rounded-xl px-4 py-3 text-xs text-amber-400 flex items-start gap-2">
            <span className="mt-0.5">⚠️</span>
            <span>Running in memory mode — data may reset on cold starts. Add Vercel KV for persistence.</span>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin text-3xl">⏳</div>
          </div>
        )}

        {!loading && error && (
          <div className="text-center py-10 space-y-2">
            <p className="text-red-400 text-sm">{error}</p>
            <button onClick={fetchApprovals} className="text-xs text-zinc-500 underline">
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            {filter === "pending" ? (
              <>
                <div className="text-5xl">🎉</div>
                <p className="text-zinc-400 font-medium">All clear!</p>
                <p className="text-zinc-600 text-sm">No pending approvals right now.</p>
              </>
            ) : (
              <>
                <div className="text-5xl">📭</div>
                <p className="text-zinc-400 font-medium">Nothing here yet</p>
                <p className="text-zinc-600 text-sm">Completed approvals will appear here.</p>
              </>
            )}
          </div>
        )}

        <div className="space-y-3">
          {filtered.map((approval) => (
            <ApprovalCard
              key={approval.id}
              approval={approval}
              token={token}
              onUpdate={handleUpdate}
            />
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 pb-6 pt-2 text-center">
        <p className="text-xs text-zinc-700">
          Auto-refreshes every 30s · Last updated {timeAgo(new Date(lastRefresh).toISOString())}
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin text-3xl">⏳</div>
      </div>
    }>
      <ApprovalHubInner />
    </Suspense>
  );
}
