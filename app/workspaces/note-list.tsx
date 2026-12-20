"use client";

import { useRef, useState } from "react";
import { browserApi, type WorkspaceApiPath } from "../../lib/api";
import { useApiResource } from "../../lib/use-api-resource";
import type { NoteItem } from "../../lib/entries";
import { ErrorState, LoadingState } from "../components/ui";
import { EntryForm } from "./entry-controls";

function NoteRow({ note, index, apiPath, onSaved, onDeleted }: {
  note: NoteItem; index: number; apiPath: WorkspaceApiPath;
  onSaved: (note: NoteItem) => void; onDeleted: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  async function remove() {
    if (busy.current || !window.confirm(`detail ${index + 1}を削除しますか？\nこの操作は取り消せません。`)) return;
    busy.current = true;
    setDeleting(true);
    setError("");
    try { await browserApi<void>(apiPath, { method: "DELETE" }); onDeleted(); }
    catch (error) { setError(error instanceof Error ? error.message : "削除に失敗しました。"); }
    finally { busy.current = false; setDeleting(false); }
  }
  return <article className="panel" aria-label={`detail ${index + 1}`}>
    {editing ? <EntryForm label="detailの本文" multiline initialValue={note.content} submitLabel="detailを保存"
      onCancel={() => setEditing(false)} onSubmit={async (content) => {
        const updated = await browserApi<NoteItem>(apiPath, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }),
        });
        onSaved(updated);
        setEditing(false);
      }} /> : <>
      <p className="whitespace-pre-wrap break-words leading-7 text-slate-800">{note.content}</p>
      <div className="mt-5 flex flex-wrap items-start gap-3">
        <button type="button" className="btn btn-secondary" disabled={deleting} onClick={() => { setEditing(true); setError(""); }}>編集</button>
        <details className="max-w-full">
          <summary className="btn btn-secondary cursor-pointer">削除操作 <span className="ml-2" aria-hidden="true">▾</span></summary>
          <div className="mt-3 rounded-lg border border-red-200 p-4">
            <p className="text-sm leading-6 text-slate-600">detail {index + 1}を削除します。取り消すことはできません。</p>
            {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
            <button type="button" className="btn btn-danger mt-3" disabled={deleting} onClick={remove}>{deleting ? "削除中…" : "このdetailを削除"}</button>
          </div>
        </details>
      </div>
    </>}
  </article>;
}

export default function NoteList({ apiPath }: { apiPath: WorkspaceApiPath }) {
  const { data: notes, error, refresh, setData } = useApiResource<NoteItem[]>(apiPath);
  return <section className="space-y-4" aria-label="detailの一覧と追加">
    <h2 className="text-xl font-semibold text-slate-900">detailの一覧</h2>
    <p className="text-sm leading-6 text-slate-600">追加した順に表示します。編集しても順番は変わりません。</p>
    {error && <ErrorState message={error.message} onRetry={refresh} />}
    {!notes ? !error && <LoadingState /> :
      notes.length === 0 ? <p className="panel leading-7 text-slate-600">まだdetailがありません。次に活かしたいことを書き留めましょう。</p> :
        <div className="space-y-3">{notes.map((note, index) => <NoteRow key={note.id} note={note} index={index}
          apiPath={`${apiPath}/${note.id}`} onSaved={(updated) => setData((current) => current?.map((item) => item.id === updated.id ? updated : item) ?? null)}
          onDeleted={() => setData((current) => current?.filter((item) => item.id !== note.id) ?? null)} />)}</div>}
    {error?.status !== 404 && <div className="panel">
      <h3 className="mb-5 font-semibold text-slate-900">detailを追加</h3>
      <EntryForm label="新しいdetailの本文" multiline submitLabel="追加する" resetAfterSave onSubmit={async (content) => {
        const created = await browserApi<NoteItem>(apiPath, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
        setData((current) => [...(current ?? []).filter((note) => note.id !== created.id), created]);
        // 行をunmountせず、ほかのメモの編集中の下書きを残して一覧を再取得する。
        refresh();
      }} />
    </div>}
  </section>;
}
