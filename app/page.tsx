import SettingsMenu from "@/components/settings/SettingsMenu";

const Home = () => (
  <>
    <header className="flex justify-end p-2">
      <SettingsMenu />
    </header>
    <main
      className={
        "flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center"
      }
    >
      <h1 className="text-xl font-semibold">Remove Silence</h1>
      <p className="text-sm text-muted-foreground">
        Project scaffold. The editor UI arrives in milestone 4.
      </p>
    </main>
  </>
);

export default Home;
