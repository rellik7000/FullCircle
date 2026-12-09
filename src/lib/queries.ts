import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/auth-context';
import * as api from '@/lib/api';

// React Query hooks: each one wraps an API function with caching, loading/error state and refreshing.
// A "query key" (like ['business', id]) is the cache label: same key = same cached data.

export function useBusinesses() {
  return useQuery({ queryKey: ['businesses'], queryFn: api.fetchBusinesses });
}

export function useBusiness(id: string | null | undefined) {
  return useQuery({
    queryKey: ['business', id],
    queryFn: () => api.fetchBusiness(id as string),
    enabled: !!id,
  });
}

export function useMyOrders() {
  const { user, signedIn } = useAuth();
  return useQuery({
    queryKey: ['my-orders', user?.id],
    queryFn: () => api.fetchMyOrders((user as { id: string }).id),
    enabled: signedIn && !!user,
    refetchInterval: 20000, // customers see status changes within ~20 seconds
  });
}

export function useMyBusiness() {
  const { user, signedIn } = useAuth();
  return useQuery({
    queryKey: ['my-business', user?.id],
    queryFn: () => api.fetchMyBusiness((user as { id: string }).id),
    enabled: signedIn && !!user,
  });
}

export function useOwnerOrders(businessId: string | undefined) {
  return useQuery({
    queryKey: ['owner-orders', businessId],
    queryFn: () => api.fetchOwnerOrders(businessId as string),
    enabled: !!businessId,
    refetchInterval: 10000, // new orders appear within ~10 seconds while the screen is open
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.placeOrder,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-orders'] }),
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.cancelOrder,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-orders'] }),
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: Parameters<typeof api.updateOrderStatus>[1] }) =>
      api.updateOrderStatus(orderId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner-orders'] }),
  });
}

export function useSetAcceptingOrders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ businessId, value }: { businessId: string; value: boolean }) =>
      api.setAcceptingOrders(businessId, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-business'] });
      queryClient.invalidateQueries({ queryKey: ['businesses'] });
      queryClient.invalidateQueries({ queryKey: ['business'] });
    },
  });
}
