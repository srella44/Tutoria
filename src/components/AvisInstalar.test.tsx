// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../lib/i18n'
import { CLAVE_NO_MOSTRAR } from '../lib/instalar'
import { AvisInstalar } from './AvisInstalar'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
const ORDENADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'

let standalone = false
beforeEach(() => {
  standalone = false
  try { localStorage.clear() } catch { /* sin almacenamiento */ }
  window.matchMedia = ((q: string) => ({ matches: q.includes('standalone') ? standalone : false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

const montar = (ua: string) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua)
  return render(<I18nProvider><AvisInstalar /></I18nProvider>)
}

describe('aviso de instalar', () => {
  it('en el iPhone explica los pasos de Safari; «Ara non» lo quita hasta la próxima apertura', () => {
    const { unmount } = montar(IPHONE)
    const aviso = screen.getByTestId('aviso-instalar')
    expect(aviso.textContent).toContain('Añadir a pantalla de inicio')
    expect(aviso.textContent).toContain('Safari')
    fireEvent.click(screen.getByRole('button', { name: 'Ara non' }))
    expect(screen.queryByTestId('aviso-instalar')).toBeNull()
    unmount()
    montar(IPHONE)
    expect(screen.getByTestId('aviso-instalar')).toBeTruthy()
  })

  it('«Non tornar a mostrar» se recuerda', () => {
    const { unmount } = montar(ANDROID)
    expect(screen.getByTestId('aviso-instalar').textContent).toContain('Instalar aplicación')
    fireEvent.click(screen.getByRole('button', { name: 'Non tornar a mostrar' }))
    expect(localStorage.getItem(CLAVE_NO_MOSTRAR)).toBe('1')
    unmount()
    montar(ANDROID)
    expect(screen.queryByTestId('aviso-instalar')).toBeNull()
  })

  it('ni en el ordenador ni dentro de la app instalada', () => {
    const { unmount } = montar(ORDENADOR)
    expect(screen.queryByTestId('aviso-instalar')).toBeNull()
    unmount()
    standalone = true
    montar(IPHONE)
    expect(screen.queryByTestId('aviso-instalar')).toBeNull()
  })
})
