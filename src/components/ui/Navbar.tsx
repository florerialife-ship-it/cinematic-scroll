export function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-6 py-5 md:px-10 md:py-6">
      <a href="/" className="font-sans text-sm font-semibold tracking-tight text-foreground">
        Mi Proyecto
      </a>
      <nav className="flex items-center gap-6">
        <a href="#cinematic" className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-400 hover:text-foreground transition-colors">
          Sección 2
        </a>
      </nav>
    </header>
  );
}
