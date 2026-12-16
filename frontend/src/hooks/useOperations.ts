import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type {
  CustomerCreatePayload,
  CustomerUpdatePayload,
  MaintenanceCreatePayload,
  RentalCreatePayload,
  VehicleCreatePayload,
  VehicleUpdatePayload,
} from "../types/demo";

export const operationsQueryKeys = {
  vehicles: (scope = "all") => ["vehicles", scope] as const,
  customers: (scope = "all") => ["customers", scope] as const,
  rentals: (scope = "all") => ["rentals", scope] as const,
  maintenance: (scope = "all") => ["maintenance", scope] as const,
  dashboard: ["dashboard", "overview"] as const,
};

function useInvalidateOperations() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["vehicles"] }),
      queryClient.invalidateQueries({ queryKey: ["customers"] }),
      queryClient.invalidateQueries({ queryKey: ["rentals"] }),
      queryClient.invalidateQueries({ queryKey: ["maintenance"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
}

export function useVehicles() {
  return useQuery({
    queryKey: operationsQueryKeys.vehicles(),
    queryFn: () => api.listVehicles({ page_size: 500 }),
  });
}

export function useCustomers(enabled = true) {
  return useQuery({
    queryKey: operationsQueryKeys.customers(),
    queryFn: () => api.listCustomers({ page_size: 500 }),
    enabled,
  });
}

export function useRentals() {
  return useQuery({
    queryKey: operationsQueryKeys.rentals(),
    queryFn: () => api.listRentals({ page_size: 500 }),
  });
}

export function useMaintenance() {
  return useQuery({
    queryKey: operationsQueryKeys.maintenance(),
    queryFn: () => api.listMaintenance({ page_size: 500 }),
  });
}

export function useDashboardOverview() {
  return useQuery({
    queryKey: operationsQueryKeys.dashboard,
    queryFn: () => api.getDashboardOverview(),
  });
}

export function useCreateVehicle() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (payload: VehicleCreatePayload) => api.createVehicle(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateVehicle() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: ({ vehicleId, payload }: { vehicleId: string; payload: VehicleUpdatePayload }) =>
      api.updateVehicle(vehicleId, payload),
    onSuccess: invalidate,
  });
}

export function useCreateCustomer() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (payload: CustomerCreatePayload) => api.createCustomer(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateCustomer() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: ({ customerId, payload }: { customerId: string; payload: CustomerUpdatePayload }) =>
      api.updateCustomer(customerId, payload),
    onSuccess: invalidate,
  });
}

export function useCreateRental() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (payload: RentalCreatePayload) => api.createRental(payload),
    onSuccess: invalidate,
  });
}

export function useStartRental() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (rentalId: string) => api.startRental(rentalId),
    onSuccess: invalidate,
  });
}

export function useReturnRental() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (rentalId: string) => api.returnRental(rentalId),
    onSuccess: invalidate,
  });
}

export function useCreateMaintenance() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (payload: MaintenanceCreatePayload) => api.createMaintenance(payload),
    onSuccess: invalidate,
  });
}

export function useStartMaintenance() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (recordId: string) => api.startMaintenance(recordId),
    onSuccess: invalidate,
  });
}

export function useCompleteMaintenance() {
  const invalidate = useInvalidateOperations();
  return useMutation({
    mutationFn: (recordId: string) => api.completeMaintenance(recordId),
    onSuccess: invalidate,
  });
}
