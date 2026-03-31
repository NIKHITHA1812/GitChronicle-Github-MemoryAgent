import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#30363d] bg-[#0d1117]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        <Link to="/" className="text-white no-underline">
          <div className="flex items-center gap-2 text-lg font-semibold tracking-wide">
            <span aria-hidden="true">🚀</span>
            <span>GitChronicle</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/" className="text-sm font-medium text-[#c9d1d9] transition hover:text-white">Dashboard</Link>
          <Link to="/insights" className="text-sm font-medium text-[#c9d1d9] transition hover:text-white">Insights</Link>
          <Link to="/phases" className="text-sm font-medium text-[#c9d1d9] transition hover:text-white">Phases</Link>
          <Link to="/commits" className="text-sm font-medium text-[#c9d1d9] transition hover:text-white">Commits</Link>
          <Link to="/type-distribution" className="text-sm font-medium text-[#c9d1d9] transition hover:text-white">Type Dist</Link>
          <Link to="/commit-explanation" className="text-sm font-medium text-[#c9d1d9] transition hover:text-white">Explain Commit</Link>
        </nav>
      </div>
    </header>
  );
}