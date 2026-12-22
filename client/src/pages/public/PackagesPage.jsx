import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { api } from '../../services/api';
import { formatINR, resolveAssetUrl } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, EmptyState, SkeletonCard } from '../../components/common/UI';

export const PackagesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSlug = searchParams.get('occasion') || 'all';
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [occasions, setOccasions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [customizations, setCustomizations] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    api
      .get('/public/catalog')
      .then(({ data }) => {
        setOccasions(data.occasions || []);
        setPackages(data.packages || []);
        setCustomizations(data.customizations || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const slug = searchParams.get('occasion');
    if (slug) setSelectedSlug(slug);
  }, [searchParams]);

  const filteredPackages = useMemo(() => {
    if (selectedSlug === 'all') return packages;
    return packages.filter((p) => p.occasion?.slug === selectedSlug);
  }, [packages, selectedSlug]);

  const handleSelectOccasion = (slug) => {
    setSelectedSlug(slug);
    if (slug === 'all') setSearchParams({});
    else setSearchParams({ occasion: slug });
  };

  const handleBookPackage = (pkg) => {
    const target = `/customer/book?occasionId=${pkg.occasion?._id}&packageId=${pkg._id}`;
    navigate(isAuthenticated ? target : `/login?redirect=${encodeURIComponent(target)}`);
  };

  return (
    <div className="pb-20">
      <section className="bg-[#3D0E1B] text-[#FAF6F0] py-16 px-4 text-center">
        <span className="text-xs uppercase tracking-[0.25em] text-[#E8D5A3] font-semibold">
          Curated Tiers
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold mt-3">
          Occasion Decoration Packages
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#FAF6F0]/80 max-w-2xl mx-auto">
          Every occasion features Basic, Premium, and Luxury collections — transparently priced and customizable to your vision.
        </p>
      </section>

      <div className="w-full px-4 sm:px-6 lg:px-10 mt-8">
        {/* Occasion Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-8">
          <button
            onClick={() => handleSelectOccasion('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              selectedSlug === 'all'
                ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                : 'bg-white text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
            }`}
          >
            All Occasions
          </button>
          {occasions.map((occ) => (
            <button
              key={occ._id}
              onClick={() => handleSelectOccasion(occ.slug)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                selectedSlug === occ.slug
                  ? 'bg-[#5A1828] text-[#FAF6F0] border-[#C8A253]'
                  : 'bg-white text-[#2B211E] border-[#EFE7DA] hover:bg-[#EFE7DA]'
              }`}
            >
              {occ.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredPackages.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No packages found"
            description="Try selecting another occasion category to explore available styling tiers."
            action={<Button onClick={() => handleSelectOccasion('all')}>Show All Packages</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredPackages.map((pkg) => (
              <Card key={pkg._id} className="overflow-hidden flex flex-col">
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={resolveAssetUrl(pkg.image)}
                    alt={pkg.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#3D0E1B]/90 text-[#E8D5A3] text-xs font-semibold border border-[#C8A253]/50">
                      {pkg.tier}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FAF6F0]/95 text-[#3D0E1B] text-xs font-medium">
                      {pkg.occasion?.name}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">{pkg.name}</h3>
                    <span className="text-lg font-bold text-[#5A1828] shrink-0">
                      {formatINR(pkg.pricePaise)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5A52] mt-2 leading-relaxed">{pkg.description}</p>

                  <div className="mt-4 pt-4 border-t border-[#EFE7DA] space-y-3 flex-1">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-emerald-800 block mb-1.5">
                        Included Services
                      </span>
                      <ul className="space-y-1">
                        {(pkg.inclusions || []).map((inc, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[#2B211E]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {pkg.exclusions?.length > 0 && (
                      <div>
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-[#6E5A52] block mb-1">
                          Exclusions / Optional Upgrades
                        </span>
                        <ul className="space-y-1">
                          {pkg.exclusions.slice(0, 3).map((exc, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-[#6E5A52]">
                              <XCircle className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                              <span>{exc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <Button className="mt-6 w-full" onClick={() => handleBookPackage(pkg)}>
                    Book Now
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Available Add-on Customizations */}
        {customizations.length > 0 && (
          <div className="mt-16 pt-12 border-t border-[#EFE7DA]">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">
                Bespoke Add-On Customizations
              </h2>
              <p className="text-xs text-[#6E5A52] mt-1">
                Pair any package with these signature upgrades during checkout.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {customizations.map((c) => (
                <Card key={c._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#5A1828] font-semibold">
                      {c.category}
                    </span>
                    <h4 className="text-sm font-bold text-[#3D0E1B]">{c.name}</h4>
                    <p className="text-xs text-[#6E5A52] mt-0.5">{c.description}</p>
                  </div>
                  <span className="text-sm font-bold text-[#5A1828] shrink-0">
                    +{formatINR(c.pricePaise)}
                  </span>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
