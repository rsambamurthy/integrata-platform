import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TwoStepCard } from '../src/index.js';

describe('TwoStepCard', () => {
  it('sets up, shows recovery codes once, then reports the change', async () => {
    const api = { setup: vi.fn(async () => ({ qr: 'data:image/png;base64,x', secret: 'ABCDEF' })), enable: vi.fn(async () => ['AAAA1', 'BBBB2']), disable: vi.fn() };
    const onChange = vi.fn();
    render(<TwoStepCard enabled={false} required={false} api={api} onChange={onChange} />);
    fireEvent.click(screen.getByText('Set up two-factor authentication'));
    await screen.findByText('ABCDEF');
    fireEvent.change(screen.getByLabelText('6-digit code'), { target: { value: '12a3456' } });
    fireEvent.click(screen.getByText('Turn on'));
    await screen.findByText('AAAA1');
    expect(api.enable).toHaveBeenCalledWith('123456');
    fireEvent.click(screen.getByText('I’ve saved them'));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
  });
  it('cannot be turned off when the workspace requires it', () => {
    render(<TwoStepCard enabled required api={{ setup: vi.fn(), enable: vi.fn(), disable: vi.fn() }} onChange={() => {}} />);
    expect(screen.queryByText('Turn off…')).toBeNull();
    expect(screen.getByText(/requires two-factor authentication/)).toBeTruthy();
  });
});
