import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ServiceHubStoreService } from './servicehub-store.service';

describe('ServiceHubStoreService error messages', () => {
  let store: ServiceHubStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    store = TestBed.inject(ServiceHubStoreService);
  });

  it('explains incorrect sign-in details', () => {
    const error = new HttpErrorResponse({
      status: 401,
      error: { detail: 'Invalid email or password' },
    });

    expect(store.userFriendlyError(error, 'login'))
      .toBe('Email or password is incorrect. Check your details and try again.');
  });

  it('explains that a registered email cannot be reused', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { detail: 'Email is already registered' },
    });

    expect(store.userFriendlyError(error))
      .toBe('An account with this email already exists. Sign in or use a different email.');
  });

  it('gives a clear next step when the API cannot be reached', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(store.userFriendlyError(error))
      .toContain('Check that the backend is running');
  });
});
