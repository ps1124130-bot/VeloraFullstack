import { useForm } from 'react-hook-form';
import { Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button, Card } from '../../components/common/UI';

export const ContactPage = () => {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/public/contact', values);
      toast.success(data.message);
      reset();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="pb-20">
      <section className="bg-[#3D0E1B] text-[#FAF6F0] py-16 px-4 text-center">
        <span className="text-xs uppercase tracking-[0.25em] text-[#E8D5A3] font-semibold">
          Speak With Concierge
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold mt-3">Contact VELORA</h1>
        <p className="mt-4 text-sm sm:text-base text-[#FAF6F0]/80 max-w-2xl mx-auto">
          Share your event vision, date, and location. Our design team responds promptly with tailored concepts.
        </p>
      </section>

      <div className="w-full px-4 sm:px-6 lg:px-10 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-5">
          <Card className="p-6 space-y-5">
            <h2 className="font-serif text-2xl font-bold text-[#3D0E1B]">Studio Details</h2>
            <div className="flex items-start gap-3 text-sm text-[#2B211E]">
              <Phone className="w-5 h-5 text-[#5A1828] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Concierge Desk</div>
                <div className="text-[#6E5A52]">+91 98765 43210</div>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm text-[#2B211E]">
              <Mail className="w-5 h-5 text-[#5A1828] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Email</div>
                <div className="text-[#6E5A52]">concierge@veloraevents.com</div>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm text-[#2B211E]">
              <MapPin className="w-5 h-5 text-[#5A1828] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Design Atelier</div>
                <div className="text-[#6E5A52]">42 Heritage Courtyard, Jubilee Hills, Hyderabad</div>
              </div>
            </div>

            <a
              href="https://wa.me/919876543210?text=Hello%20VELORA%2C%20I%20would%20like%20to%20inquire%20about%20event%20decoration."
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
            </a>
          </Card>
        </div>

        <Card className="lg:col-span-2 p-6 sm:p-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D0E1B] mb-6">
            Send an Event Inquiry
          </h2>
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Full Name *</label>
              <input
                {...register('name', { required: 'Full name is required' })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                placeholder="Your name"
              />
              {errors.name && <p className="text-xs text-rose-700 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Email *</label>
              <input
                type="email"
                {...register('email', { required: 'Email is required' })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                placeholder="you@example.com"
              />
              {errors.email && <p className="text-xs text-rose-700 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Phone Number *</label>
              <input
                {...register('phone', { required: 'Phone number is required' })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                placeholder="+91 98765 43210"
              />
              {errors.phone && <p className="text-xs text-rose-700 mt-1">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Occasion Type *</label>
              <select
                {...register('occasionType', { required: 'Select an occasion' })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
              >
                <option value="">Select occasion...</option>
                {[
                  'Wedding Decoration',
                  'Engagement Decoration',
                  'Birthday Decoration',
                  'Anniversary Decoration',
                  'Baby Shower Decoration',
                  'Bridal Shower Decoration',
                  'Corporate Events',
                  'Reception Decoration',
                  'Haldi and Mehndi Decoration',
                  'Housewarming Decoration',
                  'Customized Events',
                ].map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
              {errors.occasionType && <p className="text-xs text-rose-700 mt-1">{errors.occasionType.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Event Date</label>
              <input
                type="date"
                {...register('eventDate')}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Event Location</label>
              <input
                {...register('eventLocation')}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                placeholder="City / Venue name"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Estimated Budget Range</label>
              <input
                {...register('budgetRange')}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                placeholder="e.g., ₹25,000 – ₹75,000"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Message &amp; Vision *</label>
              <textarea
                rows={4}
                {...register('message', { required: 'Please share a brief message' })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                placeholder="Tell us about your event theme, guest count, or inspiration..."
              />
              {errors.message && <p className="text-xs text-rose-700 mt-1">{errors.message.message}</p>}
            </div>

            <div className="sm:col-span-2 pt-2">
              <Button type="submit" loading={isSubmitting} className="w-full sm:w-auto">
                <Send className="w-4 h-4" /> Submit Inquiry
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};
