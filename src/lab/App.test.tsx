import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { MockScreensPage } from './screens/MockScreensPage';
import { MockThemeApi } from './mock-api/mockThemeApi';
import { ThemeProvider } from '@/themes/ThemeProvider';

describe('theme lab', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });

  it('shows the collection and changes the active theme', async () => {
    render(
      <ThemeProvider>
        <App />
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Find your vibe' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /Sakura Bloom premium/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Aurora Borealis premium/ }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'aurora-borealis');
  });

  it('keeps effects and profile frame disabled on "/" when Plus is OFF, and only previews locked themes', async () => {
    const api = new MockThemeApi();
    const { container } = render(
      <ThemeProvider apiClient={api}>
        <App />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Midnight Rose premium theme \(Locked\)/i }));

    expect(screen.queryByRole('button', { name: /^Apply$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Go Premium/i })).toBeInTheDocument();
    expect(container.querySelector('.effect-layer')).toBeNull();
    expect(screen.getByTestId('profile-avatar')).toHaveAttribute('data-framed', 'false');
    expect(screen.queryByTestId('profile-frame-asset')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Go Premium/i }));
    expect(screen.getByText('Campus Crush Plus जल्द आ रहा है')).toBeInTheDocument();
  });

  it('enables animated effects and theme frame asset on "/" when Plus is ON', async () => {
    const api = new MockThemeApi();
    api.setPlus(true);

    const { container } = render(
      <ThemeProvider apiClient={api}>
        <App />
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Midnight Rose premium theme \(Unlocked\)/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Midnight Rose premium theme \(Unlocked\)/i }),
    );

    await waitFor(() => {
      expect(container.querySelector('.effect-layer')).toHaveAttribute('data-effect', 'petals');
      expect(container.querySelectorAll('[data-particle="true"]').length).toBeGreaterThan(0);
    });

    expect(screen.getByTestId('profile-avatar')).toHaveAttribute('data-framed', 'true');
    const frameImg = screen.getByTestId('profile-frame-asset');
    expect(frameImg).toHaveAttribute('src', expect.stringContaining('/themes/midnight-rose/frame.'));
  });

  it('gates chat wallpaper with readability overlay on /lab/screens by Plus entitlement', async () => {
    const api = new MockThemeApi();
    render(
      <ThemeProvider apiClient={api}>
        <MockScreensPage />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'chats' }));
    const chatsOff = screen.getByTestId('chats-surface');
    expect(chatsOff).toHaveAttribute('data-wallpaper-theme', 'none');
    expect(chatsOff.style.backgroundImage).toBe('none');
    expect(screen.queryByTestId('chats-wallpaper-scrim')).not.toBeInTheDocument();

    cleanup();
    const plusApi = new MockThemeApi();
    plusApi.setPlan('crush_plus_monthly');
    await plusApi.updateSettings({ themeId: 'midnight-rose' });

    render(
      <ThemeProvider apiClient={plusApi}>
        <MockScreensPage />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'chats' }));
    await waitFor(() => {
      expect(screen.getByTestId('chats-surface')).toHaveAttribute(
        'data-wallpaper-theme',
        'midnight-rose',
      );
    });
    expect(screen.getByTestId('chats-surface').style.backgroundImage).toBe(
      'var(--cc-chat-wallpaper)',
    );
    expect(screen.getByTestId('chats-wallpaper-scrim')).toBeInTheDocument();
  });

  it('falls back cleanly when profile avatar or frame asset fails to load', async () => {
    const { ProfileAvatar } = await import('./ProfileAvatar');
    render(
      <ProfileAvatar
        src="/missing-avatar.webp"
        alt="Ananya"
        initials="AN"
        showFrame={true}
        frameUrl="/missing-frame.svg"
      />,
    );

    const avatarImg = screen.getByAltText('Ananya');
    const frameImg = screen.getByTestId('profile-frame-asset');

    fireEvent.error(avatarImg);
    fireEvent.error(frameImg);

    expect(screen.queryByAltText('Ananya')).not.toBeInTheDocument();
    expect(screen.queryByTestId('profile-frame-asset')).not.toBeInTheDocument();
    expect(screen.getByText('AN')).toBeInTheDocument();
  });

  it('sanitizes unexpected theme.id passed to PhoneCard to default', async () => {
    const { PhoneCard } = await import('./PhoneCard');
    const crafted = {
      id: '../evil" onload="alert(1)',
      name: 'Crafted',
      tier: 'free' as const,
      palette: ['#000000', '#111111', '#222222', '#333333'] as [string, string, string, string],
      sortOrder: 0,
      effect: 'none' as const,
      assets: { hero: '', wallpaper: '', frame: '' },
    };

    const { container } = render(<PhoneCard theme={crafted} artMode="ref" />);
    const card = container.querySelector('.cc-phone-card');
    expect(card).toHaveAttribute('data-theme', 'default');
  });

  it('MockThemeApi implements PATCH /v1/me/settings (422, 402 problem+json) and GET /v1/me/like-quota without GET /v1/themes', async () => {
    const api = new MockThemeApi();
    expect('getThemes' in api).toBe(false);
    await expect(api.getLikeQuota()).resolves.toEqual({ planId: 'free' });

    await expect(api.updateSettings({ themeId: 'not-a-real-theme' })).rejects.toMatchObject({
      status: 422,
      code: 'unknown_theme',
    });

    await expect(api.updateSettings({ themeId: 'midnight-rose' })).rejects.toMatchObject({
      status: 402,
      code: 'premium_required',
    });

    api.setPlan('crush_weekly');
    await expect(api.getLikeQuota()).resolves.toEqual({ planId: 'crush_weekly' });
    await expect(api.updateSettings({ themeId: 'midnight-rose' })).rejects.toMatchObject({
      status: 402,
      code: 'premium_required',
    });

    api.setPlan('crush_plus_monthly');
    await expect(api.getLikeQuota()).resolves.toEqual({ planId: 'crush_plus_monthly' });
    await expect(api.updateSettings({ themeId: 'midnight-rose' })).resolves.toEqual({
      themeId: 'midnight-rose',
    });
  });
});

