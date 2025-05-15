import { AppLogger } from '@/app.logger';
import { User } from '@/user/user.schema';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiKeySession, ProfilesApi, ListsApi } from 'klaviyo-api';

/**
 * Service class for Klaviyo integration.
 * Provides functionality for managing customer profiles
 * and email marketing operations through Klaviyo's API.
 * Handles profile creation, list management, and email
 * subscription status while coordinating with user data.
 * Supports marketing consent tracking and bulk operations
 * for efficient profile management.
 */
@Injectable()
export class KlaviyoService {
	readonly logger = new AppLogger(KlaviyoService.name);

	private readonly session: ApiKeySession;
	private readonly profilesApi: ProfilesApi;
	private readonly listApi: ListsApi;
	private readonly defaultListId: string;
	constructor(private readonly configService: ConfigService) {
		this.session = new ApiKeySession(configService.get('KLAVIYO_PRIVATE_API_KEY'));
		this.profilesApi = new ProfilesApi(this.session);
		this.listApi = new ListsApi(this.session);
		this.defaultListId = configService.get('KLAVIYO_DEFAULT_LIST');
	}

	/**
	 * @param user User
	 * @returns Promise<any>
	 */
	async createProfile(user: User) {
		const { email, firstName, lastName } = user;
		try {
			const { body: response } = await this.profilesApi.createProfile({
				data: {
					type: 'profile',
					attributes: {
						email,
						firstName,
						lastName,
						externalId: user.id.toString(),
						phoneNumber: user.phone?.number ? `+${user.phone.countryCode}${user.phone.number}` : null,
					},
				},
			});
			this.logger.debug(`Klaviyo profile created for user ${email}`);
			return response;
		} catch (error) {
			this.logger.error(error?.response?.data, `Failed to create klaviyo profile for user ${email}`);
			return null;
		}
	}

	/**
	 * @param profileId string
	 * @param listId string
	 * @returns Promise<any>
	 */
	async addProfileToList(profileId: string, listId?: string) {
		listId = listId || this.defaultListId;
		try {
			const { body: response } = await this.listApi.createListRelationships(listId, {
				data: [
					{
						id: profileId,
						type: 'profile',
					},
				],
			});
			this.logger.debug(`Klaviyo profile ${profileId} added to list ${listId}`);
			return response;
		} catch (error) {
			this.logger.error(error?.response?.data, `Failed to add klaviyo profile ${profileId} to list ${listId}`);
		}
	}

	/**
	 * @param profileId string
	 * @param email string
	 * @returns Promise<any>
	 */
	async subscribeEmail(profileId: string, email: string) {
		try {
			const { body: response } = await this.profilesApi.subscribeProfiles({
				data: {
					type: 'profile-subscription-bulk-create-job',
					attributes: {
						customSource: 'Marketing',
						profiles: {
							data: [
								{
									type: 'profile',
									id: profileId,
									attributes: {
										email: email,
										subscriptions: {
											email: {
												marketing: {
													consent: 'SUBSCRIBED',
													consentedAt: new Date(),
												},
											},
										},
									},
								},
							],
						},
					},
				},
			});
			this.logger.debug(`Klaviyo profile ${profileId} subscribed to marketing emails ${email}`);
			return response;
		} catch (error) {
			this.logger.error(
				error?.response?.data,
				`Failed to subscribe klaviyo profile ${profileId} to marketing emails ${email}`,
			);
		}
	}

	/**
	 * @param user User
	 * @returns Promise<void>
	 */
	async addToKlaviyo(user: User) {
		try {
			const profile = await this.createProfile(user);
			if (profile) {
				await this.addProfileToList(profile.data.id);
				if (user.marketingEmailOptIn) {
					await this.subscribeEmail(profile.data.id, user.email);
				}
			}
		} catch (error) {
			this.logger.error(error, `Failed to add user ${user.email} to Klaviyo`);
		}
	}
}
