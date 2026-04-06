import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

const { apiClientMock } = vi.hoisted(() => ({
  apiClientMock: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('../services/apiClient', () => ({
  default: apiClientMock,
}));

const mockUser = {
  id: '1',
  email: 'alice@acme.com',
  name: 'Alice Johnson',
  organization_id: 'org-1',
};

function AuthProbe() {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();

  return (
    <div>
      <div data-testid="loading">{String(isLoading)}</div>
      <div data-testid="authenticated">{String(isAuthenticated)}</div>
      <div data-testid="user-name">{user?.name ?? 'none'}</div>
      <button type="button" onClick={() => void login('alice@acme.com', 'password123')}>
        login
      </button>
      <button type="button" onClick={logout}>
        logout
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('restores the authenticated user from /auth/me when an access token exists', async () => {
    localStorage.setItem('accessToken', 'existing-access-token');
    apiClientMock.get.mockResolvedValue({
      data: {
        data: {
          user: mockUser,
        },
      },
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    expect(apiClientMock.get).toHaveBeenCalledWith('/auth/me');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Alice Johnson');
  });

  it('stores tokens on login and clears session state on logout', async () => {
    const user = userEvent.setup();

    apiClientMock.post.mockResolvedValue({
      data: {
        data: {
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          user: mockUser,
        },
      },
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'login' }));

    await waitFor(() => {
      expect(localStorage.getItem('accessToken')).toBe('new-access-token');
    });

    expect(localStorage.getItem('refreshToken')).toBe('new-refresh-token');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');

    await user.click(screen.getByRole('button', { name: 'logout' }));

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('user-name')).toHaveTextContent('none');
  });
});