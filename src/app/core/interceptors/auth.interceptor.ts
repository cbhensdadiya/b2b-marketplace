import { HttpInterceptorFn } from '@angular/common/http';
import { authState } from '../../state/auth.state';

// Future-ready HTTP interceptor for adding auth token
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = authState.token();
  
  if (token) {
    const clonedReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(clonedReq);
  }
  
  return next(req);
};
