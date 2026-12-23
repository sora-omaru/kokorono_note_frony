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
  const [showManagement, setShowManagement] = useState(false);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const managementButton = useRef<HTMLButtonElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  async function remove() {
    if (busy.current) return;
    busy.current = true;
    setDeleting(true);
    setError("");
    try { await browserApi<void>(apiPath, { method: "DELETE" }); deleteDialog.current?.close(); onDeleted(); }
    catch (error) { setError(error instanceof Error ? error.message : "削除に失敗しました。"); }
    finally { busy.current = false; setDeleting(false); }
  }
  return <article className="panel !py-3 sm:!py-4" aria-label={`本文 ${index + 1}`}>
    {editing ? <EntryForm label="本文" multiline initialValue={note.content} submitLabel="本文を保存"
      onCancel={() => setEditing(false)} onSubmit={async (content) => {
        const updated = await browserApi<NoteItem>(apiPath, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }),
        });
        onSaved(updated);
        setEditing(false);
      }} /> : <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <p className="min-w-0 whitespace-pre-wrap text-lg leading-7 text-slate-800 [overflow-wrap:anywhere]">{note.content}</p>
      <div className="relative" onKeyDown={(event) => {
        if (event.key === "Escape") { setShowManagement(false); managementButton.current?.focus(); }
      }}>
        <button ref={managementButton} type="button" className="btn btn-secondary" aria-label={`本文${index + 1}の管理`} aria-expanded={showManagement} onClick={() => setShowManagement((open) => !open)}>管理</button>
        {showManagement && <div className="absolute right-0 top-full z-10 mt-2 flex w-32 flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <button type="button" className="btn btn-secondary" onClick={() => { setShowManagement(false); setEditing(true); setError(""); }}>編集</button>
          <button type="button" className="btn btn-danger" onClick={() => { setShowManagement(false); setError(""); deleteDialog.current?.showModal(); }}>削除</button>
        </div>}
      </div>
    </div>}
    <dialog ref={deleteDialog} aria-label="本文の削除確認"
      className="fixed inset-0 m-auto max-h-[80dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl backdrop:bg-black/40"
      onCancel={(event) => { if (busy.current) event.preventDefault(); }}
      onClose={() => managementButton.current?.focus()}>
      <h2 className="text-lg font-semibold">本文を削除しますか？</h2>
      <p className="mt-3 text-sm leading-6">本文 {index + 1}を削除します。この操作は取り消せません。</p>
      <p className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 [overflow-wrap:anywhere]">{note.content}</p>
      {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn btn-secondary" disabled={deleting} onClick={() => deleteDialog.current?.close()}>キャンセル</button>
        <button type="button" className="btn btn-danger" disabled={deleting} onClick={remove}>{deleting ? "削除中…" : "削除する"}</button>
      </div>
    </dialog>
  </article>;
}

export default function NoteList({ apiPath }: { apiPath: WorkspaceApiPath }) {
  const { data: notes, error, refresh, setData } = useApiResource<NoteItem[]>(apiPath);
  return <section className="space-y-4" aria-label="本文">
    <h2 className="text-xl font-semibold text-slate-900">本文</h2>
    <p className="text-sm leading-6 text-slate-600">追加した順に表示します。編集しても順番は変わりません。</p>
    {error && <ErrorState message={error.message} onRetry={refresh} />}
    {!notes ? !error && <LoadingState /> :
      notes.length === 0 ? <p className="panel leading-7 text-slate-600">まだ本文がありません。次に活かしたいことを書き留めましょう。</p> :
        <div className="space-y-3">{notes.map((note, index) => <NoteRow key={note.id} note={note} index={index}
          apiPath={`${apiPath}/${note.id}`} onSaved={(updated) => setData((current) => current?.map((item) => item.id === updated.id ? updated : item) ?? null)}
          onDeleted={() => setData((current) => current?.filter((item) => item.id !== note.id) ?? null)} />)}</div>}
    {error?.status !== 404 && <div className="panel !py-3 sm:!py-4">
      <h3 className="mb-3 font-semibold text-slate-900">本文を追加</h3>
      <EntryForm label="本文" hideLabel compact multiline submitLabel="追加する" resetAfterSave onSubmit={async (content) => {
        const created = await browserApi<NoteItem>(apiPath, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
        setData((current) => [...(current ?? []).filter((note) => note.id !== created.id), created]);
        // 行をunmountせず、ほかのメモの編集中の下書きを残して一覧を再取得する。
        refresh();
      }} />
    </div>}
  </section>;
}
