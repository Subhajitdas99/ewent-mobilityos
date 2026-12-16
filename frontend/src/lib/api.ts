import type {
  LoginRequest,
  TokenResponse,
  User,
  UserCreate,
  UserListResponse,
  UserUpdate,
} from "../types/auth";
import type {
  Customer,
  CustomerCreatePayload,
  CustomerListResponse,
  CustomerUpdatePayload,
  DashboardOverview,
  MaintenanceCreatePayload,
  MaintenanceListResponse,
  MaintenanceRecord,
  Rental,
  RentalCreatePayload,
  RentalListResponse,
  Vehicle,
  VehicleCreatePayload,
  VehicleListResponse,
  VehicleUpdatePayload,
} from "../types/demo";

type QueryValue = string | number | boolean | undefined | null;

function buildQuery(params: Record<string, QueryValue>): string {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

class ApiClient {
  // Access token is kept in memory only. It is never written to localStorage
  // or sessionStorage. The refresh token lives in an HttpOnly cookie managed
  // by the backend and is sent automatically with credentials: "include".
  private accessToken: string | null = null;
  private refreshPromise: Promise<string | null> | null = null;

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  clearAccessToken() {
    this.accessToken = null;
  }

  private async performRequest(
    endpoint: string,
    options: RequestInit
  ): Promise<Response> {
    const headers = new Headers(options.headers);
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (this.accessToken) {
      headers.set("Authorization", `Bearer ${this.accessToken}`);
    }

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: "include",
    });
  }

  private async parseError(response: Response): Promise<string> {
    const data = (await response.json().catch(() => null)) as {
      detail?: unknown;
    } | null;
    if (data && typeof data.detail === "string") {
      return data.detail;
    }
    return `Request failed (${response.status})`;
  }

  private async parseBody<T>(response: Response): Promise<T> {
    if (response.status === 204) {
      return {} as T;
    }
    return (await response.json()) as T;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    allowRefresh = true
  ): Promise<T> {
    const response = await this.performRequest(endpoint, options);

    if (response.status === 401 && allowRefresh) {
      const newAccessToken = await this.refreshAccessToken();
      if (newAccessToken) {
        const retryResponse = await this.performRequest(endpoint, options);
        if (retryResponse.ok) {
          return this.parseBody<T>(retryResponse);
        }
        throw new ApiError(
          await this.parseError(retryResponse),
          retryResponse.status
        );
      }
    }

    if (!response.ok) {
      throw new ApiError(await this.parseError(response), response.status);
    }

    return this.parseBody<T>(response);
  }

  /**
   * Exchange the HttpOnly refresh cookie for a new short-lived access token.
   * Concurrent callers share one in-flight request to avoid rotating the
   * refresh token twice.
   */
  async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
          this.accessToken = null;
          return null;
        }

        const data = (await response.json()) as TokenResponse;
        this.accessToken = data.access_token;
        return data.access_token;
      } catch {
        this.accessToken = null;
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async restoreSession(): Promise<boolean> {
    const token = await this.refreshAccessToken();
    return token !== null;
  }

  async login(credentials: LoginRequest): Promise<TokenResponse> {
    const data = await this.request<TokenResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(credentials),
      },
      false
    );
    this.accessToken = data.access_token;
    return data;
  }

  async logout(): Promise<void> {
    try {
      await this.request<{ message: string }>(
        "/auth/logout",
        { method: "POST" },
        false
      );
    } catch {
      // Clearing local state must still succeed if the network request fails.
    } finally {
      this.accessToken = null;
    }
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>("/auth/me");
  }

  async listUsers(
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      role?: string;
      is_active?: boolean;
    } = {}
  ): Promise<UserListResponse> {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.set("page", String(params.page));
    if (params.page_size) searchParams.set("page_size", String(params.page_size));
    if (params.search) searchParams.set("search", params.search);
    if (params.role) searchParams.set("role", params.role);
    if (params.is_active !== undefined) {
      searchParams.set("is_active", String(params.is_active));
    }

    const query = searchParams.toString();
    return this.request<UserListResponse>(`/users${query ? `?${query}` : ""}`);
  }

  async createUser(userData: UserCreate): Promise<User> {
    return this.request<User>("/users", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  async getUser(userId: string): Promise<User> {
    return this.request<User>(`/users/${userId}`);
  }

  async updateUser(userId: string, userData: UserUpdate): Promise<User> {
    return this.request<User>(`/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(userData),
    });
  }

  async toggleUserStatus(userId: string, is_active: boolean): Promise<User> {
    return this.request<User>(`/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ is_active }),
    });
  }

  async listVehicles(
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      status?: string;
      model?: string;
      hub?: string;
    } = {}
  ): Promise<VehicleListResponse> {
    return this.request<VehicleListResponse>(`/vehicles${buildQuery(params)}`);
  }

  async createVehicle(payload: VehicleCreatePayload): Promise<Vehicle> {
    return this.request<Vehicle>("/vehicles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateVehicle(
    vehicleId: string,
    payload: VehicleUpdatePayload
  ): Promise<Vehicle> {
    return this.request<Vehicle>(`/vehicles/${vehicleId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  async listCustomers(
    params: { page?: number; page_size?: number; search?: string; status?: string } = {}
  ): Promise<CustomerListResponse> {
    return this.request<CustomerListResponse>(`/customers${buildQuery(params)}`);
  }

  async createCustomer(payload: CustomerCreatePayload): Promise<Customer> {
    return this.request<Customer>("/customers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateCustomer(
    customerId: string,
    payload: CustomerUpdatePayload
  ): Promise<Customer> {
    return this.request<Customer>(`/customers/${customerId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  async listRentals(
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      status?: string;
      plan?: string;
      payment_status?: string;
      hub?: string;
      customer_id?: string;
      vehicle_id?: string;
    } = {}
  ): Promise<RentalListResponse> {
    return this.request<RentalListResponse>(`/rentals${buildQuery(params)}`);
  }

  async createRental(payload: RentalCreatePayload): Promise<Rental> {
    return this.request<Rental>("/rentals", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async startRental(rentalId: string): Promise<Rental> {
    return this.request<Rental>(`/rentals/${rentalId}/start`, { method: "POST" });
  }

  async returnRental(rentalId: string): Promise<Rental> {
    return this.request<Rental>(`/rentals/${rentalId}/return`, { method: "POST" });
  }

  async listMaintenance(
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      status?: string;
      type?: string;
      hub?: string;
      vehicle_id?: string;
    } = {}
  ): Promise<MaintenanceListResponse> {
    return this.request<MaintenanceListResponse>(`/maintenance${buildQuery(params)}`);
  }

  async createMaintenance(payload: MaintenanceCreatePayload): Promise<MaintenanceRecord> {
    return this.request<MaintenanceRecord>("/maintenance", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async startMaintenance(recordId: string): Promise<MaintenanceRecord> {
    return this.request<MaintenanceRecord>(`/maintenance/${recordId}/start`, {
      method: "POST",
    });
  }

  async completeMaintenance(recordId: string): Promise<MaintenanceRecord> {
    return this.request<MaintenanceRecord>(`/maintenance/${recordId}/complete`, {
      method: "POST",
    });
  }

  async getDashboardOverview(): Promise<DashboardOverview> {
    return this.request<DashboardOverview>("/dashboard/overview");
  }
}

export const api = new ApiClient();
