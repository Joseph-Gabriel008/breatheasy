import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useActiveSection } from '../../src/hooks/useActiveSection.js';

describe('useActiveSection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('highlights the most visible observed section', () => {
    let notify;
    const disconnectMock = vi.fn();
    const observeMock = vi.fn();
    class MockIntersectionObserver {
      constructor(callback) {
        notify = callback;
      }
      observe(element) {
        observeMock(element);
      }
      disconnect() {
        disconnectMock();
      }
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    document.body.innerHTML = '<section id="dashboard"></section><section id="plan"></section>';

    const { result, unmount } = renderHook(() => useActiveSection(['dashboard', 'plan']));
    expect(observeMock).toHaveBeenCalledTimes(2);
    act(() => {
      notify([
        { isIntersecting: true, intersectionRatio: 0.2, target: { id: 'dashboard' } },
        { isIntersecting: true, intersectionRatio: 0.8, target: { id: 'plan' } },
      ]);
    });
    expect(result.current).toBe('plan');
    unmount();
    expect(disconnectMock).toHaveBeenCalledOnce();
  });
});
