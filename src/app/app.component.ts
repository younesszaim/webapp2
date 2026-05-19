import { Component, inject } from '@angular/core';
import {
  CacibButton,
  CacibHeader,
  CacibHeaderAvatarBlock,
  CacibHeaderLogoBlock,
  CacibHeaderMenuList,
  CacibHeaderMenuListItem,
} from '@insidedesign/angular21';
import { Router, RouterOutlet } from '@angular/router';
import { Dialog } from 'primeng/dialog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CacibButton, CacibHeader, CacibHeaderAvatarBlock, CacibHeaderLogoBlock, CacibHeaderMenuList, CacibHeaderMenuListItem, Dialog],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-rail">
          <span>Liquidity Data Platform</span>
        </div>

        <div class="topbar-row topbar-row-primary">
          <cacib-header size="medium">
            <cacib-header-logo-block slot="header-logo">
              <div class="brand-cluster">
                <div class="brand-block">
                  <div class="brand-mark brand-mark-limon" aria-hidden="true">
                    <svg viewBox="0 0 128 128" role="presentation">
                      <circle cx="64" cy="64" r="52" fill="none" stroke="currentColor" stroke-width="8"></circle>
                      <circle cx="64" cy="64" r="7" fill="currentColor"></circle>
                      <path d="M64 64 L64 20" stroke="currentColor" stroke-width="5" stroke-linecap="round"></path>
                      <path d="M64 64 L104 41" stroke="currentColor" stroke-width="5" stroke-linecap="round"></path>
                      <path d="M64 64 L104 87" stroke="currentColor" stroke-width="5" stroke-linecap="round"></path>
                      <path d="M64 64 L64 108" stroke="currentColor" stroke-width="5" stroke-linecap="round"></path>
                      <path d="M64 64 L24 87" stroke="currentColor" stroke-width="5" stroke-linecap="round"></path>
                      <path d="M64 64 L24 41" stroke="currentColor" stroke-width="5" stroke-linecap="round"></path>
                      <path d="M64 30 C52 28 43 35 39 43 C50 47 57 53 61 58 C65 52 72 46 89 42 C84 34 76 28 64 30 Z" fill="currentColor"></path>
                      <path d="M92 49 C83 57 78 65 77 72 C88 70 97 71 104 79 C108 69 105 58 92 49 Z" fill="currentColor"></path>
                      <path d="M92 79 C79 74 71 74 64 78 C69 87 71 95 68 105 C80 104 89 96 92 79 Z" fill="currentColor"></path>
                      <path d="M36 79 C39 96 48 104 60 105 C57 95 59 87 64 78 C57 74 49 74 36 79 Z" fill="currentColor"></path>
                      <path d="M36 49 C23 58 20 69 24 79 C31 71 40 70 51 72 C50 65 45 57 36 49 Z" fill="currentColor"></path>
                    </svg>
                  </div>
                  <div>
                    <p class="brand-eyebrow">Embedded Analytics</p>
                    <h1>Limon</h1>
                  </div>
                </div>
              </div>
            </cacib-header-logo-block>

            <cacib-header-menu-list slot="header-menu">
              @for (item of navItems; track item.path) {
                <cacib-header-menu-list-item
                  [id]="item.path"
                  [text]="item.label"
                  [isSelected]="isActive(item.path)"
                  (headerMenuListItemClick)="navigate(item.path)"
                ></cacib-header-menu-list-item>
              }
            </cacib-header-menu-list>

            <div slot="header-right-actions" class="header-profile-actions">
              <cacib-button text="Profile info" appearance="secondary" (click)="openProfileDialog()"></cacib-button>
            </div>

            <cacib-header-avatar-block
              slot="header-avatar"
              initials="ZY"
            ></cacib-header-avatar-block>
          </cacib-header>
        </div>
      </header>

      <main class="page-frame">
        <router-outlet></router-outlet>
      </main>

      <p-dialog
        header="Profile information"
        [(visible)]="profileDialogVisible"
        [modal]="true"
        [dismissableMask]="true"
        [draggable]="false"
        [style]="{ width: '30rem', maxWidth: '92vw' }"
      >
        <div class="profile-dialog-stack">
          <div class="profile-dialog-header">
            <div class="brand-mark profile-avatar-mark">ZY</div>
            <div>
              <strong>{{ profile.name }}</strong>
              <span>SSO-connected user placeholder</span>
            </div>
          </div>

          <div class="profile-info-grid">
            <div class="profile-info-card">
              <span>User name</span>
              <strong>{{ profile.name }}</strong>
            </div>
            <div class="profile-info-card">
              <span>Email</span>
              <strong>{{ profile.email }}</strong>
            </div>
            <div class="profile-info-card">
              <span>Group</span>
              <strong>{{ profile.group }}</strong>
            </div>
          </div>
        </div>
      </p-dialog>
    </div>
  `,
})
export class AppComponent {
  private readonly router = inject(Router);
  profileDialogVisible = false;

  readonly profile = {
    name: 'Zaim Youness',
    email: 'zaim.youness@cacib.com',
    group: 'Liquidity Reporting',
  };

  readonly navItems = [
    { path: '/studio', label: 'AG Studio' },
    { path: '/status', label: 'Run Status' },
    { path: '/inputs', label: 'Input Explorer' },
    { path: '/dashboard', label: 'Liquidity Dashboard' },
    { path: '/deal-extractor', label: 'Deal Extractor' },
  ];

  navigate(path: string): void {
    this.router.navigateByUrl(path);
  }

  isActive(path: string): boolean {
    return this.router.url === path;
  }

  openProfileDialog(): void {
    this.profileDialogVisible = true;
  }
}
