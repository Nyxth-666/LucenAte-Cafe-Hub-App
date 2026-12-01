import { Image, Camera } from "lucide-react";

function BusinessPhotos({ business }) {
  return (
    <section className="space-y-6">
      {/* Heading */}
      <div>
        <h2 className="text-xl font-bold text-text-dark">
          Photos
        </h2>

        <p className="mt-1 text-sm text-text-secondary">
          Take a look inside {business.name}.
        </p>
      </div>

      {/* Gallery */}
      <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/30">
          <Image size={30} className="text-accent" />
        </div>

        <h3 className="mt-5 text-lg font-bold text-text-dark">
          No photos available yet
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
          Photos of {business.name} will appear here once they
          become available.
        </p>

        <div className="mt-6 flex items-center gap-2 text-xs text-text-secondary">
          <Camera size={15} />
          <span>Business photo gallery</span>
        </div>
      </div>
    </section>
  );
}

export default BusinessPhotos;
