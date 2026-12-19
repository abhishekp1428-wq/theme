import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { ThemeProvider } from '@/themes/ThemeProvider';

describe('theme lab', () => {
  beforeEach(() => localStorage.clear());

  it('shows the collection and changes the active theme', () => {
    render(
      <ThemeProvider>
        <App />
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Find your vibe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sakura Bloom premium/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Aurora Borealis premium/ }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'aurora-borealis');
  });
});
