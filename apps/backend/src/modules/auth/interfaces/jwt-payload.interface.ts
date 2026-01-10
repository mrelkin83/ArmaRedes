export interface JwtPayload {
  sub: string; // userId
  email: string;
  campaignId?: string;
  role: string;
  permissions: string[];
  type: 'access' | 'refresh';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    campaignId?: string;
  };
}
