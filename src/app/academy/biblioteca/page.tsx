'use client'

// La biblioteca general ya no existe: cada archivo vive donde se usa (en el curso, en el perfil del facilitador o en su organización).
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function BibliotecaYaNoExiste() {
  const r = useRouter()
  useEffect(() => { r.replace('/academy/cursos') }, [r])
  return null
}
