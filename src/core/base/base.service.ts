import { BadRequestException, Injectable } from '@nestjs/common';
import mongoose, {
	FilterQuery,
	UpdateQuery,
	HydratedDocument,
	Model,
	UpdateWriteOpResult,
	PipelineStage,
	AggregateOptions,
} from 'mongoose';
import { Base } from './base.schema';
import IEntityService from './IEntity.service';
import { EmittedFields, MongoId } from '../types';
import { generateSlug } from '../Slug';
import { SLUG_FIELDS } from '../Slug/constants';

/**
 * Generic base service providing common CRUD operations for all entities.
 * Implements a comprehensive set of data access methods including creation,
 * retrieval, update, and deletion operations with support for advanced filtering,
 * pagination, sorting, and population of related entities.
 *
 * Features include automatic slug generation, validation, error handling,
 * and consistent entity instantiation throughout the application.
 */
@Injectable()
export class BaseService<TBase extends Base> implements IEntityService<TBase> {
	constructor(
		public readonly _model: Model<HydratedDocument<TBase>>,
		private readonly tClass: {
			new (data: Partial<TBase>): TBase;
		},
	) {}

	/**
	 * Creates a new entity instance.
	 * @param modelData - The data to create the entity with.
	 * @returns A promise that resolves to the created entity.
	 */
	async create(modelData: Omit<TBase, EmittedFields>): Promise<TBase> {
		const addSlug = Reflect.hasMetadata(SLUG_FIELDS, this.tClass);
		let instance: any;
		try {
			if (addSlug) {
				const options = Reflect.getMetadata(SLUG_FIELDS, this.tClass) || [];
				const slug = await generateSlug(this._model, modelData, options);
				instance = await this._model.create({
					...modelData,
					slug,
				});
			} else {
				instance = await this._model.create({
					...modelData,
				});
			}
			const data = instance.toObject();
			return new this.tClass(data) as TBase;
		} catch (error) {
			throw new BadRequestException(error.message);
		}
	}

	/**
	 * Finds an entity or creates it if not found.
	 * @param query - The filter query to match entities against.
	 * @param modelData - The data to create the entity with if not found.
	 * @returns A promise that resolves to an object containing the entity and whether it was newly created.
	 */
	async findOrCreate(
		query: FilterQuery<HydratedDocument<TBase>>,
		modelData: Omit<TBase, EmittedFields>,
	): Promise<{ isNew: boolean; data: TBase }> {
		let data = await this.findOne(query);

		if (data) {
			return {
				isNew: false,
				data,
			};
		}
		data = await this.create(modelData);

		return {
			isNew: true,
			data,
		};
	}

	/**
	 * Finds a single entity that matches the given query.
	 * @param query - The filter query to match entities against.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	async findOne(
		query: FilterQuery<HydratedDocument<TBase>>,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			populate?: any[];
			fields?: any[];
		},
	): Promise<TBase> {
		const instance = await this._model
			.findOne(query)
			.populate(advanceFilter?.populate)
			.select(advanceFilter?.fields)
			.sort(advanceFilter?.sort)
			.limit(advanceFilter?.limit)
			.skip(advanceFilter?.skip);
		if (!instance) return null;
		return new this.tClass(instance.toObject()) as TBase;
	}

	/**
	 * Finds an entity by its ID.
	 * @param id - The ID of the entity to find.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 * @throws BadRequestException if the ID is invalid.
	 */
	async findById(
		id: MongoId,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			fields?: any[];
			populate?: any[];
		},
	): Promise<TBase> {
		if (!mongoose.isValidObjectId(id)) {
			throw new BadRequestException(`Invalid Id: ${id}`);
		}
		const instance = await this._model
			.findById(id)
			.populate(advanceFilter?.populate)
			.select(advanceFilter?.fields)
			.exec();
		if (!instance) return null;
		return new this.tClass(instance.toObject()) as TBase;
	}

	/**
	 * Finds an entity by its slug.
	 * @param slug - The slug of the entity to find.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	async findBySlug(
		slug: string,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			fields?: any[];
			populate?: any[];
		},
	): Promise<TBase> {
		const instance = await this._model
			.findOne({ slug })
			.populate(advanceFilter?.populate)
			.select(advanceFilter?.fields)
			.exec();
		if (!instance) return null;
		return new this.tClass(instance.toObject()) as TBase;
	}

	/**
	 * Finds an entity by its ID or slug.
	 * @param idOrSlug - The ID or slug of the entity to find.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	async findByIdOrSlug(
		idOrSlug: MongoId,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			fields?: any[];
			populate?: any[];
		},
	): Promise<TBase> {
		const instance = await this._model
			.findOne({
				$or: [
					{
						id: idOrSlug,
					},
					{
						_id: idOrSlug,
					},
					{
						slug: idOrSlug,
					},
				],
			})
			.populate(advanceFilter?.populate)
			.select(advanceFilter?.fields)
			.exec();
		if (!instance) return null;
		return new this.tClass(instance.toObject()) as TBase;
	}

	/**
	 * Finds entities that match the given query.
	 * @param query - The filter query to match entities against.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to an array of matching entities.
	 */
	async find(
		query: FilterQuery<HydratedDocument<TBase>>,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			populate?: any[];
			fields?: string[] | string | Record<string, any>;
		},
	): Promise<TBase[]> {
		return (
			await this._model
				.find(query)
				.populate(advanceFilter?.populate)
				.sort(advanceFilter?.sort)
				.limit(advanceFilter?.limit)
				.skip(advanceFilter?.skip)
				.select(advanceFilter?.fields)
				.exec()
		).map((instance) => {
			const classInstance = new this.tClass(instance.toObject()) as TBase;
			return classInstance;
		}) as TBase[];
	}

	/**
	 * Retrieves all entities.
	 * @returns A promise that resolves to an array of all entities.
	 */
	async findAll(): Promise<TBase[]> {
		return (await this._model.find().exec()).map(
			(instance) => new this.tClass(instance.toObject()) as TBase,
		) as TBase[];
	}

	/**
	 * Finds entities with pagination and ordering.
	 * @param query - The filter query to match entities against.
	 * @param paginationNOrder - The pagination and ordering options.
	 * @returns A promise that resolves to an array of matching entities.
	 */
	async findWithPaginationNOrder(
		query: FilterQuery<HydratedDocument<TBase>>,
		paginationNOrder: { limit?: number; sort?; skip?: number },
	): Promise<TBase[]> {
		return (await this._model.find(query, '', paginationNOrder).exec()).map(
			(instance) => new this.tClass(instance.toObject()) as TBase,
		) as TBase[];
	}

	/**
	 * Updates a single entity that matches the given query.
	 * @param query - The filter query to match entities against.
	 * @param data - The data to update the entity with.
	 * @returns A promise that resolves to the result of the update operation.
	 * @throws BadRequestException if the update fails.
	 */
	async updateOne(
		query: FilterQuery<HydratedDocument<TBase>>,
		data: UpdateQuery<HydratedDocument<TBase>>,
	): Promise<UpdateWriteOpResult> {
		try {
			const acknowledgement = await this._model.updateOne(query, data);
			return acknowledgement;
		} catch (error) {
			throw new BadRequestException(error.message);
		}
	}

	/**
	 * Updates multiple entities that match the given query.
	 * @param query - The filter query to match entities against.
	 * @param data - The data to update the entities with.
	 * @returns A promise that resolves to the result of the update operation.
	 */
	async updateMany(
		query: FilterQuery<HydratedDocument<TBase>>,
		data: UpdateQuery<HydratedDocument<TBase>>,
	): Promise<UpdateWriteOpResult> {
		const acknowledgement = await this._model.updateMany(query, data);
		return acknowledgement;
	}

	/**
	 * Performs a bulk update on multiple documents.
	 * @param documents - The documents to update.
	 * @returns A promise that resolves to the result of the bulk write operation.
	 */
	async bulkUpdate(documents: HydratedDocument<TBase>[]): Promise<mongoose.mongo.BulkWriteResult> {
		const acknowledgement = await this._model.bulkSave(documents);
		return acknowledgement;
	}

	/**
	 * Finds an entity by its ID and updates it.
	 * @param id - The ID of the entity to update.
	 * @param data - The data to update the entity with.
	 * @returns A promise that resolves to the updated entity.
	 */
	async findByIdAndUpdate(id: MongoId, data: UpdateQuery<HydratedDocument<TBase>>): Promise<TBase> {
		const updatedInstance = await this._model.findByIdAndUpdate(id, data, {
			new: true,
		});
		return new this.tClass(updatedInstance.toObject()) as TBase;
	}

	/**
	 * Finds a single entity that matches the given query and updates it.
	 * @param query - The filter query to match entities against.
	 * @param data - The data to update the entity with.
	 * @returns A promise that resolves to the updated entity.
	 */
	async findOneAndUpdate(
		query: FilterQuery<HydratedDocument<TBase>>,
		data: UpdateQuery<HydratedDocument<TBase>>,
	): Promise<TBase> {
		const updatedInstance = await this._model.findOneAndUpdate(query, data, {
			new: true,
		});
		return new this.tClass(updatedInstance.toObject()) as TBase;
	}

	/**
	 * Finds an entity by its ID or by an instance.
	 * @param idOrInstance - The ID or instance of the entity to find.
	 * @param query - Optional filter query to match entities against.
	 * @param options - Optional options for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	async findByIdOrInstance(idOrInstance, query?: FilterQuery<HydratedDocument<TBase>>, options?) {
		if (idOrInstance.toString() === '[object Object]') {
			return idOrInstance;
		}
		const details = await this._model.findOne({ _id: idOrInstance }, options);
		if (!details) {
			throw new BadRequestException({ message: 'Not found' });
		}
		return details;
	}

	/**
	 * Counts the number of entities that match the given query.
	 * @param query - The filter query to match entities against.
	 * @returns A promise that resolves to the count of matching entities.
	 */
	async count(query: FilterQuery<HydratedDocument<TBase>>): Promise<number> {
		return this._model.countDocuments(query);
	}

	async aggregate(pipeline?: PipelineStage[], options?: AggregateOptions) {
		return this._model.aggregate(pipeline, options);
	}
}
