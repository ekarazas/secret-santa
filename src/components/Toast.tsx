import { Snackbar } from '@mui/material';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast>(() => undefined);

/** Short confirmations ("Copied", "Saved"). One at a time, announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
	const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
	const show = useCallback<ShowToast>((message) => setToast({ message, key: Date.now() }), []);
	return (
		<ToastContext.Provider value={show}>
			{children}
			<Snackbar
				key={toast?.key}
				open={!!toast}
				message={toast?.message}
				autoHideDuration={3200}
				onClose={(_, reason) => reason !== 'clickaway' && setToast(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
				sx={{ bottom: { xs: 'calc(var(--layout-bottom-nav) + 16px + env(safe-area-inset-bottom))', md: 24 } }}
			/>
		</ToastContext.Provider>
	);
}

export function useToast(): ShowToast {
	return useContext(ToastContext);
}
