import { Box, ButtonBase } from '@mui/material';
import { color, radius } from '../theme/tokens';

/** Two-option segmented control. */
export function Tabs<T extends string>({
	value,
	onChange,
	labels,
}: {
	value: T;
	onChange: (value: T) => void;
	labels: Record<T, string>;
}) {
	return (
		<Box
			role="tablist"
			sx={{
				display: 'inline-flex',
				p: 0.5,
				mb: 3,
				borderRadius: `${radius.pill}px`,
				backgroundColor: color.surface,
				border: `1px solid ${color.line}`,
			}}
		>
			{(Object.keys(labels) as T[]).map((key) => {
				const selected = key === value;
				return (
					<ButtonBase
						key={key}
						role="tab"
						aria-selected={selected}
						onClick={() => onChange(key)}
						sx={{
							px: 2.5,
							height: 40,
							borderRadius: `${radius.pill}px`,
							fontSize: 14,
							fontWeight: 500,
							color: selected ? color.onIvory : color.textSecondary,
							backgroundColor: selected ? color.ivory : 'transparent',
							transition: 'background-color 200ms ease, color 200ms ease',
						}}
					>
						{labels[key]}
					</ButtonBase>
				);
			})}
		</Box>
	);
}
