import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="text-sm font-semibold text-gold-700">404</p>
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <Link href="/" className="text-sm font-semibold text-muted underline">
        Voltar ao painel
      </Link>
    </div>
  );
}
