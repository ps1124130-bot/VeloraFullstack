/**
 * Renders occasion-specific dynamic form inputs tailored to each of VELORA's 11 occasions.
 */
const OCCASION_FIELD_SCHEMAS = {
  'wedding-decoration': [
    { key: 'brideAndGroomNames', label: 'Bride & Groom Names', type: 'text', placeholder: 'e.g., Aarav & Meera', required: true },
    { key: 'weddingTheme', label: 'Wedding Theme', type: 'text', placeholder: 'e.g., Royal Heritage / Pastel Floral' },
    { key: 'stageDecorationPreference', label: 'Stage Decoration Preference', type: 'select', options: ['Grand Floral Stage', 'Royal Velvet Backdrop', 'Minimalist Ivory Arch', 'Custom Architectural'] },
    { key: 'entranceDecoration', label: 'Entrance Decoration', type: 'select', options: ['Floral Tunnel Arch', 'Mirror & Pillar Walkway', 'Traditional Toran & Lamps', 'Minimalist Welcome'] },
    { key: 'mandapDecoration', label: 'Mandap Decoration', type: 'select', options: ['Four-Pillar Floral Mandap', 'Crystal Dome Mandap', 'Traditional Marigold Mandap', 'Not Required'] },
    { key: 'floralPreference', label: 'Floral Preference', type: 'text', placeholder: 'e.g., Fresh Roses, Orchids, Jasmine & Marigold' },
    { key: 'lightingPreference', label: 'Lighting Preference', type: 'select', options: ['Warm Chandeliers & Fairy Lights', 'Architectural Pin-Spot Lighting', 'Candlelit Ambience', 'Vibrant LED Accents'] },
  ],
  'birthday-decoration': [
    { key: 'birthdayPersonName', label: "Birthday Person's Name", type: 'text', placeholder: 'e.g., Riya Sharma', required: true },
    { key: 'age', label: 'Age / Milestone', type: 'number', placeholder: 'e.g., 1, 18, 30, 50' },
    { key: 'birthdayTheme', label: 'Birthday Theme', type: 'text', placeholder: 'e.g., Pastel Cloud / Midnight Gold / Safari' },
    { key: 'preferredColours', label: 'Preferred Colours', type: 'text', placeholder: 'e.g., Blush Pink, Ivory & Champagne Gold' },
    { key: 'balloonDecoration', label: 'Balloon Decoration Style', type: 'select', options: ['Organic Pastel Garland', 'Chrome & Gold Arch', 'Ceiling Helium Clusters', 'Minimal Accent'] },
    { key: 'backdropRequirements', label: 'Backdrop Requirements', type: 'text', placeholder: 'e.g., Custom arch + LED neon name sign' },
    { key: 'cakeTableDecoration', label: 'Cake Table Decoration', type: 'select', options: ['Pedestal Plinths & Florals', 'Draped Dessert Table', 'Themed Tiered Stand'] },
  ],
  'engagement-decoration': [
    { key: 'coupleNames', label: 'Couple Names', type: 'text', placeholder: 'e.g., Kabir & Ananya', required: true },
    { key: 'ringCeremonyDate', label: 'Ring Ceremony Date (if different)', type: 'date' },
    { key: 'stagePreference', label: 'Stage Preference', type: 'select', options: ['Circular Floral Ring Frame', 'Velvet & Gold Arch Stage', 'Botanical Garden Backdrop'] },
    { key: 'floralDecoration', label: 'Floral Decoration', type: 'text', placeholder: 'e.g., Blush roses, baby’s breath & orchids' },
    { key: 'coupleSeating', label: 'Couple Seating Style', type: 'select', options: ['Champagne Velvet Loveseat', 'Carved Maharaja Chairs', 'Modern Ivory Sofa'] },
    { key: 'entranceDecoration', label: 'Entrance Decoration', type: 'select', options: ['Floral Pillars & Welcome Easel', 'Fairy Light Curtain', 'Standard Welcome'] },
    { key: 'colourTheme', label: 'Colour Theme', type: 'text', placeholder: 'e.g., Champagne, Rose Gold & Ivory' },
  ],
  'anniversary-decoration': [
    { key: 'anniversaryYear', label: 'Anniversary Year / Milestone', type: 'text', placeholder: 'e.g., 25th Silver Jubilee', required: true },
    { key: 'coupleNames', label: 'Couple Names', type: 'text', placeholder: 'e.g., Rajesh & Sunita', required: true },
    { key: 'romanticTheme', label: 'Romantic Theme', type: 'text', placeholder: 'e.g., Wine & Candlelight / Starlight Garden' },
    { key: 'stageDecoration', label: 'Stage / Photo Wall Style', type: 'select', options: ['Memory Timeline Photo Wall', 'Rose Arch Backdrop', 'Intimate Sweetheart Canopy'] },
    { key: 'candlelightSetup', label: 'Candlelight Setup', type: 'select', options: ['Pillar Candles & Rose Petal Aisle', 'Floating Table Candles', 'Fairy Lights & Lanterns'] },
    { key: 'floralArrangements', label: 'Floral Arrangements', type: 'text', placeholder: 'e.g., Deep red & ivory roses' },
  ],
  'baby-shower-decoration': [
    { key: 'parentsNames', label: "Parents' Names", type: 'text', placeholder: 'e.g., Neha & Vikram', required: true },
    { key: 'babyShowerTheme', label: 'Baby Shower Theme', type: 'text', placeholder: 'e.g., Little Cloud / Botanical Blessings' },
    { key: 'colourTheme', label: 'Gender-Neutral or Colour Theme', type: 'select', options: ['Gender-Neutral Sage & Ivory', 'Pastel Blush & Cream', 'Sky Blue & Cloud White', 'Champagne & Gold'] },
    { key: 'backdrop', label: 'Backdrop Style', type: 'select', options: ['Double Linen Arch', 'Circular Balloon & Floral Halo', 'Storybook 3D Cutouts'] },
    { key: 'balloonDecoration', label: 'Balloon Decoration', type: 'text', placeholder: 'e.g., Organic pastel cloud garland' },
    { key: 'welcomeSignage', label: 'Welcome Signage Text', type: 'text', placeholder: 'e.g., Welcome to Baby Verma’s Shower' },
  ],
  'bridal-shower-decoration': [
    { key: 'brideName', label: "Bride-to-be's Name", type: 'text', placeholder: 'e.g., Tara Kapoor', required: true },
    { key: 'showerTheme', label: 'Bridal Shower Theme', type: 'text', placeholder: 'e.g., Parisian Tea Party / Champagne Chic' },
    { key: 'barAndDessertStyling', label: 'Champagne / Dessert Bar Styling', type: 'select', options: ['Acrylic Champagne Wall', 'Floral Mimosa Cart', 'Tiered Patisserie Table'] },
    { key: 'floralPalette', label: 'Floral & Ribbon Palette', type: 'text', placeholder: 'e.g., Blush peonies, silk ribbons & ivory' },
    { key: 'seatingSetup', label: 'Guest Seating Setup', type: 'select', options: ['Long Editorial Brunch Table', 'Velvet Lounge Pods', 'Garden Round Tables'] },
  ],
  'corporate-events': [
    { key: 'companyName', label: 'Company / Brand Name', type: 'text', placeholder: 'e.g., Horizon Tech Pvt Ltd', required: true },
    { key: 'eventPurpose', label: 'Event Format', type: 'select', options: ['Product Launch', 'Annual Black-Tie Gala', 'Leadership Summit', 'Awards Night'] },
    { key: 'brandingRequirements', label: 'Stage & Brand Logo Requirements', type: 'text', placeholder: 'e.g., 3D illuminated brand logo & media wall' },
    { key: 'avAndLedNeeds', label: 'LED / Stage Lighting Needs', type: 'select', options: ['Curved LED Stage Wall', 'DMX Brand Color Uplighting', 'Podium & Backdrop Only'] },
    { key: 'vipLoungeNeeds', label: 'VIP Lounge & Registration Desk', type: 'text', placeholder: 'e.g., Registration facade + 2 VIP lounge zones' },
  ],
  'reception-decoration': [
    { key: 'coupleNames', label: 'Newlywed Couple Names', type: 'text', placeholder: 'e.g., Arjun & Diya', required: true },
    { key: 'receptionTheme', label: 'Reception Theme', type: 'text', placeholder: 'e.g., Starlit Champagne Ballroom' },
    { key: 'stageStyle', label: 'Stage Backdrop Style', type: 'select', options: ['Lush Fresh Floral Wall', 'Crystal Chandelier Arch', 'Mirrored Contemporary Stage'] },
    { key: 'walkwayAndLighting', label: 'Walkway & Lighting', type: 'select', options: ['Mirrored Aisle & Pin-Spots', 'Candlelit Floral Walkway', 'Fairy Light Ceiling Canopy'] },
    { key: 'tableCenterpieces', label: 'Guest Table Centerpieces', type: 'text', placeholder: 'e.g., Tall brass candelabra with white florals' },
  ],
  'haldi-and-mehndi-decoration': [
    { key: 'coupleOrBrideName', label: 'Bride / Groom Name(s)', type: 'text', placeholder: 'e.g., Meera’s Haldi & Mehndi', required: true },
    { key: 'ritualFocus', label: 'Ceremony Type', type: 'select', options: ['Combined Haldi & Mehndi', 'Haldi Morning Ritual', 'Mehndi Afternoon Carnival'] },
    { key: 'floralPalette', label: 'Marigold & Floral Palette', type: 'text', placeholder: 'e.g., Yellow marigold, jasmine mogra & pink roses' },
    { key: 'seatingAndSwing', label: 'Jhoola / Ritual Seating', type: 'select', options: ['Floral Decorated Jhoola Swing', 'Brass Urli Ritual Stage', 'Moroccan Bolster Lounges'] },
    { key: 'canopyStyle', label: 'Overhead Canopy', type: 'select', options: ['Colorful Umbrella Canopy', 'Yellow & White Drapes', 'Open-Air Floral Tassels'] },
  ],
  'housewarming-decoration': [
    { key: 'homeownerNames', label: 'Homeowner / Family Name', type: 'text', placeholder: 'e.g., The Kulkarni Family', required: true },
    { key: 'housewarmingStyle', label: 'Decoration Style', type: 'select', options: ['Traditional Mango Leaf & Marigold', 'Serene Jasmine & Brass', 'Modern Ivory Botanical'] },
    { key: 'entranceToran', label: 'Main Door & Foyer Needs', type: 'text', placeholder: 'e.g., Fresh jasmine door toran + brass urli' },
    { key: 'poojaAreaDecor', label: 'Pooja Area Backdrop', type: 'select', options: ['Floral Pooja Canopy', 'Traditional Silk Drapes & Diyas', 'Not Required'] },
    { key: 'staircaseBalcony', label: 'Staircase & Balcony Florals', type: 'text', placeholder: 'e.g., Railing marigold & mogra garlands' },
  ],
  'customized-events': [
    { key: 'celebrationTitle', label: 'Celebration / Event Title', type: 'text', placeholder: 'e.g., Private Rooftop Proposal / Cultural Soiree', required: true },
    { key: 'conceptSummary', label: 'Bespoke Concept Vision', type: 'text', placeholder: 'Describe the mood, centerpiece idea, or theme' },
    { key: 'colourAndFloralPalette', label: 'Colour & Floral Palette', type: 'text', placeholder: 'e.g., Deep burgundy, ivory & champagne gold' },
    { key: 'customProps', label: 'Custom Props / Structures', type: 'text', placeholder: 'e.g., Scalloped arch, neon quote, lounge pods' },
    { key: 'lightingAmbiance', label: 'Lighting & Ambiance', type: 'select', options: ['Intimate Candlelight', 'Warm Chandeliers', 'Dramatic Spotlight', 'Outdoor String Canopy'] },
  ],
};

export const DynamicOccasionForm = ({ occasionSlug, values = {}, onChange }) => {
  const fields = OCCASION_FIELD_SCHEMAS[occasionSlug] || OCCASION_FIELD_SCHEMAS['customized-events'];

  const handleField = (key, val) => {
    onChange({
      ...values,
      [key]: val,
    });
  };

  return (
    <div className="bg-[#FAF6F0] rounded-2xl border border-[#C8A253]/40 p-5 space-y-4">
      <div className="border-b border-[#EFE7DA] pb-3">
        <h4 className="font-serif text-xl font-semibold text-[#3D0E1B]">
          Occasion-Specific Decoration Requirements
        </h4>
        <p className="text-xs text-[#6E5A52] mt-0.5">
          Tailored details help our design studio prepare an accurate visual plan for your event.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1.5">
              {field.label} {field.required && <span className="text-rose-700">*</span>}
            </label>
            {field.type === 'select' ? (
              <select
                value={values[field.key] || ''}
                onChange={(e) => handleField(field.key, e.target.value)}
                className="w-full bg-white border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                required={field.required}
              >
                <option value="">Select preference...</option>
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type || 'text'}
                value={values[field.key] || ''}
                onChange={(e) => handleField(field.key, e.target.value)}
                placeholder={field.placeholder}
                required={field.required}
                className="w-full bg-white border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
