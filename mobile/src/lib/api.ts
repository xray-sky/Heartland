export const API_BASE_URL = 'http://heartland-env.eba-2ajphcdc.us-east-2.elasticbeanstalk.com';

export type Session = {
  username: string;
  sessionId: string;
  expires: string;
};

type SessionResponse = {
  session_id?: unknown;
  expires?: unknown;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function authenticate(path: '/login' | '/join', username: string, password: string): Promise<Session> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: SessionResponse & { message?: unknown } = {};
  try {
    body = (await response.json()) as SessionResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body.message === 'string' ? body.message : 'Authentication failed.';
    throw new ApiError(message, response.status);
  }

  if (typeof body.session_id !== 'string' || typeof body.expires !== 'string') {
    throw new ApiError('The server returned an invalid session.', response.status);
  }

  return { username, sessionId: body.session_id, expires: body.expires };
}

export function login(username: string, password: string): Promise<Session> {
  return authenticate('/login', username, password);
}

export function createAccount(username: string, password: string): Promise<Session> {
  return authenticate('/join', username, password);
}

export type BeginResponse = {
  start_time: string;
};

export async function beginHunt(session: Session, locationId: number): Promise<BeginResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/begin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        location_id: locationId,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: (BeginResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as BeginResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not start the hunt.';
    throw new ApiError(message, response.status);
  }

  return body ?? { start_time: '' };
}

export type AbandonResponse = {
  end_time: string;
  elapsed_time: number;
};

export async function abandonHunt(session: Session): Promise<AbandonResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/abandon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: (AbandonResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as AbandonResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not abandon the hunt.';
    throw new ApiError(message, response.status);
  }

  return body ?? { end_time: '', elapsed_time: 0 };
}

export async function verifyHunt(session: Session, latitude: number, longitude: number): Promise<void> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        latitude,
        longitude,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: { message?: unknown; hint?: unknown } | null = null;
  try {
    body = (await response.json()) as { message?: unknown; hint?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.hint === 'string'
      ? body.hint
      : typeof body?.message === 'string'
        ? body.message
        : 'Could not verify this location.';
    throw new ApiError(message, response.status);
  }
}

export type NearbyResponse = {
  count: number;
  locations: {
    id: number;
    name: string;
    photoUri: string;
    hearts: number;
    submitter: string;
    latitude?: number;
    longitude?: number;
    moderated?: boolean;
  }[];
  completed_count: number;
  completed: number[];
};

export async function getNearby(
  session: Session,
  latitude: number,
  longitude: number,
  radius: number,
): Promise<NearbyResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/nearby`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        latitude,
        longitude,
        radius,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: (NearbyResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as NearbyResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not load nearby hunts.';
    throw new ApiError(message, response.status);
  }

  if (
    !body ||
    typeof body.count !== 'number' ||
    !Array.isArray(body.locations) ||
    typeof body.completed_count !== 'number' ||
    !Array.isArray(body.completed)
  ) {
    throw new ApiError('The server returned an invalid nearby-hunts response.', response.status);
  }

  console.log(body);

  return body;
}
