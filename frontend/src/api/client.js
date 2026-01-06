const API_BASE = '/api';

export async function fetchServers() {
  const response = await fetch(`${API_BASE}/servers`);
  if (!response.ok) throw new Error('Failed to fetch servers');
  return response.json();
}

export async function fetchServer(serverId) {
  const response = await fetch(`${API_BASE}/servers/${serverId}`);
  if (!response.ok) throw new Error('Failed to fetch server');
  return response.json();
}

export async function fetchServerMetrics(serverId) {
  const response = await fetch(`${API_BASE}/servers/${serverId}/metrics`);
  if (!response.ok) throw new Error('Failed to fetch metrics');
  return response.json();
}

export async function fetchServerHistory(serverId, range = '1h') {
  const response = await fetch(`${API_BASE}/servers/${serverId}/history?range=${range}`);
  if (!response.ok) throw new Error('Failed to fetch history');
  return response.json();
}

export async function addServer(server) {
  const response = await fetch(`${API_BASE}/servers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(server),
  });
  if (!response.ok) throw new Error('Failed to add server');
  return response.json();
}

export async function deleteServer(serverId) {
  const response = await fetch(`${API_BASE}/servers/${serverId}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete server');
  return response.json();
}
