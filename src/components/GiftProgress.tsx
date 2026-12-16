import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import { Check, Lock } from 'lucide-react';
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

/**
 * Private gift preparation as a numbered checklist: steps done get a tick, the current one is
 * highlighted. Tapping a step moves you there. Written for anyone to follow at a glance.
 */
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
			<Typography variant="body2" color="text.secondary" sx={{ display: 'flex', gap: 0.75, mb: 2 }}>
				<Lock size={15} color={color.goldLight} style={{ flexShrink: 0, marginTop: 3 }} />
				{t('giftStatus.hint')}
			</Typography>
			<Box
				component="ol"
				role="radiogroup"
				aria-label={t('match.progress')}
				sx={{ listStyle: 'none', p: 0, m: 0 }}
			>
				{GIFT_STATUSES.map((step, index) => {
					const checked = step === status;
					// The chosen step is done too ("I've bought the gift"), so it gets a tick as well.
					const done = index <= current;
					return (
						<ButtonBase
							key={step}
							role="radio"
							aria-checked={checked}
							disabled={disabled}
							onClick={() => onChange(step)}
							sx={{
								width: '100%',
								display: 'flex',
								justifyContent: 'flex-start',
								gap: 1.5,
								px: 1.5,
								py: 1.25,
								mb: 0.5,
								borderRadius: `${radius.md}px`,
								textAlign: 'left',
								fontSize: 15,
								fontWeight: checked ? 600 : 400,
								color: checked || done ? color.ivory : color.textSecondary,
								backgroundColor: checked ? color.action : 'transparent',
								transition: `background-color ${motion.base} ${motion.ease}`,
								'&:hover': {
									backgroundColor: checked ? color.actionHover : 'rgba(240,220,196,0.06)',
								},
							}}
						>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									width: 26,
									height: 26,
									flexShrink: 0,
									borderRadius: '50%',
									display: 'grid',
									placeItems: 'center',
									fontSize: 13,
									fontWeight: 600,
									border: `1.5px solid ${checked ? color.ivory : done ? color.success : color.lineStrong}`,
									backgroundColor: checked ? color.ivory : done ? color.success : 'transparent',
									color: checked ? color.action : done ? color.bg : 'inherit',
								}}
							>
								{done ? <Check size={15} strokeWidth={3} /> : index + 1}
							</Box>
							{t(`giftStatus.${step}`)}
						</ButtonBase>
					);
				})}
			</Box>
		</Box>
	);
}
