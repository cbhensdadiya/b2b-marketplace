import { signal, computed } from '@angular/core';

// Auth State Interface
export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  role: UserRole | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
}

export type UserRole = 'buyer' | 'supplier' | 'admin';

// Initial State
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  token: null,
  role: null
};

// Signals-based State Management
class AuthStateService {
  // Private state signal
  private state = signal<AuthState>(initialState);

  // Public computed signals
  user = computed(() => this.state().user);
  isAuthenticated = computed(() => this.state().isAuthenticated);
  token = computed(() => this.state().token);
  role = computed(() => this.state().role);

  // Actions
  login(user: User, token: string) {
    this.state.set({
      user,
      isAuthenticated: true,
      token,
      role: user.role
    });
  }

  logout() {
    this.state.set(initialState);
  }

  updateUser(user: Partial<User>) {
    const currentState = this.state();
    if (currentState.user) {
      this.state.set({
        ...currentState,
        user: { ...currentState.user, ...user }
      });
    }
  }
}

// Export singleton instance
export const authState = new AuthStateService();
