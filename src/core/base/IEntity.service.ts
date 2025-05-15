import { Document, FilterQuery, UpdateQuery, UpdateWriteOpResult } from 'mongoose';
import { MongoId } from '../types';
import { Base } from './base.schema';

/**
 * Interface defining the standard service operations for entities.
 * Provides a contract for implementing CRUD operations and advanced
 * querying capabilities including filtering, pagination, and sorting.
 * All entity services should implement this interface for consistency.
 */
export default interface IBaseService<TBase extends Base = Base> {
	/**
	 * Retrieves all entities.
	 * @returns A promise that resolves to an array of all entities.
	 */
	findAll(): Promise<TBase[]>;

	/**
	 * Finds entities that match the given query.
	 * @param query - The filter query to match entities against.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to an array of matching entities.
	 */
	find(
		query: FilterQuery<TBase>,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			fields?: any[];
			populate?: any[];
		},
	): Promise<TBase[]>;

	/**
	 * Finds an entity by its ID.
	 * @param id - The ID of the entity to find.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	findById(
		id: MongoId,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			fields?: any[];
			populate?: any[];
		},
	): Promise<TBase>;

	/**
	 * Finds a single entity that matches the given query.
	 * @param query - The filter query to match entities against.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	findOne(
		query: FilterQuery<TBase>,
		advanceFilter?: {
			skip?: number;
			limit?: number;
			sort?: any;
			fields?: any[];
			populate?: any[];
		},
	): Promise<TBase>;

	/**
	 * Finds an entity by its ID and updates it.
	 * @param id - The ID of the entity to update.
	 * @param data - The data to update the entity with.
	 * @returns A promise that resolves to the updated entity.
	 */
	findByIdAndUpdate(id: MongoId, data: UpdateQuery<Document<TBase>>): Promise<TBase>;

	/**
	 * Finds a single entity that matches the given query and updates it.
	 * @param query - The filter query to match entities against.
	 * @param data - The data to update the entity with.
	 * @returns A promise that resolves to the updated entity.
	 */
	findOneAndUpdate(query: FilterQuery<TBase>, data: UpdateQuery<Document<TBase>>): Promise<TBase>;

	/**
	 * Finds an entity by its ID or by an instance.
	 * @param idOrInstance - The ID or instance of the entity to find.
	 * @param query - Optional filter query to match entities against.
	 * @param options - Optional options for customizing the query.
	 * @returns A promise that resolves to the entity if found.
	 */
	findByIdOrInstance(idOrInstance: any, query?: FilterQuery<TBase>, options?: any);

	/**
	 * Updates a single entity that matches the given query.
	 * @param query - The filter query to match entities against.
	 * @param data - The data to update the entity with.
	 * @returns A promise that resolves to the result of the update operation.
	 */
	updateOne(query: FilterQuery<TBase>, data: UpdateQuery<Document<TBase>>): Promise<UpdateWriteOpResult>;

	/**
	 * Updates multiple entities that match the given query.
	 * @param query - The filter query to match entities against.
	 * @param data - The data to update the entities with.
	 * @returns A promise that resolves to the result of the update operation.
	 */
	updateMany(query: FilterQuery<TBase>, data: UpdateQuery<Document<TBase>>): Promise<UpdateWriteOpResult>;

	/**
	 * Counts the number of entities that match the given query.
	 * @param query - The filter query to match entities against.
	 * @returns A promise that resolves to the count of matching entities.
	 */
	count(query: FilterQuery<TBase>): Promise<number>;

	/**
	 * Finds entities with pagination and ordering.
	 * @param query - The filter query to match entities against.
	 * @param paginationNOrder - The pagination and ordering options.
	 * @returns A promise that resolves to an array of matching entities.
	 */
	findWithPaginationNOrder(
		query: FilterQuery<TBase>,
		paginationNOrder: { limit: number; sort; skip?: number },
	): Promise<TBase[]>;

	/**
	 * Moves entities to trash.
	 * @param ids - The IDs of the entities to move to trash.
	 * @param userId - The ID of the user performing the operation.
	 * @returns A promise that resolves when the operation is complete.
	 */
	moveToTrash?(ids: MongoId[], userId: MongoId);

	/**
	 * Restores entities by their IDs.
	 * @param ids - The IDs of the entities to restore.
	 * @returns A promise that resolves when the operation is complete.
	 */
	restoreDataByIds?(ids: MongoId[]);

	/**
	 * Restores entities by a date range.
	 * @param startDate - The start date of the range.
	 * @param endDate - The end date of the range.
	 * @returns A promise that resolves when the operation is complete.
	 */
	restoreDataByRange?(startDate: Date, endDate: Date);
}
