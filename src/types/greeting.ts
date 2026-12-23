export interface Greeting {
  publicId: string;
  senderName: string;
  recipientName: string;
  message: string;
  createdAt: number;
  expiresAt: number;
}

export interface GreetingCreateRequest {
  senderName: string;
  recipientName: string;
  message: string;
}

export interface GreetingCreateResponse {
  publicId: string;
  link: string;
}

export interface GreetingErrors {
  senderName?: string;
  recipientName?: string;
  message?: string;
}

export const GREETING_LIMITS = {
  senderName: 40,
  recipientName: 40,
  message: 500,
  defaultMessage:
    "Que cette fête remplisse ton cœur de joie et que cette nouvelle année t'apporte de belles réussites.",
} as const;

export const DEFAULT_MESSAGE = GREETING_LIMITS.defaultMessage;
