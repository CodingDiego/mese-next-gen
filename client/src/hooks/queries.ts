import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import type { LoginCredentials, MeseReportPayload, Subscribes } from '../types';
import type { AdminListPayload, MessagePayload } from '../lib/api';

function envNumber(raw: string | undefined, fallback: number): number {
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const RTMESE_REPORT_REFETCH_MS = envNumber(import.meta.env.VITE_RTMESE_INTERVAL, 1_000);
const MESSAGES_REFETCH_MS = 5_000;

function selectSubscribes(data: { subscribes: Subscribes }): Subscribes {
  return data.subscribes;
}

function selectMessages(data: { messages: MessagePayload[] }): MessagePayload[] {
  return data.messages;
}

function selectAdminList(data: AdminListPayload): AdminListPayload {
  return {
    users: [...data.users].sort((a, b) => a.localeCompare(b)),
    games: [...data.games].sort((a, b) => a.localeCompare(b)),
  };
}

export function useSessionQuery() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: api.session,
    staleTime: 60_000,
  });
}

export function useGamesQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.games.all,
    queryFn: api.games,
    enabled,
    staleTime: 30_000,
    select: selectSubscribes,
  });
}

export function useMessagesQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.messages.list(0),
    queryFn: () => api.messages(0),
    enabled,
    staleTime: MESSAGES_REFETCH_MS,
    refetchInterval: enabled ? MESSAGES_REFETCH_MS : false,
    select: selectMessages,
  });
}

export function useAdminListQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.admin.list,
    queryFn: api.adminList,
    enabled,
    staleTime: 15_000,
    select: selectAdminList,
  });
}

export function useMeseReportQuery(game: string) {
  return useQuery({
    queryKey: queryKeys.mese.report(game),
    queryFn: () => api.meseReport(game),
    enabled: Boolean(game),
    staleTime: 15_000,
  });
}

export function useRtmeseReportQuery(game: string) {
  return useQuery({
    queryKey: queryKeys.rtmese.report(game),
    queryFn: () => api.rtmeseReport(game),
    enabled: Boolean(game),
    staleTime: 500,
    refetchInterval: (query) => {
      const data = query.state.data as { report?: MeseReportPayload } | undefined;
      const report = data?.report;
      return report?.playing || (report?.delay ?? 0) > 0 ? RTMESE_REPORT_REFETCH_MS : false;
    },
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: LoginCredentials) => api.login(credentials),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.session });
      void queryClient.invalidateQueries({ queryKey: queryKeys.games.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages.all });
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.session, { ok: true, user: null, isAdmin: false });
      queryClient.removeQueries({ queryKey: queryKeys.games.all });
      queryClient.removeQueries({ queryKey: queryKeys.messages.all });
      queryClient.removeQueries({ queryKey: queryKeys.mese.all });
      queryClient.removeQueries({ queryKey: queryKeys.rtmese.all });
      queryClient.removeQueries({ queryKey: queryKeys.admin.all });
    },
  });
}
