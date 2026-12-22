import { API_BASE_URL } from '../config/environment';

class AuthService {
  async login(username, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();
    if (response.ok) {
      this.setToken(data.token);
      this.setUser(data.user);
      return { success: true, user: data.user };
    } else {
      return { success: false, error: data.message || 'Login failed' };
    }
  }

  async register(username, password, email) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password, email }),
    });

    const data = await response.json();
    if (response.ok) {
      return { success: true, message: data.message };
    } else {
      return { success: false, error: data.message || 'Registration failed' };
    }
  }

  logout() {
    localStorage.removeItem('sureai_token');
    localStorage.removeItem('sureai_user');
  }

  getToken() {
    return localStorage.getItem('sureai_token');
  }

  setToken(token) {
    localStorage.setItem('sureai_token', token);
  }

  getUser() {
    const user = localStorage.getItem('sureai_user');
    return user ? JSON.parse(user) : null;
  }

  setUser(user) {
    localStorage.setItem('sureai_user', JSON.stringify(user));
  }

  isAuthenticated() {
    return !!this.getToken();
  }

  getAuthHeader() {
    const token = this.getToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }
}

const authService = new AuthService();
export default authService;
