// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { I18nProvider } from '../lib/i18n'
import { Reuniones } from './Reuniones'

vi.mock('../data/store', () => ({
  useStore: () => ({
    alumnos: [], alumnosActivos: [], documentosClaustre: [],
    registros: [
      { id: 'a', tipo: 'reunionEap', titulo: 'Seguimiento', alumnoIds: [], fecha: '2025-01-02T12:00:00Z' },
      { id: 'b', tipo: 'reunionEap', titulo: 'Previsión', alumnoIds: [], fecha: '2099-01-02T12:00:00Z', programada: true },
      { id: 'c', tipo: 'teEscoti', titulo: 'Privado', alumnoIds: [], fecha: '2025-01-02T12:00:00Z' },
    ],
  }),
}))

afterEach(cleanup)

it('agrupa las citas por tipo, conserva las carpetas vacías y separa Te escoti', () => {
  const { container } = render(<MemoryRouter><I18nProvider><Reuniones /></I18nProvider></MemoryRouter>)
  const carpetas = container.querySelectorAll('details.carpeta-citas')
  expect(carpetas).toHaveLength(2)
  const eap = screen.getByText('Seguimiento').closest('details')!
  expect(carpetas[0].querySelector('summary')?.textContent).toBe('Familhes0')
  expect(eap.querySelector('summary')?.textContent).toBe('Auti2')
  expect(eap.textContent).toContain('Previsión')
  expect(container.querySelector('a[href="/reunion/c"]')).toBeNull()
  fireEvent.click(screen.getByRole('tab', { name: /escoti/i }))
  expect(container.querySelectorAll('details.carpeta-citas')).toHaveLength(1)
  expect(container.querySelector('a[href="/reunion/c"]')).toBeTruthy()
  expect(container.textContent).not.toContain('Privado')
})

it('permite crear directamente en una carpeta vacía de Claustre', () => {
  const { container } = render(<MemoryRouter><I18nProvider><Reuniones claustre /></I18nProvider></MemoryRouter>)
  const carpetas = container.querySelectorAll('details.carpeta-citas')
  expect(carpetas).toHaveLength(1)
  const claustre = carpetas[0]
  fireEvent.click(claustre.querySelector('summary')!)
  fireEvent.click(claustre.querySelector('button')!)
  expect(claustre.querySelector('summary span')?.textContent).toBe('Claustre')
  expect(container.querySelectorAll('button[aria-pressed]')).toHaveLength(4)
  fireEvent.click(screen.getByRole('button', { name: 'Cicle' }))
  expect(container.querySelector('button[aria-pressed="true"]')?.textContent).toBe('Cicle')
})
