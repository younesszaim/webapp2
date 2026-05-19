import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { defineCustomElements } from '@insidedesign/core/loader';
import { providePrimeNG } from 'primeng/config';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';

import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';

ModuleRegistry.registerModules([AllCommunityModule]);

const NorthstarPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eefbf4',
      100: '#d6f4e3',
      200: '#b0e8cb',
      300: '#7fd7ae',
      400: '#47c388',
      500: '#00a65a',
      600: '#008c4c',
      700: '#00713f',
      800: '#0a5934',
      900: '#0c4a2d',
      950: '#052a18',
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
          950: '#0a0a0a',
        },
      },
    },
  },
});

defineCustomElements(window);

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),
    provideAnimationsAsync(),
    provideRouter(appRoutes),
    provideHttpClient(),
    providePrimeNG({
      ripple: false,
      theme: {
        preset: NorthstarPreset,
        options: {
          darkModeSelector: false,
        },
      },
    }),
  ],
}).catch((error) => console.error(error));
