import { CinematicProvider } from "@/lib/CinematicContext";
import { AppRouter } from "@/components/gallery/AppRouter";

export default function Home() {
  return (
    <CinematicProvider>
      <AppRouter />
    </CinematicProvider>
  );
}
