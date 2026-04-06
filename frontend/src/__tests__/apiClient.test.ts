import { beforeEach, describe, expect, it, vi } from 'vitest';

type Handler = (value: any) => any;

describe('apiClient', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('adds the access token to outgoing requests', async () => {
    let requestHandler: Handler | undefined;

    const client = Object.assign(vi.fn(), {
      interceptors: {
        request: {
          use: vi.fn((handler: Handler) => {
            requestHandler = handler;
            return 0;
          }),
        },
        response: {
          use: vi.fn(),
        },
      },
    });

    vi.doMock('axios', () => ({
      default: {
        create: vi.fn(() => client),
        post: vi.fn(),
      },
    }));

    localStorage.setItem('accessToken', 'stored-access-token');
    await import('../services/apiClient');

    const config = await requestHandler?.({ headers: {} });

    expect(config.headers.Authorization).toBe('Bearer stored-access-token');
  });

  it('refreshes the access token on 401 and retries the failed request', async () => {
    let responseErrorHandler: Handler | undefined;
    const axiosPost = vi.fn().mockResolvedValue({
      data: {
        data: {
          accessToken: 'fresh-access-token',
        },
      },
    });

    const client = Object.assign(vi.fn().mockResolvedValue({ data: { ok: true } }), {
      interceptors: {
        request: {
          use: vi.fn(),
        },
        response: {
          use: vi.fn((_success: Handler, errorHandler: Handler) => {
            responseErrorHandler = errorHandler;
            return 0;
          }),
        },
      },
    });

    vi.doMock('axios', () => ({
      default: {
        create: vi.fn(() => client),
        post: axiosPost,
      },
    }));

    localStorage.setItem('refreshToken', 'refresh-token');
    await import('../services/apiClient');

    const originalRequest = { url: '/tickets', headers: {} as Record<string, string> };
    const result = await responseErrorHandler?.({
      response: { status: 401 },
      config: originalRequest,
    });

    expect(axiosPost).toHaveBeenCalledWith('/api/auth/refresh', {
      refreshToken: 'refresh-token',
    });
    expect(localStorage.getItem('accessToken')).toBe('fresh-access-token');
    expect(originalRequest.headers.Authorization).toBe('Bearer fresh-access-token');
    expect(client).toHaveBeenCalledWith(originalRequest);
    expect(result).toEqual({ data: { ok: true } });
  });

  it('clears stored tokens when token refresh fails', async () => {
    let responseErrorHandler: Handler | undefined;
    const axiosPost = vi.fn().mockRejectedValue(new Error('refresh failed'));
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const client = Object.assign(vi.fn(), {
      interceptors: {
        request: {
          use: vi.fn(),
        },
        response: {
          use: vi.fn((_success: Handler, errorHandler: Handler) => {
            responseErrorHandler = errorHandler;
            return 0;
          }),
        },
      },
    });

    vi.doMock('axios', () => ({
      default: {
        create: vi.fn(() => client),
        post: axiosPost,
      },
    }));

    localStorage.setItem('accessToken', 'stale-access-token');
    localStorage.setItem('refreshToken', 'stale-refresh-token');
    await import('../services/apiClient');

    await expect(
      responseErrorHandler?.({
        response: { status: 401 },
        config: { url: '/tickets', headers: {} },
      })
    ).rejects.toThrow('refresh failed');

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();

    consoleErrorSpy.mockRestore();
  });
});