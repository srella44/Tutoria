// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useAhora } from './useAhora'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('actualiza al cambiar de minuto, al volver a la app y cancela el reloj al salir', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 17, 9, 59, 59, 900))
  const { result, unmount } = renderHook(useAhora)
  expect(result.current.getHours()).toBe(9)
  act(() => { vi.advanceTimersByTime(100) })
  expect(result.current.getHours()).toBe(10)
  vi.setSystemTime(new Date(2026, 11, 17, 15, 30))
  act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(result.current.getHours()).toBe(15)
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
