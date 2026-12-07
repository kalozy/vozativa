import { Logo } from "@/components/brand";
import { ApplicationForm } from "./form";

export const metadata = {
  title: "Aplicação",
  description: "Transforme o que você sabe em um produto digital — fale com a Voz Ativa.",
  robots: { index: true, follow: true },
};

export default async function ApplicationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const hidden = {
    origem: sp.origem ?? "",
    utm_source: sp.utm_source ?? "",
    utm_medium: sp.utm_medium ?? "",
    utm_campaign: sp.utm_campaign ?? "",
  };
  return (
    <div className="min-h-screen bg-ink text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top_right,rgba(212,168,90,0.18),transparent_60%)]" />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-16">
        <div className="lg:sticky lg:top-16 lg:self-start">
          <Logo />
          <span className="mt-14 block h-0.5 w-8 bg-gold-400" />
          <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Sua experiência merece <span className="text-gold-300">virar produto.</span>
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/65">
            Ajudamos especialistas a transformar o que sabem em produtos digitais e lançá-los com estratégia, execução e tráfego pago.
          </p>
          <ol className="mt-10 space-y-5">
            {[
              ["01", "Definir", "Escolhemos o público, a transformação e a oferta."],
              ["02", "Lançar", "Montamos captação, aquecimento, aula, checkout e campanhas."],
              ["03", "Aprender", "Revisamos os resultados para ajustar o próximo lançamento."],
            ].map(([n, t, d]) => (
              <li key={n} className="flex gap-4">
                <span className="tabular text-sm font-bold text-gold-400">{n}</span>
                <div>
                  <p className="text-sm font-bold">{t}</p>
                  <p className="mt-0.5 text-sm text-white/55">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-3xl bg-cream p-6 text-ink shadow-pop sm:p-9">
          <ApplicationForm hidden={hidden} />
        </div>
      </div>
    </div>
  );
}
