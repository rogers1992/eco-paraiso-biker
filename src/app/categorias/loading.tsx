export default function CategoriasLoading() {
  return (
    <div className="min-h-screen bg-surface-subtle">
      <div className="container mx-auto px-4 py-8 md:py-10">
        <h1 className="sr-only">Cargando categorías</h1>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {[...Array(8)].map((_, index) => (
            <div
              key={index}
              className="aspect-[4/3] animate-pulse rounded-xl bg-border md:aspect-square"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
