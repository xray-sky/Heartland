import { File } from 'expo-file-system';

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

export async function submitSpot(session: Session, photoUri: string): Promise<void> {
  const form = new FormData();
  form.append('body', JSON.stringify({ session_id: session.sessionId }));
  form.append('bitmap', new File(photoUri), 'spot.jpg');

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/submit`, {
      method: 'POST',
      body: form,
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: { message?: unknown } | null = null;
  try {
    body = (await response.json()) as { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not post this spot.';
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
