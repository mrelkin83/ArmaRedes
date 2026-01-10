import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

/**
 * 🔴 CONTRATO TÉCNICO: Cliente API de Genealogía
 * Para el Árbol de Poder (módulo central)
 */

export interface TreeNode {
  id: string;
  fullName: string;
  email: string;
  role: string;
  points: number;
  hierarchyLevel: number;
  totalDescendants: number;
  directChildren: number;
  children?: TreeNode[];
}

export interface GenealogyStats {
  totalDescendants: number;
  directChildren: number;
  maxDepth: number;
  totalPoints: number;
  activeMembers: number;
  growthRate: {
    daily: number;
    weekly: number;
    monthly: number;
  };
  branchStats: {
    strongest: {
      userId: string;
      fullName: string;
      descendants: number;
    } | null;
    weakest: {
      userId: string;
      fullName: string;
      descendants: number;
    } | null;
  };
}

export interface SearchResult {
  user: TreeNode;
  path: TreeNode[];
}

export const genealogyApi = {
  /**
   * 🔴 ENDPOINT PRINCIPAL: Obtener árbol genealógico
   */
  getMyTree: async (maxDepth = 5): Promise<TreeNode> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/genealogy/tree`, {
      params: { maxDepth },
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  /**
   * Obtener árbol de otro usuario (ADMIN/LEADER)
   */
  getUserTree: async (userId: string, maxDepth = 5): Promise<TreeNode> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/genealogy/tree/${userId}`, {
      params: { maxDepth },
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  /**
   * Obtener estadísticas genealógicas
   */
  getMyStats: async (): Promise<GenealogyStats> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/genealogy/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  /**
   * Obtener estadísticas de otro usuario (ADMIN/LEADER)
   */
  getUserStats: async (userId: string): Promise<GenealogyStats> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/genealogy/stats/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  /**
   * Obtener ruta genealógica (desde raíz hasta el usuario)
   */
  getMyPath: async (): Promise<TreeNode[]> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/genealogy/path`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  /**
   * Buscar en mi árbol genealógico
   */
  searchInMyTree: async (query: string): Promise<SearchResult[]> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.get(`${API_URL}/genealogy/search`, {
      params: { q: query },
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};
