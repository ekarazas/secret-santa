import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces/full.css';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ApiError } from './api/client';
import { App } from './App';
import { DatePickersProvider } from './components/DatePickersProvider';
import { ToastProvider } from './components/Toast';
import { I18nProvider } from './i18n';
import { GlobalStyles } from './theme/GlobalStyles';
import { theme } from './theme/theme';

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 15_000,
			// Retrying a missing group or an invalid link only delays the message.
			retry: (failureCount, error) =>
				!(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
			refetchOnWindowFocus: true,
		},
	},
});

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<ThemeProvider theme={theme}>
			<CssBaseline />
			<GlobalStyles />
			<I18nProvider>
				<DatePickersProvider>
					<QueryClientProvider client={queryClient}>
						<ToastProvider>
							<App />
						</ToastProvider>
					</QueryClientProvider>
				</DatePickersProvider>
			</I18nProvider>
		</ThemeProvider>
	</StrictMode>,
);
