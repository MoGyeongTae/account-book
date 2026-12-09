import { useMutation } from "@tanstack/react-query";
import { requestAuth } from "./api";
import { setAccessToken } from "./session";
import type { AuthCredentials, AuthMode } from "./types";

export function useAuthMutation() {
  return useMutation({
    mutationFn: ({
      mode,
      credentials,
    }: {
      mode: AuthMode;
      credentials: AuthCredentials;
    }) => requestAuth(mode, credentials),
    onSuccess: (response) => setAccessToken(response.accessToken),
  });
}
