export default function ProductosLoading() {
  return (
    <div className="min-h-screen bg-surface-subtle">
      <div className="container mx-auto px-4 py-8 md:py-10">
        <div className="mb-6 md:mb-8">
          <h1 className="mb-2 text-4xl text-foreground md:text-5xl">Productos</h1>
          <p className="text-content-muted">Cargando productos...</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-24">
              <div className="animate-pulse rounded-2xl border border-border bg-card p-5">
                <div className="mb-4 h-6 w-20 rounded bg-border" />
                <div className="mb-6 h-11 w-full rounded-full bg-border" />
                <div className="space-y-2">
                  {[...Array(5)].map((_, index) => (
                    <div key={index} className="h-12 rounded-xl bg-border" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-9">
            <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 md:grid-cols-3 md:gap-6 2xl:grid-cols-4">
              {[...Array(12)].map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="aspect-square rounded-xl bg-border" />
                  <div className="space-y-2 p-4">
                    <div className="h-4 w-3/4 rounded bg-border" />
                    <div className="h-4 w-1/3 rounded bg-border" />
                    <div className="h-10 w-full rounded-full bg-border" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
