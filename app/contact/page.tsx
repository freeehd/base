import type { Metadata } from 'next'
import { PageHeader } from '@/components/sections'
import ContactSection from '@/components/ContactSection'
import FAQSection from '@/components/FAQSection'
import { createPageMetadata } from '@/lib/seo'

export const metadata: Metadata = createPageMetadata({
  title: 'Contact & Request a Quote',
  description: 'Request availability for machinery, generators, test equipment, household goods, dry pet food or marketplace brand partnerships from Base Trading.',
  path: '/contact',
  imageAlt: 'Contact Base Trading to request product availability or a quote',
})

export default function ContactPage() {
  return (
    <main id="main">
      <PageHeader kicker="Get in Touch"
        title={<>Let's Work <em>Together</em></>}
        lead="Based in Hicksville, New York, supplying customers worldwide. Tell us what you need, from one machine to bulk goods or a marketplace partnership." />
      <ContactSection />
      <FAQSection />
    </main>
  )
}
