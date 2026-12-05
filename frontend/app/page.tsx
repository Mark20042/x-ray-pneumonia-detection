import Analyzer from "@/components/Analyzer";
import ClientOnly from "@/components/ClientOnly";
import LungScene from "@/components/LungScene";
import TrustDialog from "@/components/TrustDialog";

export default function Home() {
  return (
    <ClientOnly>
      {/* One viewport, no page scroll. The card spans the column width (so it
          stays a comfortable panel rather than the whole desktop) and fills the
          height left under the headline. */}
      <div className="mx-auto flex h-dvh w-full max-w-4xl flex-col gap-4 overflow-hidden px-5 py-5 sm:px-6 sm:py-6">
        <p className="num shrink-0 text-[9.5px] font-semibold tracking-[0.18em] uppercase t-faint">
          Developed &amp; trained by{" "}
          <span className="text-[#C39300]">Mark Joseph Potot</span>
        </p>

        <section className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex max-w-[32rem] flex-1 flex-col gap-2.5">
            <h1 className="font-display text-[2.15rem] t-ink sm:text-[2.9rem]">
              Pneumonia screening for chest X-rays,{" "}
              <span className="text-[#2A4C9E]">scored in seconds</span>
            </h1>
            <p className="max-w-[26rem] text-[0.78rem] leading-[1.55] t-muted">
              Built on my own training runs and reading, not a certified clinical
              tool. Treat every score as a hint, never as a diagnosis or a reason
              to skip a radiologist.
            </p>
          </div>

          <div className="order-first flex shrink-0 flex-col items-end gap-1 sm:order-none">
            <TrustDialog />
            <LungScene
              scene="breathing"
              className="-mr-3 hidden h-[min(264px,28vh)] w-[min(264px,28vh)] sm:block"
            />
          </div>
        </section>

        <div className="flex min-h-0 flex-1 items-stretch">
          <Analyzer />
        </div>
      </div>
    </ClientOnly>
  );
}
