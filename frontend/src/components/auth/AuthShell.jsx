import { Link } from "react-router-dom";

import logoImage from "../../assets/logo.png";
import heroImage from "../../assets/hero.png";

// Split screen used by Login and Register: photo panel + form column.
function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-2">
      <aside className="hidden p-8 lg:block">
        <div className="sticky top-8 flex h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden rounded-3xl bg-primary/70 p-10 shadow-xl shadow-border">
          <Link
            to="/"
            className="font-display text-2xl font-bold text-text-dark"
          >
            LucenAte
          </Link>

          {/* multiply makes the photo's white background disappear */}
          <img
            src={heroImage}
            alt=""
            className="mx-auto min-h-0 flex-1 object-contain mix-blend-multiply"
          />

          <p className="max-w-xs font-display text-3xl font-bold leading-tight text-text-dark">
            Discover Lucena. One Café at a Time.
          </p>
        </div>
      </aside>

      <main className="flex items-center justify-center bg-surface px-6 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link to="/" aria-label="LucenAte home" className="block w-fit mx-auto">
            <img
              src={logoImage}
              alt="LucenAte"
              className="h-20 w-20 object-contain"
            />
          </Link>

          <h1 className="mt-4 text-center font-display text-3xl font-bold uppercase tracking-tight text-text-dark">
            {title}
          </h1>
          <p className="mt-1 text-center text-sm text-text-secondary">
            {subtitle}
          </p>

          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

export default AuthShell;
