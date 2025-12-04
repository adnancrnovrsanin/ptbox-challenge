import { Scan, ScanDetail, ScanRequest, ToolInfo } from "../types/scan";

const API_BASE = "/api";

class ApiService {
  private async fetch<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${url}`, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Scan endpoints
  async createScan(request: ScanRequest): Promise<Scan> {
    return this.fetch<Scan>("/scans", {
      method: "POST",
      body: JSON.stringify(request),
    });
  }

  async getAllScans(): Promise<Scan[]> {
    return this.fetch<Scan[]>("/scans");
  }

  async getScanById(id: number): Promise<ScanDetail> {
    return this.fetch<ScanDetail>(`/scans/${id}`);
  }

  async cancelScan(id: number): Promise<{ success: boolean; message: string }> {
    return this.fetch(`/scans/${id}/cancel`, {
      method: "POST",
    });
  }

  async deleteScan(id: number): Promise<{ success: boolean; message: string }> {
    return this.fetch(`/scans/${id}`, {
      method: "DELETE",
    });
  }

  // System endpoints
  async getHealth(): Promise<{ status: string; docker: string }> {
    return this.fetch("/health");
  }

  async getTools(): Promise<ToolInfo[]> {
    return this.fetch<ToolInfo[]>("/tools");
  }
}

export const api = new ApiService();
