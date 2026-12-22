import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Images, Image as ImageIcon, X } from 'lucide-react';
import { api } from '../../services/api';
import { resolveAssetUrl } from '../../utils/format';
import { Button, Card, EmptyState, SkeletonCard } from '../../components/common/UI';

const OCCASION_ORDER = [
  { name: 'Weddings', subtitle: 'Royal mandaps, floral aisles & bespoke wedding stages' },
  { name: 'Engagements', subtitle: 'Floral ring halos, velvet lounges & promise stages' },
  { name: 'Birthdays', subtitle: 'Organic balloon artistry, neon monograms & milestone themes' },
  { name: 'Anniversaries', subtitle: 'Candlelit dining tablescapes & golden memory walls' },
  { name: 'Baby Showers', subtitle: 'Pastel clouds, botanical arches & family welcomes' },
  { name: 'Bridal Showers', subtitle: 'Editorial tea brunches, silk ribbons & champagne bars' },
  { name: 'Corporate Events', subtitle: 'Brand launch monoliths, LED walls & gala ballrooms' },
  { name: 'Receptions', subtitle: 'Crystal chandeliers, mirrored walkways & evening stages' },
  { name: 'Haldi and Mehndi', subtitle: 'Cascading marigolds, brass urlis & jhoola swings' },
  { name: 'Housewarmings', subtitle: 'Fragrant jasmine torans, pooja canopies & courtyard glows' },
  { name: 'Customized Decorations', subtitle: 'Private rooftop proposals & couture concept styling' },
];

export const GalleryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOccasion, setSelectedOccasion] = useState(searchParams.get('category') || '');
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get('/public/gallery')
      .then(({ data }) => setAllItems(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('category') || '';
    setSelectedOccasion(paramCat);
  }, [searchParams]);

  const occasionAlbums = useMemo(() => {
    const grouped = new Map();
    for (const meta of OCCASION_ORDER) {
      grouped.set(meta.name, { ...meta, photos: [] });
    }
    for (const item of allItems) {
      if (!grouped.has(item.category)) {
        grouped.set(item.category, {
          name: item.category,
          subtitle: 'Curated VELORA decoration showcase',
          photos: [],
        });
      }
      grouped.get(item.category).photos.push(item);
    }
    return Array.from(grouped.values()).filter((album) => album.photos.length > 0);
  }, [allItems]);

  const activeAlbumPhotos = useMemo(() => {
    if (!selectedOccasion) return [];
    return allItems.filter((item) => item.category === selectedOccasion);
  }, [allItems, selectedOccasion]);

  const handleOpenOccasion = (categoryName) => {
    setSelectedOccasion(categoryName);
    setLightboxIndex(null);
    if (categoryName) {
      setSearchParams({ category: categoryName });
    } else {
      setSearchParams({});
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const lightboxItem =
    lightboxIndex !== null && activeAlbumPhotos[lightboxIndex]
      ? activeAlbumPhotos[lightboxIndex]
      : null;

  return (
    <div className="pb-20">
      <section className="bg-[#3D0E1B] text-[#FAF6F0] py-16 px-4 text-center">
        <span className="text-xs uppercase tracking-[0.25em] text-[#E8D5A3] font-semibold">
          Occasion-Wise Portfolio
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold mt-3">
          {selectedOccasion ? selectedOccasion : 'Curated Event Gallery'}
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#FAF6F0]/80 max-w-2xl mx-auto">
          {selectedOccasion
            ? `Exploring ${activeAlbumPhotos.length} curated installation photograph${
                activeAlbumPhotos.length === 1 ? '' : 's'
              } for ${selectedOccasion}.`
            : 'Select any occasion below to explore multiple curated installations, floral palettes, and real venue transformations.'}
        </p>
      </section>

      <div className="w-full px-4 sm:px-6 lg:px-10 mt-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : !selectedOccasion ? (
          occasionAlbums.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="No gallery photographs published yet"
              description="Check back soon as our design studio publishes new occasion showcases."
            />
          ) : (
            /* Occasion-Wise Album Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {occasionAlbums.map((album) => {
                const cover = album.photos[0];
                const thumbs = album.photos.slice(1, 4);
                return (
                  <Card
                    key={album.name}
                    onClick={() => handleOpenOccasion(album.name)}
                    className="group overflow-hidden flex flex-col cursor-pointer hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="relative h-60 overflow-hidden bg-[#3D0E1B]">
                      <img
                        src={resolveAssetUrl(cover.imageUrl)}
                        alt={album.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#3D0E1B]/85 via-transparent to-transparent" />
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF6F0]/95 text-[#3D0E1B] text-xs font-bold shadow">
                        <Images className="w-3.5 h-3.5 text-[#5A1828]" />
                        {album.photos.length} Photos
                      </span>
                      <div className="absolute bottom-3 left-4 right-4 text-[#FAF6F0]">
                        <h2 className="font-serif text-2xl font-bold leading-tight">{album.name}</h2>
                      </div>
                    </div>

                    {thumbs.length > 0 && (
                      <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAF6F0] border-b border-[#EFE7DA]">
                        {thumbs.map((t) => (
                          <img
                            key={t._id}
                            src={resolveAssetUrl(t.imageUrl)}
                            alt={t.title}
                            className="h-16 w-full object-cover rounded-lg"
                          />
                        ))}
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <p className="text-xs text-[#6E5A52] leading-relaxed">{album.subtitle}</p>
                      <span className="text-xs font-bold text-[#5A1828] group-hover:underline">
                        View {album.name} Photos →
                      </span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : (
          /* Selected Occasion Multi-Photo Gallery */
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <Button variant="outline" size="sm" onClick={() => handleOpenOccasion('')}>
                <ArrowLeft className="w-4 h-4" /> Back to All Occasions
              </Button>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {occasionAlbums.map((album) => (
                  <button
                    key={album.name}
                    onClick={() => handleOpenOccasion(album.name)}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedOccasion === album.name
                        ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                        : 'bg-white text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
                    }`}
                  >
                    {album.name} ({album.photos.length})
                  </button>
                ))}
              </div>
            </div>

            {activeAlbumPhotos.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title={`No photographs in ${selectedOccasion} yet`}
                description="Select another occasion to explore our decoration portfolio."
                action={<Button onClick={() => handleOpenOccasion('')}>Browse All Occasions</Button>}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {activeAlbumPhotos.map((item, index) => (
                  <Card
                    key={item._id}
                    onClick={() => setLightboxIndex(index)}
                    className="group overflow-hidden flex flex-col cursor-pointer hover:-translate-y-1 transition-transform duration-300"
                  >
                    <div className="relative h-64 overflow-hidden">
                      <img
                        src={resolveAssetUrl(item.imageUrl)}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <span className="text-[10px] uppercase tracking-widest text-[#5A1828] font-semibold">
                        {item.category}
                      </span>
                      <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mt-0.5">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-[#6E5A52] mt-1 flex-1">{item.description}</p>
                      )}
                      {item.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {item.tags.map((tag, i) => (
                            <span
                              key={i}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF6F0] border border-[#EFE7DA] text-[#6E5A52]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lightbox with Next / Previous Navigation */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#FAF6F0] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxIndex(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>

            {activeAlbumPhotos.length > 1 && (
              <>
                <button
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === 0 ? activeAlbumPhotos.length - 1 : prev - 1
                    )
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === activeAlbumPhotos.length - 1 ? 0 : prev + 1
                    )
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <img
              src={resolveAssetUrl(lightboxItem.imageUrl)}
              alt={lightboxItem.title}
              className="w-full max-h-[72vh] object-contain bg-black"
            />
            <div className="p-5 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-widest text-[#5A1828] font-semibold">
                  {lightboxItem.category}
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">{lightboxItem.title}</h3>
                <p className="text-sm text-[#6E5A52] mt-1">{lightboxItem.description}</p>
              </div>
              <span className="text-xs font-semibold text-[#6E5A52] shrink-0">
                {lightboxIndex + 1} / {activeAlbumPhotos.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
