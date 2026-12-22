import { useNavigate } from 'react-router-dom';
import { Award, Compass, Eye, Heart, Sparkles } from 'lucide-react';
import { Button, Card } from '../../components/common/UI';

export const AboutPage = () => {
  const navigate = useNavigate();

  return (
    <div className="pb-20">
      <section className="bg-[#3D0E1B] text-[#FAF6F0] py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="text-xs uppercase tracking-[0.25em] text-[#E8D5A3] font-semibold">
            Our Atelier Story
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold mt-3">
            Crafting Spaces Where Memories Unfold
          </h1>
          <p className="mt-5 text-base text-[#FAF6F0]/80 leading-relaxed">
            Founded on a passion for architectural floristry and heartfelt hospitality, VELORA transforms venues into deeply personal environments for weddings, family milestones, and iconic brand moments.
          </p>
        </div>
      </section>

      <div className="w-full px-4 sm:px-6 lg:px-10 mt-14 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <img
            src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80"
            alt="VELORA floral design studio"
            className="rounded-2xl luxury-shadow h-96 w-full object-cover"
          />
          <div className="space-y-4">
            <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Our Story &amp; Craft</h2>
            <p className="text-sm text-[#6E5A52] leading-relaxed">
              Every celebration deserves more than off-the-shelf backdrops. VELORA began as a boutique floral and spatial design studio obsessed with tactile fabrics, warm candlelight, and structural harmony.
            </p>
            <p className="text-sm text-[#6E5A52] leading-relaxed">
              Today, our integrated digital concierge combines bespoke creative direction with effortless online booking, AI-assisted package curation, real-time messaging, and transparent financial tracking.
            </p>
            <div className="pt-2 flex gap-3">
              <Button onClick={() => navigate('/services')}>Explore Services</Button>
              <Button variant="outline" onClick={() => navigate('/contact')}>Meet Our Team</Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-8">
            <Compass className="w-8 h-8 text-[#5A1828] mb-3" />
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Our Mission</h3>
            <p className="text-sm text-[#6E5A52] mt-2 leading-relaxed">
              To remove stress from luxury event styling by pairing handcrafted artistry with crystal-clear pricing, milestone visibility, and responsive concierge collaboration.
            </p>
          </Card>
          <Card className="p-8">
            <Eye className="w-8 h-8 text-[#C8A253] mb-3" />
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Our Vision</h3>
            <p className="text-sm text-[#6E5A52] mt-2 leading-relaxed">
              To be the most trusted celebration design house — admired equally for unforgettable visual poetry and operational integrity.
            </p>
          </Card>
        </div>

        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B] text-center mb-10">
            Our Decoration Expertise &amp; Process
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Sparkles,
                title: '1. Discovery & Moodboarding',
                desc: 'Share your occasion form, preferred colour palettes, and reference photos directly in our booking studio.',
              },
              {
                icon: Award,
                title: '2. Tailored Curation',
                desc: 'Our stylists verify venue logistics, refine budgets transparently, and lock fresh botanical sourcing.',
              },
              {
                icon: Heart,
                title: '3. White-Glove Installation',
                desc: 'Dedicated on-site production teams execute lighting, florals, and stage architecture ahead of schedule.',
              },
            ].map((step, i) => {
              const Icon = step.icon;
              return (
                <Card key={i} className="p-6">
                  <Icon className="w-7 h-7 text-[#5A1828] mb-3" />
                  <h4 className="font-serif text-xl font-bold text-[#3D0E1B]">{step.title}</h4>
                  <p className="text-xs text-[#6E5A52] mt-2 leading-relaxed">{step.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
