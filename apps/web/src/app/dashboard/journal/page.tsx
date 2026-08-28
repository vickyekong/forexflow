"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard, Button } from "@/components/ui/glass-card";
import { createJournal, fetchJournal, type JournalEntry } from "@/lib/market-api";

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setEntries(await fetchJournal());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load journal");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!title.trim()) return;
    try {
      await createJournal(title.trim(), content, "focused");
      setTitle("");
      setContent("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <GlassCard className="p-6">
          <h2 className="text-lg font-semibold text-foreground">Trade Journal</h2>
          <p className="mt-2 text-sm text-muted">Closing a paper trade auto-adds an entry. You can also write notes here.</p>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="mt-4 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground" />
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="What did you see in the market?" className="mt-3 min-h-24 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground" />
          <Button className="mt-3" onClick={save}>Add entry</Button>
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        </GlassCard>
        {entries.length === 0 ? (
          <GlassCard className="p-12 text-center text-muted">No journal entries yet. Close a trade to start journaling.</GlassCard>
        ) : (
          entries.map((entry) => (
            <GlassCard key={entry.id} className="p-5">
              <p className="text-sm font-semibold text-foreground">{entry.title}</p>
              <p className="mt-1 text-xs text-muted">{new Date(entry.created_at).toLocaleString()}</p>
              {entry.content && <p className="mt-3 text-sm text-muted">{entry.content}</p>}
            </GlassCard>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}
