"use client";

import { useState } from "react";
import { Button, EmptyState, TopBar, Title, inputCls } from "@/components/ui";
import { IconCheck, IconTrash } from "@/components/ui/icons";
import { deleteGoal, upsertGoal } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";

export default function GoalsPage() {
  const goals = useAppState((s) => s.goals);
  const [text, setText] = useState("");
  return (
    <div className="pt-2">
      <TopBar back="/me" />
      <Title>Personal goals</Title>
      <p className="mt-2 text-[15px] text-muted">Small, kind goals that are yours. Not deadlines.</p>
      <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { upsertGoal({ text: text.trim() }); setText(""); } }}>
        <label htmlFor="goal" className="sr-only">New goal</label>
        <input id="goal" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="e.g. Go to one yoga class" className={inputCls} />
        <Button type="submit" disabled={!text.trim()}>Add</Button>
      </form>
      {goals.length === 0 ? (
        <EmptyState title="No goals yet" body="Add one above, or create them on Day 30 when you complete your constellation." />
      ) : (
        <ul className="mt-5 space-y-2">
          {goals.map((g) => (
            <li key={g.id} className="card flex items-center gap-3 p-4">
              <button onClick={() => upsertGoal({ ...g, status: g.status === "done" ? "active" : "done" })} aria-label={g.status === "done" ? "Mark active" : "Mark done"} aria-pressed={g.status === "done"} className={`grid size-8 shrink-0 place-items-center rounded-full border ${g.status === "done" ? "border-sage bg-sage text-bg" : "border-line-strong"}`}>
                {g.status === "done" && <IconCheck size={16} />}
              </button>
              <span className={`flex-1 text-[15px] ${g.status === "done" ? "text-muted line-through" : ""}`}>{g.text}</span>
              <button aria-label="Delete goal" onClick={() => deleteGoal(g.id)} className="text-faint hover:text-text"><IconTrash size={17} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
