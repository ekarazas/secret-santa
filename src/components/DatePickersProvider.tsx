import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import 'dayjs/locale/lt';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';

/**
 * Date and time pickers always use Lithuanian conventions (2026-12-24, 18:00, Monday first);
 * their buttons and titles follow the interface language.
 */
export function DatePickersProvider({ children }: { children: ReactNode }) {
	const { t } = useI18n();
	return (
		<LocalizationProvider
			dateAdapter={AdapterDayjs}
			adapterLocale="lt"
			localeText={{
				datePickerToolbarTitle: t('pickers.dateTitle'),
				timePickerToolbarTitle: t('pickers.timeTitle'),
				cancelButtonLabel: t('pickers.cancel'),
				okButtonLabel: t('pickers.ok'),
				clearButtonLabel: t('pickers.clear'),
				todayButtonLabel: t('pickers.today'),
				previousMonth: t('pickers.previousMonth'),
				nextMonth: t('pickers.nextMonth'),
				openDatePickerDialogue: () => t('pickers.openDate'),
				openTimePickerDialogue: () => t('pickers.openTime'),
			}}
		>
			{children}
		</LocalizationProvider>
	);
}
