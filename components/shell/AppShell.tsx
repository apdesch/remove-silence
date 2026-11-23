import { IconButtonProvider } from "@/components/ui/iconButton";
import AppHeader from "./AppHeader";

type SectionProps = Readonly<{
  label: string;
  hint: string;
  className: string;
}>;

const SECTION_CLASSES = [
  "flex min-w-0 items-center justify-center rounded-lg border",
  "border-border bg-card p-4 text-sm text-muted-foreground"
].join(" ");
const MAIN_CLASSES = [
  "grid flex-1 gap-3 p-3",
  "lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)_auto]"
].join(" ");

const Section = ({ label, hint, className }: SectionProps) => (
  <section aria-label={label} className={`${SECTION_CLASSES} ${className}`}>
    {hint}
  </section>
);

const EditorSections = () => (
  <main className={MAIN_CLASSES}>
    <Section
      label="Video"
      hint="Video preview appears here."
      className="aspect-video lg:aspect-auto"
    />
    <Section
      label="Detection"
      hint="Detection settings appear here."
      className="min-h-40"
    />
    <Section
      label="Timeline"
      hint="The timeline appears here."
      className="min-h-48 lg:col-span-2"
    />
  </main>
);

const AppShell = () => (
  <IconButtonProvider delayDuration={400}>
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <EditorSections />
    </div>
  </IconButtonProvider>
);

export default AppShell;
