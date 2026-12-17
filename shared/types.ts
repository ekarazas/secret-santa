import type { GiftStatus, Thread } from './limits';
import type { EventDetails, Wishlist } from './schemas';

/** API response shapes. A match is only ever returned to its giver. */

export interface PublicParticipant {
	id: string;
	name: string;
	/** Image id of the profile photo. */
	photo: string | null;
	/** The person has picked their name from the invitation. */
	joined: boolean;
	/** The person has at least one wish or a note on their wishlist. */
	hasWishlist: boolean;
	organizer: boolean;
}

export interface GroupResponse {
	event: EventDetails;
	drawn: boolean;
	participants: PublicParticipant[];
}

export interface AdminParticipant extends PublicParticipant {
	joinedAt: string | null;
}

export interface AdminGroupResponse extends GroupResponse {
	drawnAt: string | null;
	expiresAt: string;
	participants: AdminParticipant[];
	/** Rules as participant id pairs. */
	exclusions: [string, string][];
	previous: [string, string][];
}

export interface CreateGroupResponse {
	groupId: string;
	adminToken: string;
	/** The organizer's own participant key, when they take part. */
	participantToken: string | null;
}

export interface ClaimResponse {
	token: string;
}

/** Keys this browser's backup cookies hold for the group, once the server has checked them. */
export interface RestoreKeysResponse {
	participantToken: string | null;
	adminToken: string | null;
}

export interface MyProfile {
	photo: string | null;
	wishlist: Wishlist;
	giftStatus: GiftStatus;
	revealedAt: string | null;
	readAt: Record<Thread, string | null>;
}

export interface MeResponse {
	id: string;
	name: string;
	organizer: boolean;
	drawn: boolean;
	profile: MyProfile;
	unread: Record<Thread, number>;
}

export interface Recipient {
	id: string;
	name: string;
	photo: string | null;
	wishlist: Wishlist;
}

export interface MatchResponse {
	recipient: Recipient;
}

export interface ChatMessage {
	id: string;
	/** Written by the person who asked for the thread. */
	mine: boolean;
	text: string;
	at: string;
}

export interface MessagesResponse {
	/** I am the Secret Santa here; my recipient does not know it is me. */
	withRecipient: ChatMessage[];
	/** I am the recipient here; I do not know who my Secret Santa is. */
	withSanta: ChatMessage[];
}

export interface ImageResponse {
	imageId: string;
}

export interface ApiErrorBody {
	error: { code: ApiErrorCode; message: string; issues?: { path: string; message: string }[] };
}

export type ApiErrorCode =
	| 'bad_request'
	| 'validation_failed'
	| 'unauthorized'
	| 'not_found'
	| 'already_claimed'
	| 'already_drawn'
	| 'not_drawn'
	| 'draw_impossible'
	| 'too_many_messages'
	| 'too_many_images'
	| 'unsupported_image'
	| 'payload_too_large'
	| 'unsupported_media_type'
	| 'method_not_allowed'
	| 'internal_error';
