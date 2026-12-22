import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { VeloraAIAssistant } from '../components/ai/VeloraAIAssistant';

export const PublicLayout = () => (
  <div className="min-h-screen flex flex-col bg-[#FAF6F0]">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
    <VeloraAIAssistant />
  </div>
);
