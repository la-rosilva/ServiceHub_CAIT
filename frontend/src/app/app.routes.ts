import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { ShellLayoutComponent } from './components/shell-layout/shell-layout.component';
import { MockStoreService } from './data/mock-store.service';
import { RoleName } from './models/servicehub.models';
import { AgentsPageComponent } from './pages/agents/agents-page.component';
import { CreateRequestPageComponent } from './pages/create-request/create-request-page.component';
import { LoginPageComponent } from './pages/login/login-page.component';
import { LandingPageComponent } from './pages/landing/landing-page.component';
import { NotificationsPageComponent } from './pages/notifications/notifications-page.component';
import { RequestDetailPageComponent } from './pages/request-detail/request-detail-page.component';
import { RequestsListPageComponent } from './pages/requests-list/requests-list-page.component';

const requireDemoSession: CanActivateFn = () => {
    const store = inject(MockStoreService);
    const router = inject(Router);
    if (store.currentUser()) {
        return true;
    }
    return router.createUrlTree(['/login']);
};

const requireRole = (...allowedRoles: RoleName[]): CanActivateFn => {
    return () => {
        const store = inject(MockStoreService);
        const router = inject(Router);
        const user = store.currentUser();
        if (!user) {
            return router.createUrlTree(['/login']);
        }
        if (allowedRoles.includes(user.role)) {
            return true;
        }
        return router.createUrlTree(['/requests']);
    };
};

export const routes: Routes = [
    { path: '', pathMatch: 'full', component: LandingPageComponent },
    { path: 'login', component: LoginPageComponent },
    { path: 'register', redirectTo: 'login?mode=register', pathMatch: 'full' },
    {
        path: '',
        component: ShellLayoutComponent,
        canActivate: [requireDemoSession],
        children: [
            { path: 'requests', component: RequestsListPageComponent },
            {
                path: 'requests/new',
                component: CreateRequestPageComponent,
                canActivate: [requireRole('USER')],
            },
            { path: 'requests/:id', component: RequestDetailPageComponent },
            { path: 'notifications', component: NotificationsPageComponent },
            {
                path: 'admin/agents',
                component: AgentsPageComponent,
                canActivate: [requireRole('ADMIN')],
            },
        ],
    },
    { path: '**', redirectTo: '' },
];
