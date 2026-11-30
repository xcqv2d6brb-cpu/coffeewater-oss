import { setRequestLocale } from 'next-intl/server';
import Nav from '@/components/landing/Nav';
import Hero from '@/components/landing/Hero';
import ToolSection from '@/components/landing/ToolSection';
import Features from '@/components/landing/Features';
import Manifesto from '@/components/landing/Manifesto';
import Footer from '@/components/landing/Footer';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <ToolSection />
        <Features />
        <Manifesto />
      </main>
      <Footer />
    </>
  );
}
