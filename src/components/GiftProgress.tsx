import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import { Lock } from 'lucide-react';
import { GIFT_STATUSES, type GiftStatus } from '../../shared/limits';
import { useI18n } from '../i18n';
import { color, motion, radius } from '../theme/tokens';

/** A thin five-step line: filled up to the current step. */
export function GiftProgressBar({ status }: { status: GiftStatus }) {
	const current = GIFT_STATUSES.indexOf(status);
	return (
		<Stack direction="row" spacing={0.5} aria-hidden="true">
			{GIFT_STATUSES.map((step, index) => (
				<Box
					key={step}
					sx={{
						flex: 1,
						height: 3,
						borderRadius: 2,
						backgroundColor: index <= current ? color.terracottaLight : 'rgba(240,220,196,0.12)',
						transition: `background-color ${motion.slow} ${motion.ease}`,
					}}
				/>
			))}
		</Stack>
	);
}

/** Private gift preparation: pick the step you're at. */
export function GiftProgressPicker({
	status,
	onChange,
	disabled,
}: {
	status: GiftStatus;
	onChange: (status: GiftStatus) => void;
	disabled?: boolean;
}) {
	const { t } = useI18n();
	const current = GIFT_STATUSES.indexOf(status);
	return (
		<Box>
			<Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mb: 1.5 }}>
				<Typography variant="h5" component="p">
					{t(`giftStatus.${status}`)}
				</Typography>
				<Typography
					variant="caption"
					color="text.secondary"
					sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
				>
					<Lock size={12} /> {t('common.privateToYou')}
				</Typography>
			</Stack>
			<GiftProgressBar status={status} />
			<Box
				role="radiogroup"
				aria-label={t('match.progress')}
				sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}
			>
				{GIFT_STATUSES.map((step, index) => {
					const checked = step === status;
					return (
						<ButtonBase
							key={step}
							role="radio"
							aria-checked={checked}
							disabled={disabled}
							onClick={() => onChange(step)}
							sx={{
								px: 1.75,
								height: 36,
								borderRadius: `${radius.pill}px`,
								fontSize: 13.5,
								fontWeight: 500,
								border: `1px solid ${checked ? color.terracotta : color.line}`,
								backgroundColor: checked
									? color.terracotta
									: index < current
										? 'rgba(240,220,196,0.05)'
										: 'transparent',
								color: checked ? color.ivory : index < current ? color.text : color.textSecondary,
								transition: `all ${motion.base} ${motion.ease}`,
								'&:hover': { borderColor: checked ? color.terracotta : color.lineStrong },
							}}
						>
							{t(`giftStatus.${step}`)}
						</ButtonBase>
					);
				})}
			</Box>
		</Box>
	);
}
