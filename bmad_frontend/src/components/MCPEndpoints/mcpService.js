import apiClient from './apiClient';

class MCPService {
    async getServers() {
        return await apiClient.get('/surequoder/mcp/servers');
    }

    async addServer(serverData) {
        return await apiClient.post('/surequoder/mcp/server', serverData);
    }

    async updateServer(serverId, serverData) {
        return await apiClient.put(`/surequoder/mcp/server/${serverId}`, serverData);
    }

    async deleteServer(serverId) {
        return await apiClient.delete(`/surequoder/mcp/server/${serverId}`);
    }
}

export default new MCPService();
