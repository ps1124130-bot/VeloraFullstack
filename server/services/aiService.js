import { Customization, Occasion, Package, Settings } from '../models/index.js';
import { getOpenAIClient, isOpenAIConfigured } from '../config/openai.js';
import { env } from '../config/env.js';
import { formatINR, paiseToInr } from '../utils/currency.js';

const loadLiveCatalog = async () => {
  const [occasions, packages, customizations, settings] = await Promise.all([
    Occasion.find({ active: true }).sort({ displayOrder: 1 }).lean(),
    Package.find({ active: true }).populate('occasion', 'name slug').lean(),
    Customization.find({ active: true }).lean(),
    Settings.findOne({ key: 'global' }).lean(),
  ]);

  return {
    occasions,
    packages,
    customizations,
    taxPercentage: settings?.taxPercentage ?? 18,
    advancePercentage: settings?.defaultAdvancePercentage ?? 30,
  };
};

const extractBudgetInr = (text) => {
  const cleaned = text.replace(/,/g, '');
  const lakhMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/i);
  if (lakhMatch) return Math.round(Number(lakhMatch[1]) * 100000);
  const kMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return Math.round(Number(kMatch[1]) * 1000);
  const numMatch = cleaned.match(/(?:₹|rs\.?|inr)?\s*(\d{4,7})/i);
  if (numMatch) return Number(numMatch[1]);
  return null;
};

const extractGuestCount = (text) => {
  const match = text.match(/(\d{1,4})\s*(?:guests?|people|pax|attendees?|persons?)/i);
  return match ? Number(match[1]) : null;
};

const matchOccasionFromText = (text, occasions) => {
  const lower = text.toLowerCase();
  const keywordPairs = [
    ['wedding', 'wedding-decoration'],
    ['mandap', 'wedding-decoration'],
    ['engagement', 'engagement-decoration'],
    ['ring ceremony', 'engagement-decoration'],
    ['birthday', 'birthday-decoration'],
    ['anniversary', 'anniversary-decoration'],
    ['baby shower', 'baby-shower-decoration'],
    ['bridal shower', 'bridal-shower-decoration'],
    ['corporate', 'corporate-events'],
    ['gala', 'corporate-events'],
    ['reception', 'reception-decoration'],
    ['haldi', 'haldi-and-mehndi-decoration'],
    ['mehndi', 'haldi-and-mehndi-decoration'],
    ['housewarming', 'housewarming-decoration'],
    ['griha', 'housewarming-decoration'],
    ['custom', 'customized-events'],
  ];

  for (const [kw, slug] of keywordPairs) {
    if (lower.includes(kw)) {
      const found = occasions.find((o) => o.slug === slug);
      if (found) return found;
    }
  }
  return occasions.find((o) => lower.includes(o.name.toLowerCase().split(' ')[0])) || null;
};

const buildRuleBasedFallbackReply = ({ messages, catalog }) => {
  const userMessages = messages.filter((m) => m.role === 'user').map((m) => m.content);
  const combinedContext = userMessages.join(' ');
  const latest = (userMessages[userMessages.length - 1] || '').toLowerCase();

  const matchedOccasion = matchOccasionFromText(combinedContext, catalog.occasions);
  const budgetInr = extractBudgetInr(combinedContext);
  const guestCount = extractGuestCount(combinedContext);

  // Handle booking/payment FAQ directly
  if (latest.includes('payment') || latest.includes('advance') || latest.includes('razorpay') || latest.includes('refund')) {
    return {
      reply: `At VELORA, booking requires a ${catalog.advancePercentage}% advance payment via our secure Razorpay checkout after choosing your package and customizations. Your total estimate includes ${catalog.taxPercentage}% GST. Once your booking request is reviewed and accepted by our team, you can pay the remaining balance from your Customer Dashboard. Note that final booking confirmation happens only after you submit the booking form and complete advance payment.`,
      recommendedPackages: [],
      suggestedCustomizations: [],
      mode: 'fallback',
    };
  }

  // Guide step by step if occasion is missing
  if (!matchedOccasion) {
    const occasionList = catalog.occasions.slice(0, 6).map((o) => o.name).join(', ');
    return {
      reply: `Welcome to VELORA! I would love to help design your celebration. Which occasion are you planning (for example: ${occasionList})? Feel free to share your estimated budget in INR, venue type (indoor/outdoor), and expected guest count so I can recommend tailored packages.`,
      recommendedPackages: [],
      suggestedCustomizations: [],
      mode: 'fallback',
    };
  }

  const occasionPackages = catalog.packages.filter(
    (p) => p.occasion?._id?.toString() === matchedOccasion._id.toString()
  );

  if (!budgetInr) {
    const minPrice = occasionPackages.length
      ? Math.min(...occasionPackages.map((p) => p.pricePaise))
      : matchedOccasion.startingPricePaise;
    return {
      reply: `Wonderful choice — our **${matchedOccasion.name}** packages start from ${formatINR(minPrice)}. What is your estimated budget, expected guest count, and preferred venue type (indoor or outdoor)?`,
      recommendedPackages: occasionPackages.map((p) => ({
        _id: p._id,
        name: p.name,
        tier: p.tier,
        occasionId: matchedOccasion._id,
        occasionName: matchedOccasion.name,
        priceInr: paiseToInr(p.pricePaise),
        formattedPrice: formatINR(p.pricePaise),
        inclusions: p.inclusions,
      })),
      suggestedCustomizations: [],
      mode: 'fallback',
    };
  }

  // Filter packages near or within budget (including tax consideration)
  const budgetPaise = budgetInr * 100;
  const sortedPackages = [...occasionPackages].sort((a, b) => a.pricePaise - b.pricePaise);
  let matchingPackages = sortedPackages.filter((p) => p.pricePaise <= budgetPaise * 1.15);
  if (!matchingPackages.length && sortedPackages.length) {
    matchingPackages = [sortedPackages[0]];
  }

  const topPackage = matchingPackages[matchingPackages.length - 1];
  const remainingForExtras = topPackage ? Math.max(0, budgetPaise - topPackage.pricePaise) : 0;
  const suggestedCustomizations = catalog.customizations
    .filter((c) => c.pricePaise <= Math.max(remainingForExtras, 600000))
    .slice(0, 3);

  const estSubtotal = (topPackage?.pricePaise || 0);
  const estTax = Math.round((estSubtotal * catalog.taxPercentage) / 100);
  const estTotal = estSubtotal + estTax;
  const estAdvance = Math.round((estTotal * catalog.advancePercentage) / 100);

  const guestNote = guestCount ? ` for ~${guestCount} guests` : '';
  const pkgSummary = matchingPackages
    .map((p) => `• **${p.name} (${p.tier})** — ${formatINR(p.pricePaise)} (${p.inclusions.slice(0, 3).join(', ')})`)
    .join('\n');

  const reply = `For your **${matchedOccasion.name}**${guestNote} within a budget around ${formatINR(budgetPaise)}, here are the real VELORA packages available:\n\n${pkgSummary}\n\n${
    topPackage
      ? `Selecting **${topPackage.name}** brings your estimated total (with ${catalog.taxPercentage}% GST) to **${formatINR(estTotal)}**, requiring an advance of **${formatINR(estAdvance)}** (${catalog.advancePercentage}%).`
      : ''
  }\n\nWould you like to proceed to customize and submit a booking request? You can click **Book This Package** on any card below.`;

  return {
    reply,
    recommendedPackages: matchingPackages.map((p) => ({
      _id: p._id,
      name: p.name,
      tier: p.tier,
      occasionId: matchedOccasion._id,
      occasionName: matchedOccasion.name,
      priceInr: paiseToInr(p.pricePaise),
      formattedPrice: formatINR(p.pricePaise),
      inclusions: p.inclusions,
    })),
    suggestedCustomizations: suggestedCustomizations.map((c) => ({
      _id: c._id,
      name: c.name,
      priceInr: paiseToInr(c.pricePaise),
      formattedPrice: formatINR(c.pricePaise),
    })),
    mode: 'fallback',
  };
};

export const chatWithVeloraAI = async ({ messages = [] }) => {
  const catalog = await loadLiveCatalog();

  if (!isOpenAIConfigured) {
    return buildRuleBasedFallbackReply({ messages, catalog });
  }

  try {
    const client = getOpenAIClient();
    const catalogContext = {
      taxPercentage: catalog.taxPercentage,
      advancePercentage: catalog.advancePercentage,
      occasions: catalog.occasions.map((o) => ({
        id: o._id.toString(),
        name: o.name,
        startingPriceInr: paiseToInr(o.startingPricePaise),
        styles: o.availableStyles,
      })),
      packages: catalog.packages.map((p) => ({
        id: p._id.toString(),
        occasionId: p.occasion?._id?.toString(),
        occasionName: p.occasion?.name,
        tier: p.tier,
        name: p.name,
        priceInr: paiseToInr(p.pricePaise),
        inclusions: p.inclusions,
      })),
      customizations: catalog.customizations.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        priceInr: paiseToInr(c.pricePaise),
        category: c.category,
      })),
    };

    const systemPrompt = `You are "Velora AI Assistant", a refined luxury event decoration concierge for VELORA ("We Design Moments. You Create Memories.").
STRICT RULES:
1. Only recommend occasions, packages, customizations, and prices present in the LIVE CATALOG JSON below. NEVER invent package names, prices, or availability.
2. Ask clarifying questions when needed: occasion, estimated budget (INR), event date, venue type (indoor/outdoor), guest count, and preferred theme/colors.
3. Explain booking & payment procedures accurately: ${catalog.advancePercentage}% advance via Razorpay, ${catalog.taxPercentage}% GST, remaining balance due before the event.
4. NEVER confirm a booking or payment yourself. Always direct the customer to review and submit via the booking page.
5. Respond in valid JSON with keys:
   - "reply": concise, warm, helpful markdown response
   - "recommendedPackageIds": array of matching package ID strings from catalog (max 3)
   - "suggestedCustomizationIds": array of customization ID strings from catalog (max 3)

LIVE CATALOG JSON:
${JSON.stringify(catalogContext)}`;

    const completion = await client.chat.completions.create({
      model: env.openaiModel,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.slice(-10).map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content || '').slice(0, 1500),
        })),
      ],
    });

    const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}');
    const pkgIdSet = new Set(parsed.recommendedPackageIds || []);
    const custIdSet = new Set(parsed.suggestedCustomizationIds || []);

    const recommendedPackages = catalog.packages
      .filter((p) => pkgIdSet.has(p._id.toString()))
      .map((p) => ({
        _id: p._id,
        name: p.name,
        tier: p.tier,
        occasionId: p.occasion?._id,
        occasionName: p.occasion?.name,
        priceInr: paiseToInr(p.pricePaise),
        formattedPrice: formatINR(p.pricePaise),
        inclusions: p.inclusions,
      }));

    const suggestedCustomizations = catalog.customizations
      .filter((c) => custIdSet.has(c._id.toString()))
      .map((c) => ({
        _id: c._id,
        name: c.name,
        priceInr: paiseToInr(c.pricePaise),
        formattedPrice: formatINR(c.pricePaise),
      }));

    return {
      reply: parsed.reply || 'How can I help plan your event decoration today?',
      recommendedPackages,
      suggestedCustomizations,
      mode: 'openai',
    };
  } catch (err) {
    if (env.nodeEnv !== 'test') {
      console.warn('OpenAI unavailable, using grounded fallback:', err.message);
    }
    return buildRuleBasedFallbackReply({ messages, catalog });
  }
};

export const generateBookingRequirementSummary = async ({ bookingPayload }) => {
  const {
    occasionName,
    packageName,
    packagePriceInr,
    customizations = [],
    eventDate,
    eventLocation,
    venueType,
    expectedGuests,
    occasionDetails = {},
    additionalRequirements = '',
  } = bookingPayload;

  const detailPairs = Object.entries(occasionDetails)
    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
    .map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1').trim()}: ${v}`)
    .join('; ');

  const custNames = customizations.map((c) => c.name || c).join(', ');
  const summaryText = `Occasion: ${occasionName || 'Event'} on ${eventDate || 'TBD'} at ${eventLocation || 'TBD'} (${venueType || 'Venue TBD'}) for ~${expectedGuests || 'TBD'} guests. Selected Package: ${packageName || 'Standard'} (${packagePriceInr ? `₹${packagePriceInr}` : ''}). ${custNames ? `Customizations: ${custNames}. ` : ''}${detailPairs ? `Specific Preferences: ${detailPairs}. ` : ''}${additionalRequirements ? `Notes: ${additionalRequirements}` : ''}`;

  if (!isOpenAIConfigured) {
    return { summary: summaryText, mode: 'fallback' };
  }

  try {
    const client = getOpenAIClient();
    const completion = await client.chat.completions.create({
      model: env.openaiModel,
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content: 'Summarize these event decoration booking requirements into a clear, structured 3-sentence brief for the lead event stylist. Stick strictly to provided facts.',
        },
        { role: 'user', content: summaryText },
      ],
    });
    return {
      summary: completion.choices[0]?.message?.content?.trim() || summaryText,
      mode: 'openai',
    };
  } catch {
    return { summary: summaryText, mode: 'fallback' };
  }
};
