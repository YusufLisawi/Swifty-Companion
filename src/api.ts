// Everything that talks to the 42 API (v2, the latest version).
//
// How the token works:
// - Mandatory: we ask 42 for ONE token (OAuth2 "client credentials") and keep it.
//   Every search reuses it, we never ask for a new token per request.
// - Bonus: 42 tells us how long the token lives (expires_in). We remember the end time
//   and ask for a new token 30 seconds before it. If 42 still answers 401 (token refused),
//   we get a new token and try the request one more time.

import { parseUser, readNumber, readObject, User } from './user';

const API_URL = 'https://api.intra.42.fr';
const TIME_LIMIT_MS = 10000;

// An error with a message we can show to the user as is.
export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

// fetch() that gives up after 10 seconds, so the app never waits forever.
async function fetchWithTimeLimit(url: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIME_LIMIT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// One ApiService is created in App.tsx and shared by both screens,
// so the token is shared too.
export class ApiService {
  uid: string;
  secret: string;
  private token: string | null = null; // the saved token
  private tokenExpiry = 0; // when it expires, in ms (Date.now() format)

  constructor(uid: string, secret: string) {
    this.uid = uid;
    this.secret = secret;
  }

  // Used by the search screen. Always throws an ApiError with a clear message.
  async getUser(login: string): Promise<User> {
    try {
      return await this.fetchUser(login);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError('The server took too long to answer. Try again.');
      }
      if (error instanceof SyntaxError) {
        throw new ApiError('The 42 API sent an answer we cannot read.');
      }
      if (error instanceof TypeError) {
        throw new ApiError('Network error. Check your internet connection.');
      }
      console.log('Unexpected error:', error);
      throw new ApiError('Something went wrong. Please try again.');
    }
  }

  // Pictures on the 42 CDN may need the token too.
  imageHeaders(imageUrl: string): Record<string, string> {
    if (this.token !== null && imageUrl.startsWith('https://cdn.intra.42.fr/')) {
      return { Authorization: 'Bearer ' + this.token };
    }
    return {};
  }

  // BONUS: true while the token has more than 30 seconds left.
  private tokenIsValid(): boolean {
    if (this.token === null) {
      return false;
    }
    const limit = this.tokenExpiry - 30 * 1000;
    return Date.now() < limit;
  }

  // MANDATORY: reuse the saved token. Only ask 42 for a new one when we have none
  // or it is about to expire.
  private async getToken(): Promise<string> {
    if (this.tokenIsValid() && this.token !== null) {
      return this.token;
    }
    if (this.uid === '' || this.secret === '') {
      throw new ApiError(
        'API keys missing: put EXPO_PUBLIC_API_UID and EXPO_PUBLIC_API_SECRET in the .env file.',
      );
    }

    console.log('Asking 42 for a new token');
    const body =
      'grant_type=client_credentials' +
      '&client_id=' + encodeURIComponent(this.uid) +
      '&client_secret=' + encodeURIComponent(this.secret);
    const response = await fetchWithTimeLimit(API_URL + '/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body,
    });

    if (response.status === 400 || response.status === 401) {
      throw new ApiError('Wrong API keys: check the keys in the .env file.');
    }
    if (response.status !== 200) {
      throw new ApiError('Could not get a token (error ' + response.status + ').');
    }

    const data = readObject(await response.json());
    const accessToken = data.access_token;
    if (typeof accessToken !== 'string') {
      throw new ApiError('The 42 API sent a token we cannot read.');
    }
    // expires_in is in seconds (usually 7200 = 2 hours).
    let expiresIn = readNumber(data.expires_in);
    if (expiresIn <= 0) {
      expiresIn = 7200;
    }
    this.token = accessToken;
    this.tokenExpiry = Date.now() + expiresIn * 1000;
    console.log('New token, valid for ' + expiresIn + ' seconds');
    return accessToken;
  }

  // GET /v2/users/:login with the token in the Authorization header.
  private requestUser(login: string, token: string): Promise<Response> {
    return fetchWithTimeLimit(API_URL + '/v2/users/' + login, {
      headers: { Authorization: 'Bearer ' + token },
    });
  }

  private async fetchUser(login: string): Promise<User> {
    let token = await this.getToken();
    let response = await this.requestUser(login, token);

    // BONUS: 42 refused the token (expired or revoked): new token, retry once.
    if (response.status === 401) {
      console.log('Token refused, getting a new one');
      this.token = null;
      this.tokenExpiry = 0;
      token = await this.getToken();
      response = await this.requestUser(login, token);
    }

    // Turn every HTTP status into a clear message for the user.
    if (response.status === 200) {
      const json = readObject(await response.json());
      if (Object.keys(json).length === 0) {
        throw new ApiError('Login "' + login + '" not found.');
      }
      return parseUser(json);
    }
    if (response.status === 404) {
      throw new ApiError('Login "' + login + '" not found.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new ApiError('Access refused by the 42 API.');
    }
    if (response.status === 429) {
      throw new ApiError('Too many requests. Wait a few seconds and retry.');
    }
    if (response.status >= 500) {
      throw new ApiError(
        'The 42 API has a problem (error ' + response.status + '). Try again later.',
      );
    }
    throw new ApiError('Unexpected error (code ' + response.status + ').');
  }
}
