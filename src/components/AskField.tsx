import { Box, CircularProgress, IconButton, InputBase } from '@mui/material';
import { ArrowUp } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { LIMITS } from '../../shared/limits';
import { color, motion, radius } from '../theme/tokens';

/** A rounded message input with the send button inside it. Enter sends, Shift+Enter adds a line. */
export function MessageInput({
	placeholder,
	label,
	sendLabel,
	onSend,
	busy,
	autoFocus,
}: {
	placeholder: string;
	label: string;
	sendLabel: string;
	onSend: (text: string) => Promise<unknown> | void;
	busy?: boolean;
	autoFocus?: boolean;
}) {
	const [text, setText] = useState('');
	const canSend = text.trim().length > 0 && !busy;

	const submit = async (event?: FormEvent) => {
		event?.preventDefault();
		if (!canSend) return;
		try {
			await onSend(text.trim());
			setText('');
		} catch {
			// The caller shows the error; keep the text so nothing is lost.
		}
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
			event.preventDefault();
			void submit();
		}
	};

	return (
		<Box
			component="form"
			onSubmit={submit}
			sx={{
				display: 'flex',
				alignItems: 'flex-end',
				gap: 1,
				pl: 2.5,
				pr: 0.75,
				py: 0.75,
				borderRadius: `${radius.xl}px`,
				border: `1px solid ${color.lineGold}`,
				backgroundColor: color.surface,
				transition: `border-color ${motion.base} ${motion.ease}`,
				'&:focus-within': { borderColor: color.gold },
			}}
		>
			<InputBase
				value={text}
				onChange={(event) => setText(event.target.value)}
				onKeyDown={onKeyDown}
				placeholder={placeholder}
				multiline
				maxRows={5}
				autoFocus={autoFocus}
				inputProps={{ 'aria-label': label, maxLength: LIMITS.messageLength, enterKeyHint: 'send' }}
				sx={{
					flex: 1,
					py: 1,
					fontSize: 16,
					color: color.text,
					'& textarea::placeholder': { color: color.textMuted, opacity: 1 },
				}}
			/>
			<IconButton
				type="submit"
				disabled={!canSend}
				aria-label={sendLabel}
				sx={{
					width: 40,
					height: 40,
					flexShrink: 0,
					backgroundColor: color.terracotta,
					color: color.ivory,
					'&:hover': { backgroundColor: color.terracottaHover },
					'&.Mui-disabled': { backgroundColor: 'rgba(163,79,61,0.3)', color: 'rgba(240,220,196,0.5)' },
				}}
			>
				{busy ? <CircularProgress size={18} /> : <ArrowUp size={20} />}
			</IconButton>
		</Box>
	);
}
