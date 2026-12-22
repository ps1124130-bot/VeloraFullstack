import { Link } from 'react-router-dom';
import { Instagram, Facebook, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { BrandLogo } from './UI';

export const Footer = () => (
  <footer className="bg-[#3D0E1B] text-[#FAF6F0] pt-16 pb-8 border-t border-[#C8A253]/30">
    <div className="w-full px-4 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#FAF6F0]/10">
        <div>
          <BrandLogo light />
          <p className="mt-4 text-sm text-[#FAF6F0]/75 leading-relaxed">
            We Design Moments. You Create Memories. Bespoke luxury event styling, floral architecture, and turnkey celebration management.
          </p>
          <div className="flex items-center gap-3 mt-5">
            {[Instagram, Facebook, Youtube].map((Icon, idx) => (
              <a
                key={idx}
                href="#social"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-full bg-[#5A1828] border border-[#C8A253]/40 flex items-center justify-center text-[#E8D5A3] hover:bg-[#C8A253] hover:text-[#2B211E] transition-colors"
                aria-label="VELORA social link"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-[#E8D5A3] mb-4">Explore</h4>
          <ul className="space-y-2.5 text-sm text-[#FAF6F0]/80">
            <li><Link to="/about" className="hover:text-[#E8D5A3]">About VELORA</Link></li>
            <li><Link to="/services" className="hover:text-[#E8D5A3]">Decoration Services</Link></li>
            <li><Link to="/packages" className="hover:text-[#E8D5A3]">Occasion Packages</Link></li>
            <li><Link to="/gallery" className="hover:text-[#E8D5A3]">Curated Gallery</Link></li>
            <li><Link to="/contact" className="hover:text-[#E8D5A3]">Contact Concierge</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-[#E8D5A3] mb-4">Portals</h4>
          <ul className="space-y-2.5 text-sm text-[#FAF6F0]/80">
            <li><Link to="/login" className="hover:text-[#E8D5A3]">Customer Sign In</Link></li>
            <li><Link to="/register" className="hover:text-[#E8D5A3]">Register &amp; Plan Event</Link></li>
            <li><Link to="/customer/dashboard" className="hover:text-[#E8D5A3]">Track Bookings</Link></li>
            <li><Link to="/admin/login" className="hover:text-[#E8D5A3]">Admin Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-[#E8D5A3] mb-4">Atelier Concierge</h4>
          <ul className="space-y-3 text-sm text-[#FAF6F0]/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#C8A253] shrink-0 mt-1" />
              <span>42 Heritage Courtyard, Jubilee Hills, Hyderabad 500033</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#C8A253] shrink-0" />
              <span>+91 98765 43210</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#C8A253] shrink-0" />
              <span>concierge@veloraevents.com</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF6F0]/60">
        <p>© {new Date().getFullYear()} VELORA Luxury Event Design &amp; Management. All rights reserved.</p>
        <p>Crafted for Timeless Celebrations</p>
      </div>
    </div>
  </footer>
);
