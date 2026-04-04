const API_URL = 'https://space-conquest-online.osc-fr1.scalingo.io/api';

export async function login(email: string, password: string) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, //bug fix : j'avais oublié 'Accept' et le backend ne comprenait pas que je voulais du JSON en réponse
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Erreur de connexion');
  }

  return data; // contient { access_token, refresh_token, ... }
}

export async function register(name: string, email: string, password: string, password_confirmation: string) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, //bug fix : j'avais oublié 'Accept' et le backend ne comprenait pas que je voulais du JSON en réponse
    body: JSON.stringify({ name, email, password, password_confirmation }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erreur lors de l'inscription");
  }

  return data; // contient { access_token, refresh_token, ... }
}
