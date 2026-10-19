import VisorRegalo from '@/components/regalo/VisorRegalo'

export const metadata = { title: 'Tus regalos', robots: { index: false, follow: false } }

export default async function ZonaRegalos({ params }: { params: Promise<{ libro: string }> }) {
  return <VisorRegalo libro={(await params).libro} />
}
