export interface Buyer {
    id: string;
    name: string;
    email: string;
    mobile: string;
    role: 'Buyer';
    isVerified: boolean;
    createdAt: Date;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    token: string;
    buyer: Buyer;
}

export interface SignupRequest {
    name: string;
    email: string;
    mobile: string;
    password: string;
    role: 'Buyer';
}

export interface SignupResponse {
    message: string;
    buyerId: string;
    mobile: string;
}

export interface OtpVerificationRequest {
    mobile: string;
    otp: string;
}

export interface OtpVerificationResponse {
    message: string;
    success: boolean;
}

export interface AuthState {
    buyer: Buyer | null;
    token: string | null;
    isAuthenticated: boolean;
}
