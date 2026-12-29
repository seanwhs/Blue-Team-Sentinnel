/**
 * Component tests: DocReader rigor filtering + RigorToggle persistence.
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DocReader } from '../components/DocReader';
import { RigorToggle } from '../components/RigorToggle';
import { loadRigor, saveRigor } from '../lib/rigor';

function dispatchRigor(mode: string): void {
  fireEvent(window, new CustomEvent('bts:rigor-changed', { detail: mode }));
}

const MD = [
  '## What Is Triage?',
  'Base body about triage.',
  '',
  ':::simulation',
  'Simulated SOC shift guidance.',
  ':::',
  '',
  ':::deep-dive',
  'Formal analytical depth.',
  ':::'
].join('\n');

describe('DocReader rigor filtering', () => {
  it('applied mode hides simulation and deep-dive blocks', () => {
    render(<DocReader markdown={MD} />);
    expect(screen.getByText(/Base body about triage/)).toBeTruthy();
    expect(screen.queryByText(/Simulated SOC shift guidance/)).toBeNull();
    expect(screen.queryByText(/Formal analytical depth/)).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(/2 optional blocks hidden/);
  });

  it('responds to the rigor-changed event', () => {
    render(<DocReader markdown={MD} />);
    dispatchRigor('deep-dive');
    expect(screen.getByText(/Formal analytical depth/)).toBeTruthy();
    expect(screen.getByText(/Simulated SOC shift guidance/)).toBeTruthy();
  });

  it('analytical mode shows simulation only', () => {
    // A freshly mounted reader reads the persisted mode (as after a reload).
    saveRigor('analytical');
    render(<DocReader markdown={MD} />);
    expect(screen.getByText(/Simulated SOC shift guidance/)).toBeTruthy();
    expect(screen.queryByText(/Formal analytical depth/)).toBeNull();
  });
});

describe('RigorToggle persistence', () => {
  it('clicking Deep-Dive persists the mode', () => {
    render(<RigorToggle />);
    fireEvent.click(screen.getByText('Deep-Dive'));
    expect(loadRigor()).toBe('deep-dive');
  });

  it('is keyboard accessible with aria-pressed', () => {
    render(<RigorToggle />);
    const btn = screen.getByText('Analytical').closest('button') as HTMLButtonElement;
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });
});
