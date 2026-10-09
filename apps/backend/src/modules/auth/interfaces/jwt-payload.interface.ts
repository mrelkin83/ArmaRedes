export interface JwtPayload {
  sub: string; // userId
  email: string;
  campaignId?: string;
  role: string;
  permissions: string[];
  type: 'access' | 'refresh';
}

/**
 * Lo que queda en `request.user` tras validar el token: el payload más
 * `userId` como alias de `sub`.
 */
export interface AuthenticatedUser extends JwtPayload {
  userId: string;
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
