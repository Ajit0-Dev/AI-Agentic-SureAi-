import { API_BASE_URL } from '../../config/environment';
import authService from '../../services/authService';

class ProviderService {
  // Get all providers
  async getProviders() {
    try {
      const response = await fetch(`${API_BASE_URL}/llm/config`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeader()
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch providers: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching providers:', error);
      throw error;
    }
  }

  // Create a new provider
  async createProvider(providerData) {
    try {
      const response = await fetch(`${API_BASE_URL}/llm/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeader()
        },
        body: JSON.stringify(providerData),
      });

      if (!response.ok) {
        throw new Error(`Failed to create provider: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating provider:', error);
      throw error;
    }
  }

  // Update an existing provider
  async updateProvider(providerId, providerData) {
    try {
      const response = await fetch(`${API_BASE_URL}/llm/config/${providerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeader()
        },
        body: JSON.stringify(providerData),
      });

      if (!response.ok) {
        throw new Error(`Failed to update provider: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating provider:', error);
      throw error;
    }
  }

  // Reorder providers
  async reorderProviders(orderedIds) {
    try {
      const response = await fetch(`${API_BASE_URL}/llm/config/reorder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeader()
        },
        body: JSON.stringify({ ordered_ids: orderedIds }),
      });

      if (!response.ok) {
        throw new Error(`Failed to reorder providers: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error reordering providers:', error);
      throw error;
    }
  }

  // Set a provider as default
  async setDefaultProvider(configId) {
    try {
      const response = await fetch(`${API_BASE_URL}/llm/config/default`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeader()
        },
        body: JSON.stringify({ config_id: configId }),
      });

      if (!response.ok) {
        throw new Error(`Failed to set default provider: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error setting default provider:', error);
      throw error;
    }
  }

  // Delete a provider
  async deleteProvider(providerId, cleanupKey = false) {
    try {
      const response = await fetch(`${API_BASE_URL}/llm/config/${providerId}?cleanup_key=${cleanupKey}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeader()
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete provider: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting provider:', error);
      throw error;
    }
  }
}

export default new ProviderService();
