import VisorRegalo from '@/components/regalo/VisorRegalo'

export const metadata = { title: 'Tu regalo', robots: { index: false, follow: false } }

export default async function Regalo({ params }: { params: Promise<{ libro: string; regalo: string }> }) {
  const p = await params
  return <VisorRegalo libro={p.libro} regalo={p.regalo} />
}
