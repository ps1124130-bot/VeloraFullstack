import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { formatINR, resolveAssetUrl } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, SkeletonCard } from '../../components/common/UI';

export const ServicesPage = () => {
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    api
      .get('/public/occasions')
      .then(({ data }) => setOccasions(data.occasions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleBook = (occasionId) => {
    const target = `/customer/book?occasionId=${occasionId}`;
    navigate(isAuthenticated ? target : `/login?redirect=${encodeURIComponent(target)}`);
  };

  return (
    <div className="pb-20">
      <section className="bg-[#3D0E1B] text-[#FAF6F0] py-16 px-4 text-center">
        <span className="text-xs uppercase tracking-[0.25em] text-[#E8D5A3] font-semibold">
          11 Signature Categories
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold mt-3">
          Our Decoration Services
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#FAF6F0]/80 max-w-2xl mx-auto">
          Select your celebration to explore tiered packages, available styling aesthetics, and instant booking customization.
        </p>
      </section>

      <div className="w-full px-4 sm:px-6 lg:px-10 mt-12">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {occasions.map((occ) => (
              <Card key={occ._id} className="overflow-hidden flex flex-col group">
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={resolveAssetUrl(occ.image)}
                    alt={occ.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#FAF6F0]/95 text-[#3D0E1B] text-xs font-bold shadow">
                    Starting {formatINR(occ.startingPricePaise)}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h2 className="font-serif text-2xl font-bold text-[#3D0E1B]">{occ.name}</h2>
                  <p className="text-xs text-[#6E5A52] mt-2 leading-relaxed flex-1">
                    {occ.description}
                  </p>

                  {occ.availableStyles?.length > 0 && (
                    <div className="mt-4">
                      <span className="text-[11px] uppercase tracking-wider text-[#5A1828] font-semibold flex items-center gap-1 mb-2">
                        <Sparkles className="w-3 h-3" /> Available Styles
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {occ.availableStyles.map((style) => (
                          <span
                            key={style}
                            className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF6F0] border border-[#EFE7DA] text-[#2B211E]"
                          >
                            {style}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-6 pt-4 border-t border-[#EFE7DA] flex gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate(`/packages?occasion=${occ.slug}`)}
                    >
                      View Packages
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => handleBook(occ._id)}>
                      Book Now <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
