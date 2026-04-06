const API_URL = 'https://space-conquest-online.osc-fr1.scalingo.io/api';

function headers(token: string) {
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

export async function createSession(token: string, name: string) {
  const response = await fetch(`${API_URL}/game-sessions`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ name }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Erreur lors de la création');
  return data;
}

export async function getSession(token: string, sessionId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}`, {
    method: 'GET',
    headers: headers(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Erreur lors du chargement');
  return data;
}

export async function joinSession(token: string, inviteCode: string) {
  const response = await fetch(`${API_URL}/game-sessions/join`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ invite_code: inviteCode }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Impossible de rejoindre');
  return data;
}

export async function leaveSession(token: string, sessionId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/leave`, {
    method: 'POST',
    headers: headers(token),
  });
  if (response.status === 200) return; // pas de body retourné
  const data = await response.json();
  throw new Error(data.message || 'Erreur lors de la sortie');
}

export async function startSession(token: string, sessionId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/start`, {
    method: 'POST',
    headers: headers(token),
  });
  if (response.status === 200) return; // pas de body retourné
  const data = await response.json();
  throw new Error(data.message || 'Erreur lors du démarrage');
}

export async function deleteSession(token: string, sessionId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}`, {
    method: 'DELETE',
    headers: headers(token),
  });
  if (response.status === 200) return; // pas de body retourné
  const data = await response.json();
  throw new Error(data.message || 'Erreur lors de la suppression');
}

export async function getGameState(token: string, sessionId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/state`, {
    method: 'GET',
    headers: headers(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Erreur lors du chargement');
  return data; // { round, resources, stats, ships, round_actions_submitted, status }
}

export async function submitActions(token: string, sessionId: number, actions: any[]) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/round-actions`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ actions }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Erreur lors de la soumission');
  return data;
}

export async function getMap(token: string, sessionId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/map`, {
    method: 'GET',
    headers: headers(token),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Erreur lors du chargement de la carte');
  return data; // { id, width, height, resource_nodes: [{ x, y }] }
}

export async function kickPlayer(token: string, sessionId: number, playerId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/kick`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ player_id: playerId }),
  });
  if (response.status === 200) return;
  const data = await response.json();
  throw new Error(data.message || 'Erreur lors du kick');
}

export async function banPlayer(token: string, sessionId: number, playerId: number) {
  const response = await fetch(`${API_URL}/game-sessions/${sessionId}/ban`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ player_id: playerId }),
  });
  if (response.status === 200) return;
  const data = await response.json();
  throw new Error(data.message || 'Erreur lors du ban');
}
