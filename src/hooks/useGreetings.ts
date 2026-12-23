import { useCallback, useState } from "react";
import type {
  Greeting,
  GreetingCreateRequest,
  GreetingCreateResponse,
  GreetingErrors,
} from "../types/greeting";
import { createGreeting, getGreeting, isMockMode } from "../services/greetingApi";

export interface UseGreetingsReturn {
  creating: boolean;
  creatingError: string | null;
  greeting: Greeting | null;
  loading: boolean;
  error: string | null;
  isMock: boolean;
  create: (data: GreetingCreateRequest) => Promise<GreetingCreateResponse | null>;
  fetch: (publicId: string) => Promise<void>;
  clearError: () => void;
}

export const GREETING_VALIDATION_LIMITS = {
  senderName: 40,
  recipientName: 40,
  message: 500,
} as const;

export const DEFAULT_GREETING_MESSAGE =
  "Que cette fête remplisse ton cœur de joie et que cette nouvelle année t'apporte de belles réussites.";

export function validateGreetingForm(
  senderName: string,
  recipientName: string,
  message: string,
): GreetingErrors | null {
  const errors: GreetingErrors = {};

  if (!senderName.trim()) {
    errors.senderName = "Votre nom est obligatoire.";
  } else if (senderName.trim().length > GREETING_VALIDATION_LIMITS.senderName) {
    errors.senderName = `${GREETING_VALIDATION_LIMITS.senderName} caractères maximum.`;
  }

  if (!recipientName.trim()) {
    errors.recipientName = "Le nom du destinataire est obligatoire.";
  } else if (recipientName.trim().length > GREETING_VALIDATION_LIMITS.recipientName) {
    errors.recipientName = `${GREETING_VALIDATION_LIMITS.recipientName} caractères maximum.`;
  }

  if (message.trim().length > GREETING_VALIDATION_LIMITS.message) {
    errors.message = `${GREETING_VALIDATION_LIMITS.message} caractères maximum.`;
  }

  return Object.keys(errors).length ? errors : null;
}

export function useGreetings(): UseGreetingsReturn {
  const [creating, setCreating] = useState(false);
  const [creatingError, setCreatingError] = useState<string | null>(null);
  const [greeting, setGreeting] = useState<Greeting | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setCreatingError(null);
    setError(null);
  }, []);

  const create = useCallback(
    async (data: GreetingCreateRequest): Promise<GreetingCreateResponse | null> => {
      setCreating(true);
      setCreatingError(null);
      try {
        const response = await createGreeting(data);
        return response;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Impossible de créer votre message.";
        setCreatingError(message);
        return null;
      } finally {
        setCreating(false);
      }
    },
    [],
  );

  const fetch = useCallback(async (publicId: string): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const g = await getGreeting(publicId);
      if (!g) {
        setError(
          "Ce message n'existe plus ou a expiré. Il a peut-être été supprimé ou a atteint sa date de fin.",
        );
        setGreeting(null);
        return;
      }
      setGreeting(g);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de charger le message.",
      );
      setGreeting(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    creating,
    creatingError,
    greeting,
    loading,
    error,
    isMock: isMockMode(),
    create,
    fetch,
    clearError,
  };
}
