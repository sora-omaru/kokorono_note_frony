import { Suspense } from "react";

const errors: Record<string, string> = {
  oauth:
    "ログインを完了できませんでした。もう一度Googleでログインしてください。",
  session: "ログインの有効期限が切れました。もう一度ログインしてください。",
  config: "APIの接続設定を確認してください。",
  dev: "ローカル開発ログインに失敗しました。APIの起動と設定を確認してください。",
};

async function LoginMessage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return error && errors[error] ? (
    <p
      role="alert"
      className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-red-700"
    >
      {errors[error]}
    </p>
  ) : null;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const devLoginEnabled =
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_DEV_LOGIN_ENABLED === "true";
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-6 py-12">
      <div className="panel w-full max-w-md p-8 text-center shadow-xl sm:p-12">
        <h1 className="mb-4 text-3xl font-bold text-slate-800">ログイン</h1>
        <p className="mb-8 text-slate-600">
          Googleアカウントでログインしてください
        </p>
        <Suspense fallback={null}>
          <LoginMessage searchParams={searchParams} />
        </Suspense>
        <a href="/auth/login" className="btn btn-primary">
          Googleでログイン
        </a>
        {devLoginEnabled && (
          <form action="/auth/dev-login" method="post" className="mt-4">
            <button type="submit" className="btn btn-secondary">
              ローカル開発ログイン
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
