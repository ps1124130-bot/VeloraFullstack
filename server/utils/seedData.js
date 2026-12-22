import bcrypt from 'bcryptjs';
import {
  User,
  Occasion,
  Package,
  Customization,
  Gallery,
  Settings,
} from '../models/index.js';
import { env } from '../config/env.js';

const OCCASION_SEED = [
  {
    name: 'Wedding Decoration',
    slug: 'wedding-decoration',
    shortTagline: 'Grand floral mandaps, regal stages & bespoke wedding styling',
    description:
      'Transform your wedding venue into a timeless royal sanctuary with architectural mandaps, lush fresh-floral cascades, curated ambient lighting, and bespoke couple seating.',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 4500000,
    availableStyles: ['Royal Heritage', 'Floral Garden', 'Pastel Minimalist', 'Candlelit Mandap', 'Contemporary Ivory'],
    displayOrder: 1,
    tiers: {
      Basic: {
        name: 'Classic Ivory Wedding',
        pricePaise: 4500000,
        description: 'Refined stage backdrop, welcoming entrance arch, and tasteful artificial floral arrangements.',
        image: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Basic stage decoration', 'Artificial flower decoration', 'Entrance decoration', 'Basic lighting'],
        exclusions: ['Fresh exotic blooms', 'Custom LED wall', 'Couple lounge furniture', 'Photo booth'],
      },
      Premium: {
        name: 'Velora Signature Floral Wedding',
        pricePaise: 9500000,
        description: 'Lush seasonal floral stage, curated couple seating, decorative warm lighting, and dedicated photo corner.',
        image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Premium floral stage', 'Entrance decoration', 'Couple seating', 'Decorative lighting', 'Photo corner'],
        exclusions: ['Full venue ceiling draping', '3D monogram projection', 'Valet walkway florals'],
        featured: true,
      },
      Luxury: {
        name: 'Imperial Heritage Wedding',
        pricePaise: 18500000,
        description: 'Architectural luxury stage design, imported fresh floral installations, grand pathway entrance, LED decor, and full venue styling.',
        image: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Luxury stage design',
          'Premium floral arrangements',
          'Grand entrance',
          'Customized seating',
          'LED decoration',
          'Photo booth',
          'Complete venue styling',
        ],
        exclusions: ['Live orchestra sound equipment', 'Fireworks permit'],
        featured: true,
      },
    },
  },
  {
    name: 'Engagement Decoration',
    slug: 'engagement-decoration',
    shortTagline: 'Romantic ring ceremony stages, floral arches & intimate lounges',
    description:
      'Celebrate the promise of forever with tailored ring ceremony stages, pastel floral ring frames, soft champagne uplighting, and refined couple seating.',
    image: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 2200000,
    availableStyles: ['Champagne Romance', 'Circular Floral Ring', 'Velvet & Gold', 'Garden Soiree'],
    displayOrder: 2,
    tiers: {
      Basic: {
        name: 'Intimate Ring Ceremony',
        pricePaise: 2200000,
        description: 'Elegant circular backdrop with delicate drapery, subtle florals, and warm spotlighting.',
        image: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Ring ceremony backdrop', 'Couple sofa seating', 'Entrance welcome board', 'Warm stage lighting'],
        exclusions: ['Fresh orchid installations', 'LED monogram', 'Guest table centerpieces'],
      },
      Premium: {
        name: 'Champagne Promise Engagement',
        pricePaise: 4200000,
        description: 'Bespoke floral ring frame, velvet couple loveseat, entrance aisle styling, and champagne fairy lights.',
        image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Fresh floral ring backdrop', 'Velvet couple seating', 'Entrance floral pillars', 'Ambient fairy lighting', 'Photo corner'],
        exclusions: ['360-degree photo booth', 'Ceiling floral canopy'],
        featured: true,
      },
      Luxury: {
        name: 'Grand Sangeet & Engagement',
        pricePaise: 7800000,
        description: 'Multi-layered botanical stage, custom acrylic monogram, crystal chandeliers, lounge pods, and full venue styling.',
        image: 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Architectural multi-layer stage',
          'Imported floral arrangements',
          'Crystal chandelier & LED wall',
          'Grand mirrored entrance',
          'Customized VIP lounge seating',
          'Interactive photo booth',
        ],
        exclusions: ['DJ console audio hardware'],
      },
    },
  },
  {
    name: 'Birthday Decoration',
    slug: 'birthday-decoration',
    shortTagline: 'Curated milestone themes, organic balloon artistry & neon signage',
    description:
      'From whimsical pastel first birthdays to black-tie milestone soirées, we craft bespoke backdrops, sculptural balloon garlands, and show-stopping cake tables.',
    image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 850000,
    availableStyles: ['Pastel Luxe', 'Midnight Gold', 'Botanical Chic', 'Whimsical Storybook'],
    displayOrder: 3,
    tiers: {
      Basic: {
        name: 'Essential Celebration',
        pricePaise: 850000,
        description: 'Clean balloon garland, classic birthday backdrop, and coordinated cake pedestal styling.',
        image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Balloon decoration', 'Birthday backdrop', 'Cake table decoration'],
        exclusions: ['LED neon signage', 'Custom 3D props', 'Photo booth'],
      },
      Premium: {
        name: 'Signature Theme Birthday',
        pricePaise: 1500000,
        description: 'Customized theme palette, organic balloon arch, LED name signage, dessert styling, and photo corner.',
        image: 'https://images.unsplash.com/photo-1464349153735-7db50ed83c84?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Customized theme', 'Balloon arch', 'LED name signage', 'Cake table styling', 'Photo corner'],
        exclusions: ['Full room ceiling balloons', 'Interactive digital photo booth'],
        featured: true,
      },
      Luxury: {
        name: 'Royal Milestone Gala',
        pricePaise: 3200000,
        description: 'Complete immersive birthday environment with designer multi-panel backdrop, bespoke 3D props, architectural lighting, and photo booth.',
        image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Complete birthday theme',
          'Premium backdrop',
          'Customized props',
          'Balloon installations',
          'Lighting',
          'Photo booth',
        ],
        exclusions: ['Catering & custom cake baking'],
      },
    },
  },
  {
    name: 'Anniversary Decoration',
    slug: 'anniversary-decoration',
    shortTagline: 'Candlelit romance, memory timelines & champagne evening styling',
    description:
      'Honor years of shared love with intimate candlelit pathways, suspended photo memories, lush rose installations, and refined dining decor.',
    image: 'https://images.unsplash.com/photo-1510076857177-7470076d4098?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 1400000,
    availableStyles: ['Candlelit Wine & Gold', 'Silver Jubilee Classic', 'Garden Rose Romance', 'Rooftop Starlight'],
    displayOrder: 4,
    tiers: {
      Basic: {
        name: 'Intimate Candlelight Setup',
        pricePaise: 1400000,
        description: 'Romantic table styling, rose petal walkway, fairy light backdrop, and warm pillar candles.',
        image: 'https://images.unsplash.com/photo-1510076857177-7470076d4098?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Romantic backdrop', 'Candlelight pathway', 'Sweetheart table florals', 'Custom anniversary board'],
        exclusions: ['Stage fabrication', 'Live musician acoustic setup'],
      },
      Premium: {
        name: 'Golden Memories Celebration',
        pricePaise: 2800000,
        description: 'Curated photo memory gallery wall, lush rose stage backdrop, champagne lighting, and guest table centerpieces.',
        image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Memory timeline photo wall', 'Floral stage styling', 'Candlelight & warm chandeliers', 'Table centerpieces', 'LED milestone signage'],
        exclusions: ['Full ballroom ceiling draping'],
      },
      Luxury: {
        name: 'Diamond Jubilee Soiree',
        pricePaise: 5500000,
        description: 'Bespoke luxury dinner styling, cascading floral chandeliers, curated lounge seating, and complete venue transformation.',
        image: 'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Custom luxury stage & dining decor',
          'Cascading fresh floral ceiling',
          'Bespoke lounge seating',
          'Interactive photo gallery & booth',
          'Architectural pin-spot lighting',
        ],
        exclusions: ['Private chef & catering'],
      },
    },
  },
  {
    name: 'Baby Shower Decoration',
    slug: 'baby-shower-decoration',
    shortTagline: 'Soft botanical backdrops, pastel clouds & warm family welcomes',
    description:
      'Welcome new beginnings with gentle ivory-and-sage palettes, custom welcome signage, cloud-like organic balloons, and cozy photo lounges.',
    image: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 1100000,
    availableStyles: ['Sage & Ivory Botanical', 'Pastel Cloud Storybook', 'Blush & Champagne', 'Gender-Neutral Linen'],
    displayOrder: 5,
    tiers: {
      Basic: {
        name: 'Sweet Beginnings',
        pricePaise: 1100000,
        description: 'Pastel arch backdrop, organic balloon cluster, and custom welcome easel.',
        image: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Backdrop arch', 'Pastel balloon garland', 'Welcome signage easel', 'Dessert table drape'],
        exclusions: ['Fresh floral garlands', 'Custom plush props'],
      },
      Premium: {
        name: 'Botanical Blessing Shower',
        pricePaise: 2100000,
        description: 'Layered linen backdrop, fresh baby-breath & rose touches, Mom-to-be accent chair, and themed table styling.',
        image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Multi-panel themed backdrop', 'Mom-to-be throne chair', 'Organic balloon & floral arch', 'Welcome signage', 'Cake & favor table styling'],
        exclusions: ['Guest gift hampers'],
      },
      Luxury: {
        name: 'Heirloom Storybook Shower',
        pricePaise: 3900000,
        description: 'Full room pastel transformation, custom sculpted props, fresh floral arches, cozy guest lounge, and photo corner.',
        image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Bespoke 3D storybook stage',
          'Fresh floral & balloon clouds',
          'Luxury mother seating & lounge',
          'Guest table floral centerpieces',
          'Custom neon & photo booth',
        ],
        exclusions: ['Photography & videography crew'],
      },
    },
  },
  {
    name: 'Bridal Shower Decoration',
    slug: 'bridal-shower-decoration',
    shortTagline: 'Chic champagne bars, floral parasols & editorial tablescapes',
    description:
      'Toast the bride-to-be with effortless editorial elegance — scalloped velvet lounges, custom mimosa bars, delicate silk ribbons, and fresh floral tablescapes.',
    image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 1200000,
    availableStyles: ['Parisian Tea Party', 'Champagne & Silk', 'Garden Brunch Chic', 'Blush Editorial'],
    displayOrder: 6,
    tiers: {
      Basic: {
        name: 'Chic Bride Brunch',
        pricePaise: 1200000,
        description: 'Editorial backdrop, silk-ribbon balloon cluster, and styled brunch centerpiece table.',
        image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Bride-to-be backdrop', 'Ribbon & balloon installation', 'Styled dining centerpiece', 'Welcome easel'],
        exclusions: ['Custom champagne wall', 'Fresh floral arch'],
      },
      Premium: {
        name: 'Champagne Garden Shower',
        pricePaise: 2400000,
        description: 'Fresh floral tea-party tablescape, custom acrylic champagne wall, bride lounge chair, and neon sign.',
        image: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Floral arch backdrop', 'Champagne & dessert bar styling', 'Bride accent chair', 'Tablescape florals & candles', 'LED neon sign'],
        exclusions: ['Beverage bartending staff'],
      },
      Luxury: {
        name: 'Couture Bridal Soiree',
        pricePaise: 4400000,
        description: 'Full editorial venue design, suspended botanical blooms, velvet lounge pods, personalized place settings, and photo booth.',
        image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Couture multi-zone styling',
          'Suspended floral installations',
          'Custom bar & dessert facade',
          'Personalized menus & table styling',
          'Interactive photo booth',
        ],
        exclusions: ['Bridal gift bags'],
      },
    },
  },
  {
    name: 'Corporate Events',
    slug: 'corporate-events',
    shortTagline: 'Executive galas, brand launches & architectural stage productions',
    description:
      'Elevate product launches, annual galas, and leadership summits with crisp architectural branding, precision lighting, LED stage walls, and VIP lounge hospitality.',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 3000000,
    availableStyles: ['Executive Black & Gold', 'Modern Brand Showcase', 'Gala Dinner Luxe', 'Minimalist Architectural'],
    displayOrder: 7,
    tiers: {
      Basic: {
        name: 'Executive Seminar Setup',
        pricePaise: 3000000,
        description: 'Clean branded stage backdrop, podium styling, registration desk facade, and ambient uplighting.',
        image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Branded stage backdrop', 'Registration counter styling', 'Podium florals', 'Basic stage lighting'],
        exclusions: ['LED video wall', 'VIP networking lounges'],
      },
      Premium: {
        name: 'Brand Launch Experience',
        pricePaise: 6500000,
        description: 'Custom 3D brand photo wall, LED stage fascia, VIP lounge pods, and architectural lighting design.',
        image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Custom 3D brand stage', 'Red carpet & media wall', 'VIP lounge furniture', 'Intelligent DMX lighting', 'Gala table centerpieces'],
        exclusions: ['Audio-visual projection crew'],
        featured: true,
      },
      Luxury: {
        name: 'Annual Black-Tie Gala',
        pricePaise: 14000000,
        description: 'Full ballroom transformation with LED stage scenography, dramatic floral centerpieces, immersive entrance tunnel, and awards styling.',
        image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Complete gala ballroom styling',
          'Curved LED stage facade',
          'Immersive brand entrance tunnel',
          'Executive VIP dining tables',
          'Branded 360 photo booth',
        ],
        exclusions: ['Keynote speaker AV equipment'],
      },
    },
  },
  {
    name: 'Reception Decoration',
    slug: 'reception-decoration',
    shortTagline: 'Starlit evening stages, crystal chandeliers & opulent dinner backdrops',
    description:
      'Create an unforgettable evening reception with candlelit crystal chandeliers, dramatic floral backdrops, mirrored walkways, and refined champagne-gold accents.',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 4000000,
    availableStyles: ['Starlit Champagne', 'Burgundy & Candlelight', 'Crystal Mirror Ballroom', 'Tuscan Courtyard'],
    displayOrder: 8,
    tiers: {
      Basic: {
        name: 'Classic Evening Reception',
        pricePaise: 4000000,
        description: 'Draped reception stage, couple sofa, entrance floral standees, and warm pin-spot lighting.',
        image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Reception stage backdrop', 'Couple seating', 'Entrance welcome arch', 'Warm stage uplighting'],
        exclusions: ['Crystal chandeliers', 'LED monogram'],
      },
      Premium: {
        name: 'Champagne Starlight Reception',
        pricePaise: 8500000,
        description: 'Lush fresh floral wall, crystal drop accents, mirrored aisle runner, and curated guest table centerpieces.',
        image: 'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Fresh floral reception stage', 'Mirrored walkway', 'Chandelier & fairy lighting', 'VIP table centerpieces', 'Photo corner'],
        exclusions: ['Full ceiling floral grid'],
      },
      Luxury: {
        name: 'Imperial Ballroom Reception',
        pricePaise: 16500000,
        description: 'Grand architectural reception set, suspended crystal chandeliers, sculptural floral installations, and full venue styling.',
        image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Bespoke grand reception stage',
          'Suspended chandeliers & ceiling florals',
          'Custom royal couple lounge',
          'LED & projection mapping accents',
          'Complete banquet table styling',
        ],
        exclusions: ['Live band backline'],
      },
    },
  },
  {
    name: 'Haldi and Mehndi Decoration',
    slug: 'haldi-and-mehndi-decoration',
    shortTagline: 'Sunlit marigold drapes, vibrant cushions & festive courtyard lounges',
    description:
      'Celebrate vibrant pre-wedding traditions with cascading marigolds, brass urli bowls, hand-painted umbrellas, Moroccan poufs, and joyful sunlit canopies.',
    image: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 1800000,
    availableStyles: ['Marigold & Brass Heritage', 'Bohemian Citrus', 'Rajasthani Folk', 'Pastel Floral Mehndi'],
    displayOrder: 9,
    tiers: {
      Basic: {
        name: 'Festive Courtyard Haldi',
        pricePaise: 1800000,
        description: 'Classic marigold garlands, brass urli bowl seating, and cheerful yellow fabric canopy.',
        image: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Marigold backdrop', 'Brass urli & ritual seating', 'Fabric overhead canopy', 'Floral entrance tassels'],
        exclusions: ['Mehndi lounge pods', 'Custom swings'],
      },
      Premium: {
        name: 'Marigold & Swing Mehndi',
        pricePaise: 3600000,
        description: 'Floral decorated jhoola swing, vibrant floor bolsters, umbrella canopy, and artisanal photo corner.',
        image: 'https://images.unsplash.com/photo-1604328698692-f76ea9498e76?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Floral jhoola swing', 'Marigold & mogra cascades', 'Artisanal lounge cushions', 'Colorful umbrella ceiling', 'Photo backdrop'],
        exclusions: ['Live bangle & mehndi artists'],
        featured: true,
      },
      Luxury: {
        name: 'Royal Courtyard Festival',
        pricePaise: 6800000,
        description: 'Full outdoor festival styling with Moroccan cabanas, fresh jasmine & marigold architecture, custom ritual stage, and interactive decor.',
        image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Bespoke Haldi & Mehndi dual zones',
          'Fresh jasmine, rose & marigold installations',
          'Moroccan cabana lounges',
          'Custom brass & pottery props',
          'Full garden canopy & photo booth',
        ],
        exclusions: ['Dhol & folk performers'],
      },
    },
  },
  {
    name: 'Housewarming Decoration',
    slug: 'housewarming-decoration',
    shortTagline: 'Auspicious floral torans, foyer brass lamps & serene home styling',
    description:
      'Bless your new home with fragrant jasmine & mango-leaf torans, traditional brass diyas, serene foyer florals, and welcoming living room tablescapes.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 900000,
    availableStyles: ['Sacred Jasmine & Brass', 'Modern Ivory Botanical', 'Traditional Toran Heritage', 'Minimalist Warmth'],
    displayOrder: 10,
    tiers: {
      Basic: {
        name: 'Sacred Welcome',
        pricePaise: 900000,
        description: 'Fresh mango leaf & marigold main door toran, foyer floral urli, and pooja area framing.',
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Fresh door toran', 'Foyer brass urli', 'Pooja backdrop drapes', 'Staircase floral ties'],
        exclusions: ['Full exterior facade lighting'],
      },
      Premium: {
        name: 'Serene Griha Pravesh',
        pricePaise: 1800000,
        description: 'Complete entrance, foyer, staircase, and pooja room floral architecture with brass lamps and welcome sign.',
        image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Grand entrance florals', 'Staircase & balcony garlands', 'Pooja room floral canopy', 'Brass diya clusters', 'Living room floral centerpieces'],
        exclusions: ['Outdoor marquee tenting'],
      },
      Luxury: {
        name: 'Estate Blessing Celebration',
        pricePaise: 3500000,
        description: 'Full villa & garden floral transformation, outdoor courtyard seating, fairy light facade, and hospitality dining decor.',
        image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Complete home & garden floral styling',
          'Warm architectural facade lighting',
          'Courtyard guest lounge seating',
          'Custom pooja mandap setup',
          'Dining table botanical styling',
        ],
        exclusions: ['Catering & valet'],
      },
    },
  },
  {
    name: 'Customized Events',
    slug: 'customized-events',
    shortTagline: 'Bespoke concepts for proposals, cultural nights & private galas',
    description:
      'Have a singular vision? Our creative directors collaborate with you from concept sketches to final styling for proposals, milestone dinners, or bespoke theme nights.',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    startingPricePaise: 2000000,
    availableStyles: ['Bespoke Conceptual', 'Private Rooftop Proposal', 'Themed Masquerade', 'Artisanal Garden Dinner'],
    displayOrder: 11,
    tiers: {
      Basic: {
        name: 'Bespoke Concept Core',
        pricePaise: 2000000,
        description: 'Custom focal backdrop, mood-lit centerpiece styling, and personalized welcome signage.',
        image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['Concept consultation', 'Custom focal backdrop', 'Ambient lighting', 'Curated table styling'],
        exclusions: ['Full venue fabrication'],
      },
      Premium: {
        name: 'Tailored Signature Production',
        pricePaise: 4800000,
        description: 'Custom architectural props, fresh seasonal florals, bespoke lounge setup, and themed lighting.',
        image: 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1000&q=80',
        inclusions: ['3D moodboard & layout', 'Bespoke props & backdrop', 'Fresh floral styling', 'Themed lighting design', 'Lounge seating'],
        exclusions: ['Specialized AV rigs'],
      },
      Luxury: {
        name: 'Couture Creative Direction',
        pricePaise: 9800000,
        description: 'End-to-end luxury creative production, custom structures, sculptural florals, interactive zones, and on-site stylist team.',
        image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
        inclusions: [
          'Dedicated creative director',
          'Complete custom venue transformation',
          'Architectural florals & lighting',
          'Bespoke furniture & props',
          'Interactive photo & hospitality zones',
        ],
        exclusions: ['External artist bookings'],
      },
    },
  },
];

const CUSTOMIZATIONS_SEED = [
  {
    name: 'Premium Fresh Exotic Flowers',
    description: 'Upgrade to imported Ecuadorian roses, phalaenopsis orchids, and seasonal hydrangeas.',
    pricePaise: 1200000,
    category: 'Florals',
  },
  {
    name: 'High-Resolution LED Screen Wall',
    description: 'Curated 12x8 ft P3 LED backdrop for monograms, live couple reels, or ambient visuals.',
    pricePaise: 1800000,
    category: 'Audio-Visual',
  },
  {
    name: 'Customized Acrylic & Neon Name Board',
    description: 'Bespoke laser-cut gold mirror acrylic monogram or warm-white LED neon script signage.',
    pricePaise: 450000,
    category: 'Signage',
  },
  {
    name: 'Architectural Pin-Spot & Chandelier Lighting',
    description: 'Warm tungsten chandeliers, pathway fairy canopies, and precision pin-spot table lighting.',
    pricePaise: 850000,
    category: 'Lighting',
  },
  {
    name: 'Luxury 360 & Mirror Photo Booth',
    description: 'Interactive styled photo corner with velvet backdrop, instant prints, and custom frame overlay.',
    pricePaise: 950000,
    category: 'Interactive',
  },
  {
    name: 'Extended Grand Stage Elevation',
    description: 'Multi-level stage expansion with carpeted risers, side floral wings, and extra draping.',
    pricePaise: 1100000,
    category: 'Stage',
  },
  {
    name: 'Sculptural Organic Balloon Installation',
    description: 'Double-stuffed matte pastel or chrome metallic balloon clouds integrated with dried palms.',
    pricePaise: 550000,
    category: 'Balloons',
  },
  {
    name: 'Bespoke 3D Theme Props & Arches',
    description: 'Custom-fabricated architectural arches, pedestal plinths, and themed sculptural centerpieces.',
    pricePaise: 750000,
    category: 'Props',
  },
  {
    name: 'VIP Velvet Lounge & Cocktail Seating',
    description: 'Curated champagne velvet sofas, marble-top coffee tables, and brass accent chairs for 25 guests.',
    pricePaise: 1050000,
    category: 'Furniture',
  },
];

const GALLERY_SEED = [
  // Weddings (3)
  {
    title: 'Royal Burgundy & Gold Mandap',
    description: 'Hand-woven velvet drapery paired with cascading red roses and warm chandeliers.',
    category: 'Weddings',
    tags: ['wedding', 'mandap', 'floral', 'luxury'],
    imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Ivory Garden Wedding Aisle',
    description: 'Sunlit outdoor ceremony lined with meadow-style white blooms and brass lanterns.',
    category: 'Weddings',
    tags: ['outdoor', 'ivory', 'aisle'],
    imageUrl: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Classic Floral Mandap Archway',
    description: 'Soft champagne drapery framing fragrant white roses and warm fairy lighting.',
    category: 'Weddings',
    tags: ['wedding', 'champagne', 'floral'],
    imageUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Engagements (3)
  {
    title: 'Ring Ceremony Floral Halo',
    description: 'Circular floral installation framed in soft blush roses and warm Edison bulbs.',
    category: 'Engagements',
    tags: ['engagement', 'ring-ceremony', 'halo'],
    imageUrl: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Champagne Velvet Couple Lounge',
    description: 'Intimate ring ceremony seating framed with pastel hydrangeas and crystal drops.',
    category: 'Engagements',
    tags: ['engagement', 'lounge', 'pastel'],
    imageUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Botanical Promise Courtyard',
    description: 'Lush greenery pillars paired with candlelit pathways for an evening engagement.',
    category: 'Engagements',
    tags: ['engagement', 'botanical', 'evening'],
    imageUrl: 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Birthdays (3)
  {
    title: 'Pastel Champagne Milestone Birthday',
    description: 'Organic pearl-champagne balloon arch with custom neon monogram and cake plinths.',
    category: 'Birthdays',
    tags: ['birthday', 'pastel', 'balloons'],
    imageUrl: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Midnight Gold Soiree Backdrop',
    description: 'Sculptural metallic balloon installation paired with tiered dessert pedestals.',
    category: 'Birthdays',
    tags: ['birthday', 'gold', 'backdrop'],
    imageUrl: 'https://images.unsplash.com/photo-1464349153735-7db50ed83c84?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Storybook Celebration Table',
    description: 'Custom themed cake table styling, warm fairy lights, and floral accents.',
    category: 'Birthdays',
    tags: ['birthday', 'cake-table', 'theme'],
    imageUrl: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Anniversaries (3)
  {
    title: 'Candlelit Silver Jubilee Tablescape',
    description: 'Crystal glassware, tapered ivory candles, and velvet runners for an intimate dinner.',
    category: 'Anniversaries',
    tags: ['anniversary', 'candlelight', 'dining'],
    imageUrl: 'https://images.unsplash.com/photo-1510076857177-7470076d4098?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Golden Memories Gala Dining',
    description: 'Suspended crystal chandeliers above long banquet tables dressed in ivory roses.',
    category: 'Anniversaries',
    tags: ['anniversary', 'gala', 'roses'],
    imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Starlight Courtyard Toast',
    description: 'Romantic evening seating with warm Edison canopies and crimson floral centerpieces.',
    category: 'Anniversaries',
    tags: ['anniversary', 'romantic', 'courtyard'],
    imageUrl: 'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Baby Showers (3)
  {
    title: 'Botanical Sage Baby Shower',
    description: 'Delicate eucalyptus garlands, linen arches, and warm wooden welcome signage.',
    category: 'Baby Showers',
    tags: ['baby-shower', 'botanical', 'sage'],
    imageUrl: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Pastel Cloud Blessing Corner',
    description: 'Layered pastel arches paired with baby’s breath florals and favor styling.',
    category: 'Baby Showers',
    tags: ['baby-shower', 'pastel', 'arch'],
    imageUrl: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Ivory & Blush Welcome Brunch',
    description: 'Curated tabletop florals and bespoke linen drapery for an intimate family shower.',
    category: 'Baby Showers',
    tags: ['baby-shower', 'brunch', 'ivory'],
    imageUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Bridal Showers (3)
  {
    title: 'Parisian Silk & Champagne Brunch',
    description: 'Editorial tea-party tablescape with blush roses, tapers, and silk ribbon accents.',
    category: 'Bridal Showers',
    tags: ['bridal-shower', 'champagne', 'brunch'],
    imageUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Garden Couture Bridal Lounge',
    description: 'Velvet lounge seating framed by cascading florals and warm champagne lighting.',
    category: 'Bridal Showers',
    tags: ['bridal-shower', 'garden', 'floral'],
    imageUrl: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Blush Editorial Soiree Tablescape',
    description: 'Personalized place settings, crystal glassware, and lush centerpiece arrangements.',
    category: 'Bridal Showers',
    tags: ['bridal-shower', 'tablescape', 'editorial'],
    imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Corporate Events (3)
  {
    title: 'Executive Summit Stage & Gala',
    description: 'Precision architectural stage lighting and custom brand monoliths for 400 guests.',
    category: 'Corporate Events',
    tags: ['corporate', 'gala', 'stage'],
    imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Brand Launch Media & Stage Wall',
    description: 'Minimalist illuminated stage facade with VIP networking lounge seating.',
    category: 'Corporate Events',
    tags: ['corporate', 'brand-launch', 'lighting'],
    imageUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Annual Black-Tie Ballroom Gala',
    description: 'Curved LED scenography paired with executive banquet dining tables.',
    category: 'Corporate Events',
    tags: ['corporate', 'awards', 'ballroom'],
    imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Receptions (3)
  {
    title: 'Starlight Ballroom Reception',
    description: 'Warm crystal chandeliers suspended over a mirrored dance floor and floral stage.',
    category: 'Receptions',
    tags: ['reception', 'chandelier', 'ballroom'],
    imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Champagne Mirrored Aisle Reception',
    description: 'Lush white rose stage backdrop with pin-spot table lighting and floral pillars.',
    category: 'Receptions',
    tags: ['reception', 'floral', 'mirror'],
    imageUrl: 'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Imperial Evening Reception Set',
    description: 'Grand multi-tiered floral backdrop and sculptural candlelight dining.',
    category: 'Receptions',
    tags: ['reception', 'luxury', 'evening'],
    imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Haldi and Mehndi (3)
  {
    title: 'Sunlit Marigold Haldi Courtyard',
    description: 'Cascading saffron marigolds, hammered brass urlis, and hand-block printed cushions.',
    category: 'Haldi and Mehndi',
    tags: ['haldi', 'marigold', 'traditional'],
    imageUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Festive Swing & Jasmine Mehndi',
    description: 'Floral jhoola swing adorned with mogra garlands and vibrant bohemian cushions.',
    category: 'Haldi and Mehndi',
    tags: ['mehndi', 'swing', 'jasmine'],
    imageUrl: 'https://images.unsplash.com/photo-1604328698692-f76ea9498e76?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Royal Courtyard Festival Canopy',
    description: 'Sunlit marigold drapes paired with artisanal brass props and colorful umbrellas.',
    category: 'Haldi and Mehndi',
    tags: ['haldi', 'mehndi', 'canopy'],
    imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Housewarmings (3)
  {
    title: 'Sacred Jasmine & Brass Toran',
    description: 'Fresh mango leaf and marigold entrance arch welcoming guests into a new home.',
    category: 'Housewarmings',
    tags: ['housewarming', 'toran', 'brass'],
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Serene Griha Pravesh Foyer',
    description: 'Warm living room floral styling with brass diyas and staircase botanical garlands.',
    category: 'Housewarmings',
    tags: ['housewarming', 'foyer', 'floral'],
    imageUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Estate Blessing Garden Courtyard',
    description: 'Warm architectural facade fairy lighting and outdoor hospitality lounge seating.',
    category: 'Housewarmings',
    tags: ['housewarming', 'villa', 'courtyard'],
    imageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  // Customized Decorations (3)
  {
    title: 'Twilight Rooftop Custom Proposal',
    description: 'Bespoke candlelit floral arch overlooking the city skyline for a private evening.',
    category: 'Customized Decorations',
    tags: ['custom', 'rooftop', 'proposal'],
    imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
    featured: true,
  },
  {
    title: 'Artisanal Garden Dinner Set',
    description: 'Custom-fabricated arches, sculptural candlelight, and bespoke dining florals.',
    category: 'Customized Decorations',
    tags: ['custom', 'garden', 'dinner'],
    imageUrl: 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
  {
    title: 'Private Masquerade Ballroom Concept',
    description: 'Dramatic spotlighting, burgundy velvet drapes, and couture chandelier installations.',
    category: 'Customized Decorations',
    tags: ['custom', 'couture', 'velvet'],
    imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
    featured: false,
  },
];

export const seedDatabase = async ({ quiet = false } = {}) => {
  const log = (...args) => {
    if (!quiet) console.log(...args);
  };

  // 1. Ensure Global Settings exist
  await Settings.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global' } },
    { upsert: true, new: true }
  );

  // 2. Ensure Admin user exists
  const adminEmail = env.adminEmail.toLowerCase();
  const existingAdmin = await User.findOne({ email: adminEmail });
  let adminUser = existingAdmin;
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);
    adminUser = await User.create({
      fullName: env.adminName,
      email: adminEmail,
      phone: '+91 98765 43210',
      passwordHash,
      role: 'admin',
      isVerified: true,
      active: true,
    });
    log(`Seeded admin account: ${adminEmail}`);
  }

  // 3. Seed Customizations
  const customizationDocs = [];
  for (const item of CUSTOMIZATIONS_SEED) {
    const doc = await Customization.findOneAndUpdate(
      { name: item.name },
      { $setOnInsert: item },
      { upsert: true, new: true }
    );
    customizationDocs.push(doc);
  }
  const allCustomizationIds = customizationDocs.map((c) => c._id);

  // 4. Seed Occasions & 3 Tiers of Packages per Occasion
  for (const occData of OCCASION_SEED) {
    const { tiers, ...occasionFields } = occData;
    const occasion = await Occasion.findOneAndUpdate(
      { slug: occasionFields.slug },
      { $setOnInsert: occasionFields },
      { upsert: true, new: true }
    );

    for (const [tier, pkgFields] of Object.entries(tiers)) {
      await Package.findOneAndUpdate(
        { occasion: occasion._id, tier },
        {
          $setOnInsert: {
            occasion: occasion._id,
            tier,
            name: pkgFields.name,
            pricePaise: pkgFields.pricePaise,
            description: pkgFields.description,
            image: pkgFields.image,
            inclusions: pkgFields.inclusions,
            exclusions: pkgFields.exclusions,
            customizationOptions: allCustomizationIds,
            featured: Boolean(pkgFields.featured),
            active: true,
          },
        },
        { upsert: true, new: true }
      );
    }
  }

  // 5. Seed Gallery items idempotently per { title, category } so every occasion has multiple photos
  for (const g of GALLERY_SEED) {
    await Gallery.findOneAndUpdate(
      { title: g.title, category: g.category },
      {
        $setOnInsert: {
          ...g,
          published: true,
          uploadedBy: adminUser?._id,
        },
      },
      { upsert: true, new: true }
    );
  }

  log('VELORA database seed complete.');
};
