import { redirect } from 'next/navigation'

export default async function AdsManagerRedirect({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const qs = new URLSearchParams({ seccion: 'publicidad', ...(await searchParams) })
  redirect(`/marketing-ia?${qs}`)
}
