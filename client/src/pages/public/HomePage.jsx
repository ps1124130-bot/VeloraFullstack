import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Gem,
  HeartHandshake,
  Palette,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { formatINR, resolveAssetUrl } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, SkeletonCard } from '../../components/common/UI';

const TESTIMONIALS = [
  {
    name: 'Ananya & Siddharth Verma',
    occasion: 'Royal Heritage Wedding',
    quote:
      'VELORA turned our courtyard into an heirloom floral dream. Every brass urli, chandelier, and rose cascade was executed with remarkable calm and precision.',
  },
  {
    name: 'Rohan Kulkarni',
    occasion: '25th Anniversary Gala',
    quote:
      'From the AI budget estimate to the candlelit timeline wall and transparent Razorpay billing, the entire experience felt like five-star concierge hospitality.',
  },
  {
    name: 'Meera & Kabir Nair',
    occasion: 'Marigold Haldi & Engagement',
    quote:
      'Their design team listened to our pastel-meets-marigold vision and delivered a celebration our guests are still talking about months later.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Explore & Select Occasion',
    desc: 'Browse our 11 curated occasion collections and compare Basic, Premium, and Luxury styling tiers.',
  },
  {
    step: '02',
    title: 'Customize Requirements',
    desc: 'Complete your occasion-specific decor brief, select floral/lighting add-ons, and upload inspiration photos.',
  },
  {
    step: '03',
    title: 'Secure With Advance Payment',
    desc: 'Review transparent GST & advance pricing and submit your booking request via verified Razorpay checkout.',
  },
  {
    step: '04',
    title: 'Live Collaboration & Execution',
    desc: 'Track approvals, chat in real time with our concierge, download GST invoices, and celebrate effortlessly.',
  },
];

export const HomePage = () => {
  const [occasions, setOccasions] = useState([]);
  const [featuredPackages, setFeaturedPackages] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const navigate = useNavigate();
  const toast = useToast();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    Promise.all([
      api.get('/public/occasions'),
      api.get('/public/packages?featured=true'),
      api.get('/public/gallery?featured=true'),
    ])
      .then(([occRes, pkgRes, galRes]) => {
        setOccasions(occRes.data.occasions || []);
        setFeaturedPackages((pkgRes.data.packages || []).slice(0, 6));
        setGallery((galRes.data.items || []).slice(0, 6));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleBookClick = (occasionId = '', packageId = '') => {
    const target = `/customer/book${occasionId ? `?occasionId=${occasionId}${packageId ? `&packageId=${packageId}` : ''}` : ''}`;
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
    } else {
      navigate(target);
    }
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const { data } = await api.post('/public/newsletter', { email: newsletterEmail.trim() });
      toast.success(data.message);
      setNewsletterEmail('');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative min-h-[82vh] flex items-center overflow-hidden bg-[#3D0E1B]">
        <img
          src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=85"
          alt="VELORA luxury floral event decoration"
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#3D0E1B]/95 via-[#3D0E1B]/80 to-[#3D0E1B]/45" />

        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 py-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5A1828]/90 border border-[#C8A253]/60 text-[#E8D5A3] text-xs tracking-widest uppercase mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              We Design Moments. You Create Memories.
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-[#FAF6F0] leading-[1.12] tracking-tight">
              Turning Your Special Moments Into Beautiful Memories.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#FAF6F0]/85 leading-relaxed max-w-2xl">
              VELORA crafts bespoke wedding mandaps, floral stages, milestone celebrations, and corporate galas with transparent pricing, custom design briefs, and white-glove concierge execution.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button size="lg" variant="secondary" onClick={() => handleBookClick()}>
                Book Your Event <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="!text-[#FAF6F0] !border-[#E8D5A3]/60 hover:!bg-[#FAF6F0]/10"
                onClick={() => navigate('/packages')}
              >
                Explore Packages
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Popular Occasion Categories */}
      <section className="py-18 w-full px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs uppercase tracking-[0.25em] text-[#5A1828] font-semibold">
              Curated Occasions
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D0E1B] mt-2">
              Signature Celebrations We Style
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5A1828] hover:underline"
          >
            View All Services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {occasions.slice(0, 8).map((occ) => (
              <Card key={occ._id} className="group overflow-hidden flex flex-col">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={resolveAssetUrl(occ.image)}
                    alt={occ.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#3D0E1B]/80 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FAF6F0]/95 text-[#3D0E1B]">
                    From {formatINR(occ.startingPricePaise)}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">{occ.name}</h3>
                  <p className="text-xs text-[#6E5A52] mt-1.5 line-clamp-2 flex-1">{occ.shortTagline}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate(`/packages?occasion=${occ.slug}`)}
                    >
                      View Packages
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleBookClick(occ._id)}
                    >
                      Book
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 3. Featured Decoration Packages */}
      <section className="py-18 bg-[#EFE7DA]/55 border-y border-[#EFE7DA]">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-[0.25em] text-[#5A1828] font-semibold">
              Bespoke Tiers
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D0E1B] mt-2">
              Featured Decoration Packages
            </h2>
            <p className="text-sm text-[#6E5A52] mt-2">
              Transparent pricing across Basic, Premium, and Luxury tiers — customizable with fresh florals, LED walls, and bespoke lighting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {featuredPackages.map((pkg) => (
              <Card key={pkg._id} className="overflow-hidden flex flex-col">
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={resolveAssetUrl(pkg.image)}
                    alt={pkg.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#3D0E1B]/90 text-[#E8D5A3] text-xs font-semibold border border-[#C8A253]/50">
                    {pkg.occasion?.name} • {pkg.tier}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">{pkg.name}</h3>
                    <span className="font-bold text-lg text-[#5A1828] shrink-0">
                      {formatINR(pkg.pricePaise)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5A52] mt-2">{pkg.description}</p>
                  <ul className="mt-4 space-y-1.5 flex-1">
                    {(pkg.inclusions || []).slice(0, 4).map((inc, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs text-[#2B211E]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#C8A253] shrink-0" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="mt-5 w-full"
                    onClick={() => handleBookClick(pkg.occasion?._id, pkg._id)}
                  >
                    Book This Package
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose VELORA */}
      <section className="py-18 w-full px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase tracking-[0.25em] text-[#5A1828] font-semibold">
            The VELORA Standard
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D0E1B] mt-2">
            Why Discerning Hosts Choose Us
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Palette,
              title: 'Architectural Styling',
              desc: 'Tailored floral & structural moodboards crafted specifically for your venue dimensions.',
            },
            {
              icon: ShieldCheck,
              title: 'Verified Transparent Billing',
              desc: 'Server-verified Razorpay payments, clear advance splits, and instant downloadable GST invoices.',
            },
            {
              icon: Gem,
              title: 'Bespoke Customizations',
              desc: 'Upgrade with exotic florals, neon monograms, LED walls, and velvet lounge pods effortlessly.',
            },
            {
              icon: HeartHandshake,
              title: 'Real-Time Concierge',
              desc: 'Direct messaging, live booking milestone tracking, and AI-guided package discovery.',
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Card key={idx} className="p-6 text-center hover:-translate-y-1 transition-transform">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FAF6F0] border border-[#C8A253]/50 flex items-center justify-center text-[#5A1828] mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">{item.title}</h3>
                <p className="text-xs text-[#6E5A52] mt-2 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. Our Work Gallery Preview */}
      <section className="py-18 bg-[#3D0E1B] text-[#FAF6F0]">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-[#E8D5A3] font-semibold">
                Portfolio
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-2">Our Work Gallery</h2>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/gallery')}>
              Explore Full Gallery <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {gallery.map((item) => (
              <div
                key={item._id}
                onClick={() => navigate(`/gallery?category=${encodeURIComponent(item.category)}`)}
                className="group relative h-64 rounded-2xl overflow-hidden border border-[#C8A253]/30 cursor-pointer"
              >
                <img
                  src={resolveAssetUrl(item.imageUrl)}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent p-5 flex flex-col justify-end">
                  <span className="text-[10px] uppercase tracking-widest text-[#E8D5A3]">
                    {item.category}
                  </span>
                  <h4 className="font-serif text-xl font-semibold text-white">{item.title}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. How It Works */}
      <section className="py-18 w-full px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase tracking-[0.25em] text-[#5A1828] font-semibold">
            Seamless Journey
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D0E1B] mt-2">
            How VELORA Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <Card key={item.step} className="p-6 relative">
              <span className="font-serif text-4xl font-bold text-[#C8A253]/45">{item.step}</span>
              <h3 className="font-serif text-xl font-bold text-[#3D0E1B] mt-2">{item.title}</h3>
              <p className="text-xs text-[#6E5A52] mt-2 leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 7. Customer Testimonials */}
      <section className="py-18 bg-[#EFE7DA]/55 border-y border-[#EFE7DA]">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-[0.25em] text-[#5A1828] font-semibold">
              Client Stories
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#3D0E1B] mt-2">
              Cherished By Families &amp; Brands
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, idx) => (
              <Card key={idx} className="p-6 flex flex-col">
                <div className="flex gap-1 text-[#C8A253] mb-4">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-[#2B211E] italic leading-relaxed flex-1">"{t.quote}"</p>
                <div className="mt-5 pt-4 border-t border-[#EFE7DA]">
                  <div className="font-serif text-lg font-bold text-[#3D0E1B]">{t.name}</div>
                  <div className="text-xs text-[#6E5A52]">{t.occasion}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Contact CTA & Newsletter */}
      <section className="py-18 w-full px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="p-8 bg-gradient-to-br from-[#5A1828] to-[#3D0E1B] text-[#FAF6F0] border-[#C8A253]/50">
            <Award className="w-8 h-8 text-[#E8D5A3] mb-4" />
            <h3 className="font-serif text-3xl font-bold">Planning a Bespoke Celebration?</h3>
            <p className="text-sm text-[#FAF6F0]/80 mt-2 leading-relaxed">
              Speak directly with our senior floral architects or submit your event inquiry for a personalized consultation.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => navigate('/contact')}>
                <Phone className="w-4 h-4" /> Send Inquiry
              </Button>
              <Button
                variant="outline"
                className="!text-[#FAF6F0] !border-[#E8D5A3]/50 hover:!bg-white/10"
                onClick={() => handleBookClick()}
              >
                <CalendarCheck className="w-4 h-4" /> Start Booking
              </Button>
            </div>
          </Card>

          <Card className="p-8 flex flex-col justify-center">
            <span className="text-xs uppercase tracking-[0.2em] text-[#5A1828] font-semibold">
              Seasonal Inspiration
            </span>
            <h3 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-2">
              Subscribe to VELORA Notes
            </h3>
            <p className="text-sm text-[#6E5A52] mt-2">
              Receive curated floral lookbooks, seasonal theme previews, and priority booking openings.
            </p>
            <form onSubmit={handleNewsletter} className="mt-5 flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-4 py-3 text-sm outline-none"
              />
              <Button type="submit" loading={subscribing}>
                Subscribe
              </Button>
            </form>
          </Card>
        </div>
      </section>
    </div>
  );
};
